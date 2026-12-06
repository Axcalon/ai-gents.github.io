"""Turn bounded text edits into one GitHub commit on the exact reviewed PR head."""

import base64

MAX_EDITS = 8
MAX_EDIT_BYTES = 60_000
MAX_FILE_BYTES = 1_000_000

COMMIT = """
mutation($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } }
}
"""


class GraphQLRejected(RuntimeError):
    """GitHub answered the commit with a GraphQL error, which may be final or worth a retry."""

    def __init__(self, output):
        super().__init__(output)
        self.output = output


def repair_marker(number):
    return f"Final quality review repair for PR #{number}"


def protected_path(path):
    """Workflow, ownership and agent-policy files are never edited by a repair."""
    name = path.rsplit("/", 1)[-1]
    return path.startswith(".github/") or name in {"AGENTS.md", "CODEOWNERS"}


def editable_path(path):
    parts = path.split("/")
    return (
        0 < len(path) <= 400
        and all(part not in {"", ".", ".."} for part in parts)
        and not parts[0].startswith(".git")
        and all(c.isprintable() and c not in {"\\", ":"} for c in path)
        and not protected_path(path)
    )


def collect_edits(raw, minimum=1):
    if not isinstance(raw, list) or not minimum <= len(raw) <= MAX_EDITS:
        raise ValueError(f"A repair needs {'one' if minimum else 'zero'} to {MAX_EDITS} edits.")
    for edit in raw:
        if (not isinstance(edit, dict) or edit.keys() != {"path", "before", "after"}
                or not all(isinstance(value, str) for value in edit.values())
                or edit["before"] == edit["after"]):
            raise ValueError("Each edit needs path, before and a different after text.")
        if not editable_path(edit["path"]):
            raise ValueError(f"{edit['path']} cannot be edited by a repair (workflow, policy or invalid path).")
    if sum(len(value.encode()) for edit in raw for value in edit.values()) > MAX_EDIT_BYTES:
        raise ValueError("The repair exceeds the edit size budget.")
    return raw


def apply_edits(edits, load):
    """Apply edits in order; `load(path)` returns head text or None for a missing file."""
    files = {}
    for edit in edits:
        path, before, after = edit["path"], edit["before"], edit["after"]
        if path not in files:
            files[path] = load(path)
        source = files[path]
        if source is None:
            if before:
                raise ValueError(f"{path} does not exist at the PR head; create it with an empty before.")
            files[path] = after
            continue
        if not before:
            raise ValueError(f"{path} already exists; give the exact text to replace.")
        if source.count(before) != 1:
            raise ValueError(f"The before text must match exactly once in {path} "
                             f"(it matched {source.count(before)} times).")
        files[path] = source.replace(before, after, 1)
    for path, text in files.items():
        if "\0" in text or len(text.encode()) > MAX_FILE_BYTES:
            raise ValueError(f"{path} is not a text file within the size budget.")
    return files


def head_loader(gh, repo, head):
    def load(path):
        try:
            item = gh("api", f"repos/{repo}/contents/{path}?ref={head}", attempts=2)
        except RuntimeError as exc:
            if "404" in getattr(exc, "output", ""):
                return None
            raise
        if not isinstance(item, dict) or item.get("type") != "file" or item.get("encoding") != "base64":
            raise ValueError(f"{path} is not a regular text file.")
        return base64.b64decode(item["content"]).decode("utf-8")
    return load


def commit_repair(gh, repo, number, pr, edits, reason, token):
    head = pr["head"]["sha"]
    head_repo = pr["head"]["repo"]
    if not head_repo or head_repo["full_name"] != repo or pr["head"]["ref"] == pr["base"]["ref"]:
        raise ValueError("only branches of this repository can be repaired")
    files = apply_edits(collect_edits(edits), head_loader(gh, repo, head))
    payload = {"query": COMMIT, "variables": {"input": {
        "branch": {"repositoryNameWithOwner": repo, "branchName": pr["head"]["ref"]},
        "expectedHeadOid": head,
        "message": {"headline": repair_marker(number), "body": reason},
        "fileChanges": {"additions": [
            {"path": path, "contents": base64.b64encode(text.encode()).decode("ascii")}
            for path, text in files.items()]},
    }}}
    result = gh("api", "graphql", token=token, payload=payload)
    if result.get("errors"):
        error = result["errors"][0]
        raise GraphQLRejected(f"GraphQL: {error.get('type', '')}: {error.get('message', 'GitHub rejected the commit')}")
    return result["data"]["createCommitOnBranch"]["commit"]
