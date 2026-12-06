"""Final quality review of one pull request: gather evidence, decide, publish.

Every PR the reviewer evaluates ends merged, repaired (then reviewed again) or closed.
A run that cannot evaluate yet (checks still running, flaky check rerun) exits
cleanly; the next check completion, push or hourly sweep starts the review again.
"""
import base64
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import sys
import time
from urllib.parse import quote

from repair import MAX_FILE_BYTES, GraphQLRejected, apply_edits, collect_edits, commit_repair, repair_marker

REVIEW_MODEL = "gpt-5.6-sol"


def own_workflow():
    """This reviewer's workflow file name, from the running workflow's path (never its display name)."""
    return os.environ.get("GITHUB_WORKFLOW_REF", "").split("@")[0].rsplit("/", 1)[-1] or "pr-review.yml"

CHECK_WAIT = 240
STALE_CHECK_SECONDS = 3 * 3600
MAX_DIFF = 110_000
MAX_DESCRIPTION = 30_000
MAX_MAIN_FILES = 100
MAX_LOG = 5_000
MAX_LOG_TOTAL = 15_000  # shared equally by every failed check's tail
MAX_REASON = 1_200
MAX_SOURCE_BYTES = 16_000
MAX_COMMAND_OUTPUT = 8_000  # tail of a command's combined output shown to the model
COMMAND_SECONDS = 600  # one command
COMMAND_BUDGET_SECONDS = 900  # all commands of one review
SANDBOX_ROOT = "/srv/pr-sandbox"
DECISION_ATTEMPTS = 2
RATE_LIMIT_MAX_WAIT = 150  # three waits still fit the 10-minute publish job
MAX_UNAPPLIED_REPAIR = 30_000  # proposed edits quoted in the comment when a repair cannot be committed
MAX_MERGE_NOTES = 4_000  # Git's notes about the conflicts with main shown to the model
CONFLICT_MARKER = re.compile(r"^(<<<<<<<|>>>>>>>)( |$)", re.M)
CLOSE_CAP = 3  # closes of one PR after which it waits for a person
NEEDS_HUMAN = "needs-human"
CACHE_BREAKPOINT = "<!-- CHACK_PROMPT_CACHE_BREAKPOINT -->"
ACTIONS = ("merge", "repair", "close")
READY_FOR_REVIEW_MUTATION = ("mutation($id: ID!) { markPullRequestReadyForReview(input: {pullRequestId: $id}) "
                             "{ pullRequest { isDraft } } }")
PASSING = {"SUCCESS", "NEUTRAL", "SKIPPED"}
WRITERS = {"admin", "maintain", "write"}
SHA = re.compile(r"[0-9a-f]{40}")
SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "required": ["action", "reason", "edits", "description"],
    "properties": {
        "action": {"enum": list(ACTIONS), "type": "string"},
        "reason": {"type": "string"},
        "description": {"type": "string"},
        "edits": {"type": "array", "items": {
            "type": "object", "additionalProperties": False,
            "required": ["path", "before", "after"],
            "properties": {key: {"type": "string"} for key in ("path", "before", "after")},
        }},
    },
}


class GitHubError(RuntimeError):
    def __init__(self, message, output=""):
        # Carry GitHub's answer in the message so a failed run's traceback shows the cause.
        super().__init__(f"{message}: {output.strip()[-500:]}" if output.strip() else message)
        self.output = output


def gh(*args, token=None, payload=None, attempts=4):
    """Run `gh` and parse JSON, retrying transient GitHub failures."""
    env = dict(os.environ)
    env.pop("PR_REVIEW_GITHUB_TOKEN", None)
    if token:
        env["GH_TOKEN"] = token
    command = ["gh", *args] + (["--input", "-"] if payload is not None else [])
    for attempt in range(attempts):
        result = subprocess.run(command, input=None if payload is None else compact(payload),
                                text=True, capture_output=True, env=env, timeout=90)
        if result.returncode == 0:
            return json.loads(result.stdout) if result.stdout.strip() else {}
        output = (result.stdout + result.stderr)[-2000:]
        if not transient(output) or attempt == attempts - 1:
            raise GitHubError(f"gh {args[0]} {args[1] if len(args) > 1 else ''} failed", output)
        delay = 15 * (attempt + 1)
        if re.search(r"rate limit", output, re.I):
            delay = max(delay, rate_limit_wait(env, "graphql" if "graphql" in args else "core"))
        print(f"GitHub answered: {output.strip()[-300:]}; retrying in {delay}s", file=sys.stderr)
        time.sleep(delay)
    raise AssertionError("unreachable")


def transient(output):
    """GitHub's answer says the call may succeed if retried later (outage, rate limit, network)."""
    return bool(re.search(r"HTTP 5\d\d|HTTP 429|rate limit|timed? ?out|connection reset|EOF", output, re.I))


def refused_for_good(output):
    """GitHub rejected the request itself (bad input, conflict, too large), so retrying cannot help.
    Anything else (network, DNS, outage, rate limit, credentials) is not known to be final."""
    if transient(output) or re.search(r"retry|something went wrong|temporar|internal|unavailable|timeout", output, re.I):
        return False
    if re.search(r"HTTP (400|404|409|413|422)\b", output):
        return True
    if re.search(r"\bGH0(06|13)\b|hook declined", output):  # a git push refused by a branch rule
        return True
    # A GraphQL error is final only when it names a validation failure of this commit.
    return bool(re.search(r"^GraphQL: .*(UNPROCESSABLE|NOT_FOUND|too large|exceeds|invalid|not a valid|does not exist"
                          r"|is not a file|cannot be|must be)", output, re.M | re.I))


def rate_limit_wait(env, resource, cap=RATE_LIMIT_MAX_WAIT):
    """Seconds until the token's exhausted quota resets, capped so the job outlives the wait."""
    result = subprocess.run(["gh", "api", "rate_limit"], text=True, capture_output=True, env=env, timeout=30)
    try:
        quota = json.loads(result.stdout)["resources"][resource]
    except (ValueError, KeyError, TypeError):
        return 60  # a secondary limit, or the quota is unreadable: GitHub asks for at least a minute
    if quota.get("remaining", 1) > 0:
        return 60
    return int(min(cap, max(1, quota["reset"] - time.time() + 2)))


def compact(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True)


def endpoint(repo, number):
    return f"repos/{repo}/pulls/{number}"


PR_STATE_QUERY = """
query($owner: String!, $repo: String!, $number: Int!, $after: String) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      headRefOid
      mergeable
      latestOpinionatedReviews(first: 100) { pageInfo { hasNextPage } nodes { state body } }
      latestReviews(first: 100) { pageInfo { hasNextPage } nodes { state body } }
      commits(last: 1) { nodes { commit { statusCheckRollup { contexts(first: 100, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes {
          __typename
          ... on CheckRun { databaseId name status conclusion startedAt
                            checkSuite { updatedAt app { slug } workflowRun { workflow { resourcePath } } } }
          ... on StatusContext { context state createdAt }
        }
      } } } } }
    }
  }
}
"""


def state_pages(owner, name, number):
    """The PR state and every check context of its head, read 100 at a time.

    A head that moves between pages is reported as headRefOid None, so the caller reads again."""
    first, contexts, after = None, [], []
    while True:
        data = gh("api", "graphql", "-f", f"query={PR_STATE_QUERY}", "-f", f"owner={owner}",
                  "-f", f"repo={name}", "-F", f"number={number}", *after)["data"]["repository"]["pullRequest"]
        first = first or data
        if data["headRefOid"] != first["headRefOid"]:
            return dict(first, headRefOid=None), []
        commits = data["commits"]["nodes"]
        rollup = commits[0]["commit"]["statusCheckRollup"] if commits else None
        if not rollup:
            return first, contexts
        contexts += rollup["contexts"]["nodes"]
        page = rollup["contexts"]["pageInfo"]
        if not page["hasNextPage"]:
            return first, contexts
        after = ["-f", f"after={page['endCursor']}"]


def iso_age(stamp):
    from datetime import datetime, timezone
    return (datetime.now(timezone.utc) - datetime.fromisoformat(stamp.replace("Z", "+00:00"))).total_seconds()


def check_row(node):
    """One check; a check still pending after STALE_CHECK_SECONDS counts as finished with state STALE."""
    if node["__typename"] == "StatusContext":
        state = node["state"]
        row = {"name": node["context"], "done": state not in {"PENDING", "EXPECTED"},
               "state": "SUCCESS" if state == "SUCCESS" else state, "since": node.get("createdAt")}
    else:
        suite = node.get("checkSuite") or {}
        done = node["status"] == "COMPLETED"
        row = {"name": node["name"], "done": done, "id": node["databaseId"],
               "state": (node["conclusion"] or "FAILURE") if done else node["status"],
               "job": node["databaseId"] if (suite.get("app") or {}).get("slug") == "github-actions" else None,
               # The workflow's path identifies it; any workflow can reuse a display name.
               "workflow": ((suite.get("workflowRun") or {}).get("workflow") or {}).get("resourcePath"),
               # A rerun keeps its old suite; the suite's last update or this attempt's start dates it.
               "since": max(filter(None, (node.get("startedAt"), suite.get("updatedAt"))), default=None)}
    if not row["done"] and row["since"] and iso_age(row["since"]) > STALE_CHECK_SECONDS:
        row.update(done=True, state="STALE", job=None)  # never rerun or read logs of a stuck job
    # ``id`` and ``since`` identify this run of the check, so a same-result replacement is new evidence.
    return row


def pr_state(repo, number):
    """Return the REST PR and its live check/mergeability state, excluding this reviewer's own jobs."""
    owner, name = repo.split("/")
    for _ in range(3):
        pr = gh("api", endpoint(repo, number))
        status = {"checks": [], "mergeable": "UNKNOWN", "reviews": []}
        if pr["state"] != "open":
            return pr, status
        data, contexts = state_pages(owner, name, number)
        if data["headRefOid"] == pr["head"]["sha"]:
            break
        time.sleep(5)
    else:
        raise RuntimeError("The PR head kept changing while its state was read.")
    rows = [check_row(node) for node in contexts]
    reviewer = f"/{repo}/actions/workflows/{own_workflow()}"
    status["checks"] = [row for row in rows if row.get("workflow") != reviewer]
    status["mergeable"] = data["mergeable"]
    if any(data[key]["pageInfo"]["hasNextPage"] for key in ("latestOpinionatedReviews", "latestReviews")):
        # An unread change request could be merged over; refuse rather than judge a partial list.
        raise RuntimeError("The PR has more than 100 reviewers' latest reviews; review it by hand.")
    # Each reviewer's standing approval or change request (a later comment does not withdraw it), then
    # their newer comment-only reviews.
    status["reviews"] = [{"state": row["state"], "body": (row["body"] or "")[:800]}
                         for row in data["latestOpinionatedReviews"]["nodes"]
                         + [row for row in data["latestReviews"]["nodes"] if row["state"] == "COMMENTED"]]
    return pr, status


def pending_checks(status):
    return sorted({row["name"] for row in status["checks"] if not row["done"]})


def failed_checks(status):
    return [row for row in status["checks"] if row["done"] and row["state"] not in PASSING]


def summary(message):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as file:
        # Keep reviewer output as literal text in the run summary.
        file.write("\n    " + message.replace("\n", "\n    ") + "\n")
    print(message, flush=True)


def action_output(key, value):
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as file:
        file.write(f"{key}={value}\n")


# ---------------------------------------------------------------- evidence


def git(*args, binary=False, timeout=60):
    output = subprocess.check_output(["git", *args], stderr=subprocess.DEVNULL, timeout=timeout)
    return output if binary else output.decode("utf-8", errors="replace")


def fetch_revisions(repo, *revisions):
    """Fetch exact commits without persisting credentials or running PR code."""
    token = os.environ["GH_TOKEN"]
    header = "AUTHORIZATION: basic " + base64.b64encode(f"x-access-token:{token}".encode()).decode()
    subprocess.run(["git", "-c", f"http.https://github.com/.extraheader={header}", "fetch", "--quiet",
                    "--no-tags", "--depth=1", f"https://github.com/{repo}.git", *revisions],
                   check=True, timeout=600, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def rerun_flaky(repo, status):
    """Rerun failed Actions jobs once per workflow run; returns the rerun workflow names."""
    rerun = []
    for row in failed_checks(status):
        if not row.get("job"):
            continue
        try:
            job = gh("api", f"repos/{repo}/actions/jobs/{row['job']}")
        except GitHubError as exc:
            if re.search(r"HTTP (404|410)", exc.output):  # expired or deleted: judge the failure as it stands
                continue
            raise
        if job.get("run_attempt", 1) > 1 or job["run_id"] in rerun:
            continue
        try:
            gh("api", "--method", "POST", f"repos/{repo}/actions/runs/{job['run_id']}/rerun-failed-jobs")
        except GitHubError as exc:
            # GitHub refuses reruns of old or non-rerunnable runs; judge that failure as it stands.
            if re.search(r"HTTP (403|409|422)", exc.output) and "Resource not accessible" not in exc.output:
                continue
            raise
        rerun.append(job["run_id"])
    return rerun


def failure_logs(repo, status):
    """The end of every failed check's log; the tails share MAX_LOG_TOTAL."""
    logs, failed = [], failed_checks(status)
    tail = min(MAX_LOG, MAX_LOG_TOTAL // max(1, len(failed)))
    for row in failed:
        text, problem = "", "the check is not a GitHub Actions job"
        if row.get("job"):
            try:
                # Logs carry colour codes; newer gh refuses to print them unless allowed, older gh lacks the flag.
                command = ["gh", "api", "--allow-escape-sequences", f"repos/{repo}/actions/jobs/{row['job']}/logs"]
                result = subprocess.run(command, capture_output=True, timeout=90)
                if result.returncode != 0 and b"unknown flag" in result.stderr:
                    result = subprocess.run(command[:2] + command[3:], capture_output=True, timeout=90)
                text = result.stdout.decode("utf-8", errors="replace") if result.returncode == 0 else ""
                problem = result.stderr.decode("utf-8", errors="replace").strip()[-300:] or "empty log"
            except subprocess.SubprocessError as exc:
                problem = type(exc).__name__
        # Drop runner timestamps and colour codes so the tail holds the failure itself.
        # The runner's post-job cleanup follows the failure; the tail must end before it.
        text = text.split("Post job cleanup.", 1)[0]
        lines = [re.sub(r"\x1b\[[0-9;]*m", "", re.sub(r"^\S+Z ", "", line)) for line in text.splitlines()]
        lines = [line for line in lines if line.strip() and not line.startswith("##[group]")]
        body = "\n".join(lines)[-tail:] if tail else ""  # [-0:] would be the whole log
        if not body:
            # Say why, so a missing log is never mistaken for a missing failure.
            body = f"No log available ({problem})."
            print(f"{row['name']}: {body}", flush=True)
            body = body[:tail]  # the reason shares the same budget as a log
        logs.append({"check": row["name"], "log_tail": body})
    return logs


def can_write(repo, login):
    """Whether a person (never a bot) has write access to the repository."""
    if not login or login.endswith("[bot]"):
        return False
    try:
        return gh("api", f"repos/{repo}/collaborators/{login}/permission")["permission"] in WRITERS
    except GitHubError as exc:
        if "HTTP 404" in exc.output:  # not a collaborator
            return False
        raise


def dispatch_trusted(repo, head):
    """A person with write access started this review, or a re-review of the same head they authorized."""
    if os.environ.get("GITHUB_EVENT_NAME") != "workflow_dispatch":
        return False
    actor, app = os.environ.get("GITHUB_ACTOR", ""), os.environ.get("REVIEWER_APP", "")
    # The carried head is honoured only from this reviewer's own App, which sets it only after verifying a
    # maintainer's dispatch; any other bot or App with Actions write could otherwise forge it. A new head never
    # matches it and needs a new human dispatch.
    if app and actor == f"{app}[bot]" and os.environ.get("REVIEW_TRUSTED_HEAD") == head:
        return True
    return can_write(repo, actor)


def merge_trusted(repo, pr):
    """The author has write access, or a person with write access started this review."""
    return dispatch_trusted(repo, pr["head"]["sha"]) or can_write(repo, (pr.get("user") or {}).get("login", ""))


def discussion(repo, pr):
    """The newest conversation and inline review comments, as the review shows them."""
    number = pr["number"]
    return (newest(f"repos/{repo}/issues/{number}/comments", pr.get("comments", 0)),
            newest(f"repos/{repo}/pulls/{number}/comments", pr.get("review_comments", 0)))


def judged_context(repo, pr):
    """Merge trust and discussion, read once so evidence, allowed actions and fingerprint agree."""
    comments, inline = discussion(repo, pr)
    return {"trusted": merge_trusted(repo, pr), "comments": comments, "inline": inline}


def fingerprint(repo, pr, status, context=None):
    """Everything a decision was judged on that can change without a new head commit."""
    context = context or judged_context(repo, pr)
    comments, inline = context["comments"], context["inline"]
    return hashlib.sha256(compact({"trusted": context["trusted"],
        "title": pr["title"], "body": pr["body"] or "", "draft": pr["draft"], "base": pr["base"]["ref"],
        "main": pr["base"]["sha"], "mergeable": status["mergeable"],
        "discussion": [[row.get("id"), row.get("updated_at")] for row in comments + inline],
        # Each check's run identity and attempt time, so a rerun that ends the same way is new evidence.
        "checks": sorted(f"{row['name']}: {row['state']} {row.get('id')} {row.get('since')}"
                         for row in status["checks"]),
        "reviews": status["reviews"]}).encode()).hexdigest()[:16]


def decision_rules(pr, status, repo, number, head_commit_message, trusted=None):
    """Which actions the evidence permits, with the reason for each exclusion."""
    blocked = {}
    failures = [row["name"] for row in failed_checks(status)]
    if failures:
        blocked["merge"] = "failed checks: " + ", ".join(sorted(set(failures)))
    elif status["mergeable"] == "CONFLICTING":
        blocked["merge"] = "the branch conflicts with main"
    elif status["mergeable"] != "MERGEABLE":
        blocked["merge"] = "GitHub has not computed whether the branch merges cleanly"
    elif not status["checks"]:
        blocked["merge"] = "no check ran on this head; a new commit (a repair) runs them"
    if trusted is None:
        trusted = merge_trusted(repo, pr)
    if "merge" not in blocked and not trusted:
        blocked["merge"] = ("the author has no write access; a maintainer can start a review "
                            "from the Actions tab to allow merging")
    # A fork's or an outside author's repair is posted for the author instead of committed (see publish).
    if (head_commit_message.splitlines()[:1] == [repair_marker(number)]
            and status["mergeable"] != "CONFLICTING"):
        # A conflict with main is still resolved on a repaired head: it needs main to move, so it cannot loop.
        blocked["repair"] = "the head commit is already a repair by this reviewer"
    return blocked


def merge_main(head, main, base):
    """Main merged into the PR head the way Git merges them: the merged tree (a conflicted file keeps its
    markers), the conflicted paths, and Git's notes on each conflict."""
    command = ["git", "merge-tree", "--write-tree", f"--merge-base={base}", head, main]
    result = subprocess.run(command[:3] + ["-z", "--name-only", "--no-messages"] + command[3:],
                            capture_output=True, timeout=120)
    if result.returncode not in (0, 1):  # 1 means the merge has conflicts
        raise RuntimeError(f"git merge-tree failed: {result.stderr.decode(errors='replace')[-300:]}")
    tree, *paths = [part.decode() for part in result.stdout.split(b"\0") if part]
    notes = ""
    if paths:
        text = subprocess.run(command, capture_output=True, timeout=120).stdout.decode(errors="replace")
        notes = text.partition("\n\n")[2].strip()[:MAX_MERGE_NOTES]
    if not SHA.fullmatch(tree):
        raise RuntimeError("git merge-tree returned no tree")
    return tree, paths, notes


def newest(path, total, count=10, token=None):
    """The newest `count` items of an oldest-first, 100-per-page GitHub listing of `total` items."""
    last = max(1, -(-total // 100))
    rows = gh("api", f"{path}?per_page=100&page={last}", token=token)
    if len(rows) < count and last > 1:
        rows = gh("api", f"{path}?per_page=100&page={last - 1}", token=token) + rows
    return rows[-count:]


def shown_reviews(reviews):
    """Every outstanding change request, then the newest other reviews up to ten in all."""
    blocking = [row for row in reviews if row["state"] == "CHANGES_REQUESTED"]
    others = [row for row in reviews if row["state"] != "CHANGES_REQUESTED"]
    room = 10 - len(blocking)
    return blocking + (others[-room:] if room > 0 else [])


def bounded_description(body):
    if len(body) <= MAX_DESCRIPTION:
        return body
    return body[:MAX_DESCRIPTION] + f"\n[Description truncated: {len(body)} characters, first {MAX_DESCRIPTION} shown.]"


def event_head():
    """The commit a CI completion (workflow_run) is about; None for other triggers."""
    if os.environ.get("GITHUB_EVENT_NAME") != "workflow_run":
        return None
    return (json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text()).get("workflow_run") or {}).get("head_sha")


def allowed_author(pr):
    """REVIEW_AUTHORS (comma-separated logins) limits the review to those authors, e.g. on a public repository."""
    authors = {login.strip().lower() for login in os.environ.get("REVIEW_AUTHORS", "").split(",") if login.strip()}
    return not authors or ((pr.get("user") or {}).get("login") or "").lower() in authors


def push_event():
    """True for a PR opened or pushed: its CI starts the review unless the PR conflicts with main, which gets no CI."""
    if os.environ.get("GITHUB_EVENT_NAME") != "pull_request_target":
        return False
    path = os.environ.get("GITHUB_EVENT_PATH")
    return bool(path) and json.loads(Path(path).read_text()).get("action") in {"opened", "synchronize"}


def closed_marker(head):
    return f"<!-- final-quality-closed {head} -->"


def earlier_closes(repo, number):
    """This reviewer's close explanations on the PR, oldest first, as (closed head, reason)."""
    closes = []
    for row in listing(f"repos/{repo}/issues/{number}/comments?sort=created", None):
        match = re.search(r"\A(?:.|\n)*\n<!-- final-quality-closed ([0-9a-f]{40}) -->\Z", row.get("body") or "")
        if match and own_comment(row):
            reason = row["body"].removeprefix("Final quality review closed this PR: ").split("\n\n", 1)[0]
            closes.append((match.group(1), reason))
    return closes


def reclose(closes, head):
    """A close decided without the model: the PR reached the close cap, or came back unchanged."""
    if len(closes) >= CLOSE_CAP:
        return (f"The final review closed this PR {len(closes)} times; a person must decide on it now "
                f"(label {NEEDS_HUMAN}). Last reason: {closes[-1][1]}")
    if closes and closes[-1][0] == head:
        return f"Reopened without new commits since the last close; that reason still applies: {closes[-1][1]}"
    return None


def snapshot(repo, number):
    deadline = time.monotonic() + CHECK_WAIT
    pushed = push_event()
    while True:
        pr, status = pr_state(repo, number)
        if pr["state"] != "open":
            return {"reason": "The PR is already closed."}
        if pr["base"]["ref"] != pr["base"]["repo"]["default_branch"]:
            return {"reason": "The PR does not target the default branch."}
        if not allowed_author(pr):
            return {"reason": "This repository reviews only PRs by its listed authors."}
        if event_head() not in (None, pr["head"]["sha"]):
            return {"reason": "This CI run is for an older head; the new head's own CI starts its review."}
        waiting = ((["mergeability"] if status["mergeable"] == "UNKNOWN" else [])
                   if pushed else pending_checks(status) or (["mergeability"] if status["mergeable"] == "UNKNOWN" else [])
                   or ([] if status["checks"] else ["the first check"]))
        if not waiting or time.monotonic() >= deadline:
            break
        time.sleep(20)
    if pushed and status["mergeable"] != "CONFLICTING":
        return {"reason": "The review of this head starts when its CI completes."}
    closes = earlier_closes(repo, number)
    reason = reclose(closes, pr["head"]["sha"])
    if reason:
        return {"head": pr["head"]["sha"], "closes": len(closes), "preset": {"action": "close", "reason": reason}}
    if pending_checks(status):
        return {"reason": "Waiting for checks: " + ", ".join(pending_checks(status))
                + ". The review starts again when they complete."}
    # A fresh push can reach the reviewer before CI registers; only a dispatched review
    # (hourly sweep or maintainer) judges a head on which no check ever started. GitHub runs no
    # pull_request CI on a PR that conflicts with main, so such a PR is judged without checks.
    if (not status["checks"] and status["mergeable"] != "CONFLICTING"
            and os.environ.get("GITHUB_EVENT_NAME") != "workflow_dispatch"):
        return {"reason": "No check has started on this head yet. The review starts again when checks "
                          "complete or at the hourly sweep."}
    rerun = rerun_flaky(repo, status)
    if rerun:
        return {"reason": f"Rerunning {len(rerun)} failed workflow run(s) once to rule out flakiness; "
                          "the review starts again when they complete."}

    head = pr["head"]["sha"]
    if awaiting_author(repo, number, head, pr.get("comments", 0)):
        return {"reason": "The repair decided for this head could not be committed and is posted on the PR; "
                          "it is reviewed again after a push or a new comment."}
    compare = gh("api", f"repos/{repo}/compare/{pr['base']['sha']}...{head}?per_page=1")
    merge_base = compare["merge_base_commit"]["sha"]
    main = pr["base"]["sha"]  # the default branch tip this review is fingerprinted against
    if not all(SHA.fullmatch(revision) for revision in (head, merge_base, main)):
        raise ValueError("Invalid revision")
    fetch_revisions(repo, *dict.fromkeys((head, merge_base, main)))
    files = git("diff", "--no-color", "--find-renames", "--name-status", merge_base, head).splitlines()
    main_changed = git("diff", "--name-only", merge_base, main).splitlines() if main != merge_base else []
    diff = git("diff", "--no-color", "--find-renames", "-U4", merge_base, head, timeout=120)
    omitted = []
    if len(diff) > MAX_DIFF:
        kept, size = [], 0
        for chunk in re.split(r"(?m)^(?=diff --git )", diff):
            if size + len(chunk) <= MAX_DIFF:
                kept.append(chunk)
                size += len(chunk)
            else:
                match = re.match(r"diff --git a/(\S+)", chunk)
                omitted.append(match.group(1) if match else chunk[:80])
        diff = "".join(kept)

    api = endpoint(repo, number)
    context = judged_context(repo, pr)
    comments, inline = context["comments"], context["inline"]
    commits = gh("api", f"{api}/commits?per_page=100")
    related = gh("api", f"repos/{repo}/pulls?state=open&per_page=30")
    blocked = decision_rules(pr, status, repo, number, git("log", "-1", "--format=%B", head), context["trusted"])
    merge = None
    if status["mergeable"] == "CONFLICTING" and "repair" not in blocked:
        tree, conflicts, notes = merge_main(head, main, merge_base)
        merge = {"tree": tree, "conflicts": conflicts, "notes": notes, "main": main, "base": merge_base}
    evidence = {
        "pr": f"https://github.com/{repo}/pull/{number}",
        "title": pr["title"][:300],
        "description": bounded_description(pr["body"] or ""),
        "allowed_actions": [action for action in ACTIONS if action not in blocked],
        "not_allowed": blocked,
        "changed_files": files,
        "main_changed_since_branch": main_changed[:MAX_MAIN_FILES] + (
            [f"[{len(main_changed) - MAX_MAIN_FILES} more]"] if len(main_changed) > MAX_MAIN_FILES else []),
        "diff": diff,
        "diff_omitted_files": omitted,
        "checks": sorted({f"{row['name']}: {row['state']}" for row in status["checks"]}),
        "failed_check_logs": failure_logs(repo, status),
        "commit_messages": [row["commit"]["message"][:500] for row in commits[-15:]],
        "conversation": [{"author": (row["user"] or {}).get("login"), "body": (row["body"] or "")[:1200]}
                         for row in comments],
        "inline_comments": [{"path": row["path"], "line": row.get("line"), "body": (row["body"] or "")[:800]}
                            for row in inline],
        "reviews": shown_reviews(status["reviews"]),
        "other_open_prs": [f"#{row['number']} {row['title'][:200]}" for row in related
                           if row["number"] != int(number)],
    }
    if merge:
        evidence["merge_conflicts"] = {"files": merge["conflicts"][:MAX_MAIN_FILES], "git_notes": merge["notes"]}
    # Keep PR text intact as JSON data without giving it native prompt delimiters.
    return {"head": head, "base": merge_base, "main": main, "state": fingerprint(repo, pr, status, context), "blocked": blocked,
            "closes": len(closes),
            "trusted": context["trusted"], "author": (pr.get("user") or {}).get("login", ""), "merge": merge,
            "evidence": compact(evidence).replace("<", "\\u003c")}


# ---------------------------------------------------------------- decision


def validate_decision(decision, blocked=None, merging=False):
    if (not isinstance(decision, dict)
            or not {"action", "reason"} <= decision.keys() <= {"action", "reason", "edits", "description"}
            or decision["action"] not in ACTIONS or not isinstance(decision["reason"], str)
            or not decision["reason"].strip()):
        raise ValueError("Return exactly one of merge, repair or close with a non-empty reason.")
    action = decision["action"]
    if blocked and action in blocked:
        raise ValueError(f"{action} is not allowed: {blocked[action]}.")
    validated = {"action": action, "reason": " ".join(decision["reason"].split())[:MAX_REASON]}
    if action == "repair":
        # Main can merge without a textual conflict even when GitHub calls the branch conflicting.
        validated["edits"] = collect_edits(decision.get("edits"), minimum=0 if merging else 1)
    elif decision.get("edits", []) != []:
        raise ValueError("Only a repair may contain edits.")
    description = decision.get("description", "")
    if not isinstance(description, str) or len(description) > MAX_DESCRIPTION:
        raise ValueError(f"The description must be text of at most {MAX_DESCRIPTION} characters.")
    if description.strip():
        if action == "close":
            raise ValueError("A close cannot rewrite the description; leave it empty.")
        validated["description"] = description.strip()
    return validated


def safe_path(path):
    clean = PurePosixPath(path or ".")
    if clean.is_absolute() or ".." in clean.parts or ":" in path or len(path) > 400:
        return None
    return clean


def page(lines, first_line, count, unit):
    """Up to count numbered lines from first_line, whole lines only, within MAX_SOURCE_BYTES.

    A single line longer than the budget is cut and marked; the next page starts at the first line not shown."""
    out, size, index = [], 0, first_line
    for line in lines[first_line - 1:first_line - 1 + count]:
        numbered = str(index).encode() + b": " + line
        if out and size + len(numbered) > MAX_SOURCE_BYTES:
            break
        if len(numbered) > MAX_SOURCE_BYTES:
            numbered = numbered[:MAX_SOURCE_BYTES] + b" [line cut at the byte limit]\n"
        out.append(numbered)
        size += len(numbered)
        index += 1
    if not out:
        return "No lines at that position."
    end = index - 1
    more = f"; continue with first_line={end + 1}" if end < len(lines) else ""
    return f"{b''.join(out).decode(errors='replace')}\n[{unit} {first_line}-{end} of {len(lines)}{more}]"


def repository_tools(head, base, main=None, merge=None):
    """Bounded, read-only Git access to the reviewed head, its merge base, the current main tip and,
    for a branch that conflicts with main, main merged into the head."""
    from agents import function_tool

    revisions = {"head": head, "base": base, "main": main or base}
    if merge:
        revisions["merge"] = merge

    def limited(output):
        text = output[:MAX_SOURCE_BYTES].decode(errors="replace")
        return text + ("\n[byte limit reached]" if len(output) > MAX_SOURCE_BYTES else "")

    def read_file(path: str, revision: str = "head", first_line: int = 1) -> str:
        """Read up to 150 numbered lines of a file at the PR head ("head"), where the PR branched from main ("base"), current main ("main"), or main merged into the head with conflict markers ("merge", only when the branch conflicts)."""
        clean = safe_path(path)
        if clean is None or revision not in revisions or not 1 <= first_line <= 200_000:
            return f"Supply a relative path, revision {', '.join(revisions)}, and a positive line."
        try:
            contents = git("show", f"{revisions[revision]}:{clean}", binary=True, timeout=20)
        except (subprocess.SubprocessError, OSError):
            return "The file does not exist at that revision."
        if b"\0" in contents[:8000]:
            return "The file is binary."
        return page(contents.splitlines(keepends=True), first_line, 150, "lines")

    def search(text: str, path: str = ".", revision: str = "head") -> str:
        """Find a fixed string in files under a path at the PR head, base, main or merge; returns up to 5 matching lines per file."""
        clean = safe_path(path)
        if clean is None or revision not in revisions or not 0 < len(text) <= 200:
            return f"Supply 1-200 characters of text, a relative path, and revision {', '.join(revisions)}."
        args = ["git", "grep", "-I", "-n", "-F", "-m", "5", "-e", text, revisions[revision], "--", f":(literal){clean}"]
        with subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as process:
            output = process.stdout.read(MAX_SOURCE_BYTES + 1)
            process.kill()
        return limited(output.replace(revisions[revision].encode() + b":", b"")).rstrip() or "No match."

    def file_diff(path: str, first_line: int = 1) -> str:
        """Show the PR's diff for one file, 300 numbered diff lines from first_line; call again with the next first_line until the end."""
        clean = safe_path(path)
        if clean is None or not 1 <= first_line <= 1_000_000:
            return "Supply a relative path and a positive line."
        try:
            lines = git("diff", "--no-color", "-U6", base, head, "--", f":(literal){clean}",
                        binary=True, timeout=30).splitlines(keepends=True)
        except (subprocess.SubprocessError, OSError):
            return "The diff is unavailable."
        if not lines:
            return "No change to that file."
        return page(lines, first_line, 300, "diff lines")

    return [function_tool(read_file), function_tool(search), function_tool(file_diff)]


ORG_PULLS_QUERY = """
query($q: String!) {
  search(query: $q, type: ISSUE, first: 15) {
    nodes { ... on PullRequest { number title state mergedAt repository { nameWithOwner } } }
  }
}
"""


READERS = {"admin", "maintain", "write", "triage", "read"}
MAX_SCOPED_REPOSITORIES = 500  # the most an installation token can be restricted to


def readable_repositories(repo, token, author):
    """The owner's other installed repositories the PR author can read, for scoping the model's read token.

    Runs with a metadata-only token in a process that loads no third-party code; the model's process only ever
    holds a token restricted to this list, so its disclosure is bounded by the author's own access."""
    if not author or author.endswith("[bot]"):
        return []
    names, page_number = [], 1
    while True:
        rows = gh("api", f"installation/repositories?per_page=100&page={page_number}", token=token)["repositories"]
        names += [row["name"] for row in rows if row["full_name"] != repo]
        if len(rows) < 100:
            break
        page_number += 1
    readable = []
    for name in sorted(names):
        try:
            level = gh("api", f"repos/{repo.split('/')[0]}/{name}/collaborators/{author}/permission",
                       token=token)["permission"]
        except GitHubError as exc:
            if "HTTP 404" not in exc.output:  # not a collaborator; anything else must not silently narrow scope
                raise
            continue
        if level in READERS:
            readable.append(name)
    return readable[:MAX_SCOPED_REPOSITORIES]


def sandbox_command(user, command):
    """argv running `command` as the unprivileged sandbox user, with an empty environment and private /tmp and
    /home, so it can read neither this process's secrets nor files the runner left behind."""
    inner = ('mount -t tmpfs none /tmp && mount -t tmpfs none /home && cd "$0/work" && exec setpriv '
             '--reuid="$1" --regid="$1" --clear-groups --reset-env -- '
             'env HOME="$0/home" PATH="$2" TMPDIR=/tmp CI=true bash -lc "$3"')
    path = "/usr/local/bin:/usr/bin:/bin:" + ":".join(
        part for part in os.environ.get("PATH", "").split(":") if part.startswith("/opt/"))
    return ["sudo", "-n", "unshare", "--mount", "--propagation", "private", "--", "sh", "-c", inner,
            SANDBOX_ROOT, user, path, command]


def command_tools(head, user):
    """`run_command` in a scratch copy of `head` (the PR head, or its merge with main when the branch conflicts),
    run by an unprivileged user that holds no secret."""
    from agents import function_tool

    state = {"ready": False, "left": COMMAND_BUDGET_SECONDS}

    def prepare():
        work = f"{SANDBOX_ROOT}/work"
        subprocess.run(["sudo", "-n", "install", "-d", "-o", user, "-g", user, work], check=True, timeout=30)
        archive = git("archive", "--format=tar", head, binary=True, timeout=120)
        subprocess.run(["sudo", "-n", "-u", user, "tar", "-x", "-C", work], input=archive, check=True, timeout=120)
        subprocess.run(sandbox_command(user, "git init -q && git add -A && git -c user.name=review "
                                       "-c user.email=review@localhost commit -qm head"),
                       check=True, timeout=120, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        state["ready"] = True

    def run_command(command: str) -> str:
        """Run a bash command in a scratch Git checkout of the PR head, or of revision merge when the branch conflicts with main (network on, no secrets), for example to install dependencies, run tests or reproduce a defect; files you change persist between calls but are never committed. Returns the exit code and the end of the output."""
        if not 0 < len(command) <= 4_000:
            return "Supply a command of 1-4000 characters."
        limit = int(min(COMMAND_SECONDS, state["left"]))
        if limit < 1:
            return "The command time budget of this review is spent; decide from what you have."
        started = time.monotonic()
        try:
            if not state["ready"]:
                prepare()
            result = subprocess.run(sandbox_command(user, command), stdout=subprocess.PIPE,
                                    stderr=subprocess.STDOUT, timeout=limit)
            output, ending = result.stdout, f"exit code {result.returncode}"
        except subprocess.TimeoutExpired as exc:
            output, ending = exc.stdout or b"", f"stopped after {limit} seconds"
        except (subprocess.SubprocessError, OSError) as exc:
            return f"The sandbox is unavailable: {type(exc).__name__}."
        finally:
            # Nothing it started survives the call: no process watches the review afterwards.
            subprocess.run(["sudo", "-n", "pkill", "-KILL", "-u", user], timeout=30,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            state["left"] -= time.monotonic() - started
        text = output.decode(errors="replace")
        if len(text) > MAX_COMMAND_OUTPUT:
            text = "[earlier output cut]\n" + text[-MAX_COMMAND_OUTPUT:]
        return f"{ending}\n{text}".rstrip()

    return [function_tool(run_command)]


def organization_tools(repo, token):
    """Read-only access to the owner's other repositories the PR author can read (the token is restricted to
    them), for companion changes and consumers."""
    from agents import function_tool

    owner = repo.split("/")[0]

    def other_repository(name):
        return re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", name or "") and f"{owner}/{name}" != repo

    def org_read_file(repository: str, path: str, first_line: int = 1) -> str:
        """Read 150 numbered lines of a file on the default branch of another repository of the same owner."""
        clean = safe_path(path)
        if not other_repository(repository) or clean is None or not 1 <= first_line <= 200_000:
            return "Supply another repository name (without owner), a relative path and a positive line."
        try:
            # Encoded, so a `?` or `#` in the path cannot add query parameters such as another ref.
            item = gh("api", f"repos/{owner}/{repository}/contents/{quote(str(clean), safe='/')}",
                      token=token, attempts=2)
        except GitHubError as exc:
            return "Not found." if "404" in exc.output else "The file is unavailable."
        if isinstance(item, list):
            return "Directory: " + " ".join(row["name"] for row in item[:200])
        if item.get("encoding") != "base64":
            return "The file is not readable text."
        contents = base64.b64decode(item["content"])
        if b"\0" in contents[:8000]:
            return "The file is binary."
        return page(contents.splitlines(keepends=True), first_line, 150, "lines")

    def org_pull_requests(text: str) -> str:
        """Search pull requests (open, merged and closed) across the owner's repositories you can read; up to 15 results."""
        if not 0 < len(text) <= 200:
            return "Supply 1-200 characters of search text."
        query = f"org:{owner} is:pr {text.replace(chr(34), ' ')}"
        try:
            nodes = gh("api", "graphql", token=token, attempts=2,
                       payload={"query": ORG_PULLS_QUERY, "variables": {"q": query}})["data"]["search"]["nodes"]
        except (GitHubError, KeyError, TypeError):
            return "The search is unavailable."
        rows = [f"{row['repository']['nameWithOwner'].split('/')[1]}#{row['number']} "
                f"{'MERGED' if row.get('mergedAt') else row['state']} {row['title'][:160]}"
                for row in nodes if row]
        return "\n".join(rows) or "No match."

    return [function_tool(org_read_file), function_tool(org_pull_requests)]


def precheck_repair(head, edits, conflicts=()):
    """Apply the proposed edits to the head files locally, with the limits GitHub's commit path has,
    so an edit that could not be committed is redecided instead of reaching publication.

    For a merge with main, `head` is the merged tree and every conflicted file must be left without markers.
    Returns the edited files."""
    def load(path):
        try:
            entry = git("ls-tree", "-l", head, "--", path, timeout=20).strip()
        except subprocess.SubprocessError:
            entry = ""
        if not entry:
            return None
        mode, kind, _sha, size = entry.split("\t", 1)[0].split()
        if kind != "blob" or mode not in {"100644", "100755"}:
            raise ValueError(f"{path} is not a regular file (a symlink, submodule or directory); a repair cannot edit it.")
        if int(size) > MAX_FILE_BYTES:
            raise ValueError(f"{path} is larger than {MAX_FILE_BYTES} bytes; a repair cannot edit it.")
        try:
            return git("show", f"{head}:{path}", binary=True, timeout=20).decode("utf-8")
        except UnicodeDecodeError as exc:
            raise ValueError(f"{path} is not UTF-8 text; a repair cannot edit it.") from exc
    files = apply_edits(edits, load)

    def merged_text(path):
        if path in files:
            return files[path]
        try:
            return git("show", f"{head}:{path}", binary=True, timeout=20).decode("utf-8")
        except (subprocess.SubprocessError, UnicodeDecodeError):
            return ""  # deleted by the merge, or binary: Git kept the PR's version, which has no markers

    unresolved = [path for path in conflicts if CONFLICT_MARKER.search(merged_text(path))]
    if unresolved:
        raise ValueError("The merge with main still has conflict markers in " + ", ".join(unresolved[:10])
                         + "; resolve every conflicted file at revision merge.")
    return files


def system_prompt(names):
    """prompt.md with each `<!-- tool:NAME -->...<!-- /tool -->` block kept only when tool NAME is offered."""
    def keep(match):
        return match.group(2) if match.group(1) in names else ""
    text = Path(__file__).with_name("prompt.md").read_text()
    return re.sub(r"<!-- tool:(\w+) -->(.*?)<!-- /tool -->", keep, text, flags=re.S)


def run_model(text, tools, attempt):
    from chack_agent import AgentConfig, Chack, ChackConfig, CredentialsConfig, LoggingConfig
    from chack_agent import ModelConfig, SessionConfig, ToolsConfig

    token = os.environ.get("CODEX_ACCESS_TOKEN")
    if not token:
        raise ValueError("CODEX_ACCESS_TOKEN is missing")
    config = ChackConfig(
        model=ModelConfig(provider="codex", api_key_type="codex", primary=REVIEW_MODEL),
        agent=AgentConfig(main_action="github_action", sub_action="pr_quality_review",
                          max_runtime_minutes=30, require_task_steps_manager_init_first=False,
                          output_schema_json=SCHEMA, output_schema_name="pr_decision",
                          output_schema_strict=True, budget_tool_injection_enabled=False),
        session=SessionConfig(max_turns=60),
        tools=ToolsConfig(task_steps_manager_enabled=False),
        credentials=CredentialsConfig(codex_access_token=token),
        logging=LoggingConfig(level="WARNING"),
        system_prompt=system_prompt({tool.name for tool in tools}),
        env={},
    )
    run = f"{os.environ.get('GITHUB_RUN_ID', 'local')}:{os.environ.get('GITHUB_RUN_ATTEMPT', '1')}:{attempt}"
    result = Chack(config).run(session_id=f"pr-quality-review:{run}", tools_override=tools,
                               max_tools_used_override=50, text=text,
                               require_task_steps_manager_init_first=False)
    if result.error:
        raise RuntimeError(f"The reviewer model failed: {str(result.error)[:300]}")
    return json.loads(result.output)


def review_tools(saved):
    """The model's read-only tools; other repositories of the owner only for a trusted PR."""
    # Taken out of the environment before any installed third-party code is imported.
    org_token = os.environ.pop("ORG_READ_TOKEN", "")
    # An outside author could otherwise steer the model into quoting private repositories in the public close
    # reason; an untrusted PR cannot be merged on this evidence anyway. The token reaches only ORG_READ_REPOS.
    scoped = bool(saved.get("trusted") and os.environ.get("ORG_READ_REPOS"))
    if scoped and not org_token:
        raise RuntimeError("No read token for the owner's other repositories; refusing to decide without them.")
    merge = (saved.get("merge") or {}).get("tree")
    tools = repository_tools(saved["head"], saved["base"], saved.get("main"), merge)
    if os.environ.get("REVIEW_SANDBOX_USER"):
        tools += command_tools(merge or saved["head"], os.environ["REVIEW_SANDBOX_USER"])
    if scoped:
        tools += organization_tools(os.environ["GITHUB_REPOSITORY"], org_token)
    return tools


def decide(saved, model=run_model):
    text = f"{CACHE_BREAKPOINT}\nReview this pull request.\n{saved['evidence']}"
    tools = review_tools(saved) if model is run_model else []
    merge = saved.get("merge")
    problem = ""
    for attempt in range(DECISION_ATTEMPTS):
        prompt = text if not problem else (
            f"{text}\n\nYour previous answer was rejected: {problem} Decide again within allowed_actions.")
        try:
            decision = validate_decision(model(prompt, tools, attempt), saved["blocked"], merging=bool(merge))
            if decision["action"] == "repair":
                if merge:
                    precheck_repair(merge["tree"], decision["edits"], merge["conflicts"])
                else:
                    precheck_repair(saved["head"], decision["edits"])
            return decision
        except (ValueError, json.JSONDecodeError) as exc:
            problem = str(exc)[:500]
    raise RuntimeError(f"The reviewer returned no valid decision: {problem}")


# ---------------------------------------------------------------- publication


def requeue(repo, number, head, token):
    """Start a fresh review of the same PR (the PR or main changed, or GitHub refused the merge)."""
    workflow = own_workflow()
    attempt = int(os.environ.get("REVIEW_ATTEMPT") or 0)
    if attempt >= 3:
        summary("Three reviews in a row were overtaken by changes; the hourly sweep reviews this PR again.")
        return
    inputs = {"pr": str(number), "apply": "true", "attempt": str(attempt + 1)}
    if head and dispatch_trusted(repo, head):
        inputs["trusted_head"] = head  # keep a maintainer's authorization for this head only
    branch = gh("api", f"repos/{repo}")["default_branch"]
    # Dispatched as this reviewer's App, so the new run can tell its carried authorization from a forged one.
    gh("api", "--method", "POST", f"repos/{repo}/actions/workflows/{workflow}/dispatches",
       payload={"ref": branch, "inputs": inputs}, token=token)


def comment_text(text):
    return text.replace("@", "@" + chr(0x200b))  # a reason quoting @name must not notify that account


def close_pr(repo, number, reason, head, token, needs_human=False):
    """Explain once, then close; returns False when the PR moved to a new head first."""
    advice = (f"It reached {CLOSE_CAP} closes and waits for a person (label {NEEDS_HUMAN}); reopening it does not "
              "start another automatic review." if needs_human else "Push a fix and reopen the PR to get a new review.")
    body = comment_text(f"Final quality review closed this PR: {reason}\n\n{advice}") + "\n" + closed_marker(head)
    pr = gh("api", endpoint(repo, number))
    if pr["head"]["sha"] != head:
        return False
    latest = newest(f"repos/{repo}/issues/{number}/comments", pr.get("comments", 0), count=1)
    if latest and latest[0]["body"] == body:  # a retried close does not post the reason twice
        comment = latest[0]
    else:
        comment = gh("api", f"repos/{repo}/issues/{number}/comments", "-f", f"body={body}", token=token)

    def withdraw():  # never leave a "closed" explanation on an open PR
        gh("api", "--method", "DELETE", f"repos/{repo}/issues/comments/{comment['id']}", token=token)

    try:
        closed = gh("api", "--method", "PATCH", endpoint(repo, number), "-f", "state=closed", token=token)
    except GitHubError:
        withdraw()
        raise
    # The close records the head it closed; a push that landed after the check above is unreviewed: undo the close.
    if closed["head"]["sha"] != head:
        gh("api", "--method", "PATCH", endpoint(repo, number), "-f", "state=open", token=token)
        withdraw()
        return False
    if needs_human:  # the hourly runner billing check alerts on this label
        gh("api", "--method", "POST", f"repos/{repo}/issues/{number}/labels", payload={"labels": [NEEDS_HUMAN]},
           token=token)
    return True


def unapplied_marker(head):
    return f"<!-- final-quality-unapplied-repair {head} -->"


def awaiting_author(repo, number, head, comments=None, token=None):
    """True when the newest comment is this reviewer's uncommittable repair for `head`: deciding again
    on the same evidence would only repeat it, so neither the sweep nor a review runs until a push or reply."""
    app = os.environ.get("REVIEWER_APP", "")
    if not app:
        return False  # without this reviewer's identity no comment is trusted to hold reviews
    if comments is None:
        # The pulls endpoint carries the conversation's comment count too; the App has no Issues permission.
        comments = gh("api", f"repos/{repo}/pulls/{number}", token=token).get("comments", 0)
    latest = newest(f"repos/{repo}/issues/{number}/comments", comments, count=1, token=token)
    if not latest:
        return False
    # The marker must be the comment's last line: quoted edit text can contain a marker for another head.
    return own_comment(latest[0]) and (latest[0].get("body") or "").endswith("\n" + unapplied_marker(head))


def own_comment(row):
    """Only this reviewer's App posts as `<slug>[bot]`; a person or another App posting the same text is not it."""
    app, user = os.environ.get("REVIEWER_APP", ""), row.get("user") or {}
    return bool(app) and user.get("type") == "Bot" and user.get("login") == f"{app}[bot]"


def unapplied_repair_body(reason, edits, cause):
    """The repair verdict with its edits quoted, bounded well under GitHub's 65,536-character comment limit."""
    parts = [f"Final quality review asks for a repair it could not commit automatically ({cause}).\n\n"
             f"Reason: {reason}\n\nProposed edits:"]
    used = sum(map(len, parts))
    for edit in edits:
        fence = "`" * max(3, 1 + max((len(run) for run in re.findall(r"`+", edit["before"] + edit["after"])), default=0))
        block = (f"\n\n`{edit['path']}` replace:\n{fence}\n{edit['before']}\n{fence}\nwith:\n"
                 f"{fence}\n{edit['after']}\n{fence}")
        if used + len(block) > MAX_UNAPPLIED_REPAIR:
            parts.append(f"\n\n(The remaining edits, starting with `{edit['path']}`, exceed the comment budget.)")
            break
        parts.append(block)
        used += len(block)
    parts.append("\n\nApply the change, or push a fix, to get a new review.")
    return "".join(parts).replace("@", "@" + chr(0x200b))


def post_unapplied_repair(repo, pr, reason, edits, cause, token):
    """Post the repair once for this head; returns False when a push landed first (nothing is left behind)."""
    number, head = pr["number"], pr["head"]["sha"]
    body = unapplied_repair_body(reason, edits, cause) + "\n" + unapplied_marker(head)
    latest = newest(f"repos/{repo}/issues/{number}/comments", pr.get("comments", 0), count=1)
    if latest and latest[0]["body"] == body and own_comment(latest[0]):  # a retried publish does not repeat itself
        return True
    # Sent on stdin, so a long body never meets the argument-size limit.
    posted = gh("api", "--method", "POST", f"repos/{repo}/issues/{number}/comments", payload={"body": body}, token=token)
    if gh("api", endpoint(repo, number))["head"]["sha"] != head:  # edits for an older head must not linger
        gh("api", "--method", "DELETE", f"repos/{repo}/issues/comments/{posted['id']}", token=token)
        return False
    return True


def commit_merge_repair(repo, number, pr, merge, edits, reason, token):
    """Main merged into the PR head, conflicts resolved by the edits, pushed as one merge commit.

    GitHub's commit API cannot create a merge commit, so it is built in a scratch repository and pushed.
    The push only fast-forwards the reviewed head: a branch that moved meanwhile refuses it."""
    head = pr["head"]["sha"]
    head_repo = pr["head"]["repo"]
    if not head_repo or head_repo["full_name"] != repo or pr["head"]["ref"] == pr["base"]["ref"]:
        raise ValueError("only branches of this repository can be repaired")
    if not all(SHA.fullmatch(merge.get(key) or "") for key in ("main", "base")):
        raise ValueError("Invalid revision")
    work = Path(os.environ["RUNNER_TEMP"]) / "pr-review-merge"
    shutil.rmtree(work, ignore_errors=True)
    subprocess.run(["git", "init", "--quiet", str(work)], check=True, timeout=30)
    os.chdir(work)
    fetch_revisions(repo, head, merge["main"], merge["base"])
    tree, conflicts, _notes = merge_main(head, merge["main"], merge["base"])
    files = precheck_repair(tree, collect_edits(edits, minimum=0), conflicts)
    app = os.environ.get("REVIEWER_APP") or "final-quality-review"
    env = dict(os.environ, GIT_INDEX_FILE=str(work / "repair-index"), GIT_AUTHOR_NAME=f"{app}[bot]",
               GIT_AUTHOR_EMAIL=f"{app}[bot]@users.noreply.github.com", GIT_COMMITTER_NAME=f"{app}[bot]",
               GIT_COMMITTER_EMAIL=f"{app}[bot]@users.noreply.github.com")

    def run(*args, text=None):
        return subprocess.run(["git", *args], input=text, capture_output=True, check=True, timeout=120,
                              env=env, encoding="utf-8").stdout.strip()

    run("read-tree", tree)
    for path, text in files.items():
        mode = (run("ls-tree", tree, "--", path).split() or ["100644"])[0]
        run("update-index", "--add", "--cacheinfo", f"{mode},{run('hash-object', '-w', '--stdin', text=text)},{path}")
    commit = run("commit-tree", run("write-tree"), "-p", head, "-p", merge["main"],
                 "-m", repair_marker(number), "-m", reason)
    header = "AUTHORIZATION: basic " + base64.b64encode(f"x-access-token:{token}".encode()).decode()
    pushed = subprocess.run(["git", "-c", f"http.https://github.com/.extraheader={header}", "push", "--quiet",
                             f"https://github.com/{repo}.git", f"{commit}:refs/heads/{pr['head']['ref']}"],
                            capture_output=True, text=True, timeout=300)
    if pushed.returncode:
        raise GitHubError("git push of the merge with main failed", pushed.stdout + pushed.stderr)
    return {"oid": commit}


def publish(repo, number, entry, apply):
    decision = validate_decision(entry["decision"], merging=bool(entry.get("merge")))
    action, reason = decision["action"], decision["reason"]
    summary(f"PR #{number}: {action}. {reason}")
    if not apply:
        return
    token = os.environ.get("PR_REVIEW_GITHUB_TOKEN")
    if not token:
        raise RuntimeError("The reviewer has no GitHub App token to publish its decision.")
    pr, status = pr_state(repo, number)
    if pr["state"] != "open":
        summary("Nothing applied: the PR was closed during the review.")
        return
    if pr["head"]["sha"] != entry["head"]:
        summary("Nothing applied: new commits arrived during the review; they get their own review.")
        return
    if pr["base"]["ref"] != pr["base"]["repo"]["default_branch"]:
        summary("Nothing applied: the PR was retargeted during the review.")
        return
    context = judged_context(repo, pr)
    # A close decided without the model (preset) did not judge checks or mergeability.
    if not entry.get("preset") and fingerprint(repo, pr, status, context) != entry["state"]:
        summary("Main, checks, reviews or the description changed after the review; reviewing again.")
        requeue(repo, number, entry["head"], token)
        return
    api = endpoint(repo, number)
    if decision.get("description"):
        # Before the merge or repair, so the squash and the next review see the corrected description.
        gh("api", "--method", "PATCH", api, payload={"body": decision["description"]}, token=token)
        summary("The PR description was rewritten by the reviewer.")
    if action == "close":
        needs_human = int(entry.get("closes") or 0) + 1 >= CLOSE_CAP
        if not close_pr(repo, number, reason, entry["head"], token, needs_human):
            summary("Nothing applied: new commits arrived during the review; they get their own review.")
            return
    elif action == "repair":
        try:
            if not context["trusted"]:
                # An App commit must not be steered by an author without write access: the verdict is posted instead.
                raise ValueError("the author has no write access, so the repair is left for the author to apply")
            if entry.get("merge"):
                commit = commit_merge_repair(repo, number, pr, entry["merge"], decision["edits"], reason, token)
            else:
                commit = commit_repair(gh, repo, number, pr, decision["edits"], reason, token)
        except (ValueError, GitHubError, GraphQLRejected) as exc:
            current = gh("api", api)
            if current["head"]["sha"] != entry["head"]:  # a push won the race (a merge push is refused then)
                summary("Nothing applied: new commits arrived during the review; they get their own review.")
                return
            if isinstance(exc, (GitHubError, GraphQLRejected)) and not refused_for_good(exc.output):
                raise  # only a final rejection is explained; anything else fails so a later review retries
            # The verdict stands even when GitHub cannot take the edits (file too large, not a regular
            # file, a fork branch): leave it on the PR for its author instead of failing the run.
            cause = " ".join(str(exc).split())[:500]
            try:
                if not post_unapplied_repair(repo, current, reason, decision["edits"], cause, token):
                    summary("Nothing applied: new commits arrived during the review; they get their own review.")
                    return
            except GitHubError as posted:
                raise RuntimeError(f"The repair could not be committed ({cause}) "
                                   f"nor explained on the PR ({posted})") from exc
            summary(f"The repair could not be committed ({cause}); the verdict and proposed edits "
                    "were posted on the PR instead.")
            print(f"::warning::Repair not committed: {cause}")
            return
        summary(f"Repair {commit['oid']} committed; checks and a new review run on it.")
        return
    else:
        if pr["draft"]:
            # Drafts are reviewed like every PR, but GitHub refuses to merge one until it is marked ready.
            gh("api", "graphql", "-f", f"query={READY_FOR_REVIEW_MUTATION}", "-f", f"id={pr['node_id']}",
               token=token, attempts=2)
        try:
            response = gh("api", "--method", "PUT", f"{api}/merge", "-f", f"sha={entry['head']}",
                          "-f", "merge_method=squash", "-f", f"commit_title={pr['title'][:200]} (#{number})",
                          "-f", f"commit_message=Final quality review: {reason}", token=token, attempts=2)
        except GitHubError as exc:
            if "workflow" in exc.output and "permission" in exc.output:
                raise RuntimeError("The GitHub App needs the Workflows write permission to merge "
                                   "a PR that changes workflow files.") from exc
            if re.search(r"HTTP 40[59]", exc.output):
                summary("GitHub refused the merge (base moved or head changed); reviewing again.")
                requeue(repo, number, entry["head"], token)
                return
            raise
        if not response.get("merged"):
            raise RuntimeError("GitHub did not confirm the merge.")
    confirmed = gh("api", api)
    if confirmed["state"] != "closed" or confirmed["merged"] != (action == "merge"):
        raise RuntimeError(f"GitHub did not confirm the final {action} state.")
    summary(f"GitHub confirmed {action}.")
    if action == "merge":  # the PR is merged either way; a lost comment must not fail the run
        try:
            gh("api", f"repos/{repo}/issues/{number}/comments", "-f",
               f"body={comment_text(f'Final quality review merged this PR: {reason}')}", token=token)
        except GitHubError as exc:
            summary(f"The merge reason could not be posted as a comment: {exc.output[-200:]}")


# ---------------------------------------------------------------- sweep

SWEEP_IDLE_SECONDS = 40 * 60
MERGEABILITY_POLLS = 6
STALE_RUN_SECONDS = 2 * 3600  # longer than the review (50 min) and publish (10 min) job timeouts


def listing(path, token, key=None, pages=30):
    """Every item of a paginated GitHub listing (100 per page, at most `pages` pages)."""
    rows = []
    for page in range(1, pages + 1):
        data = gh("api", f"{path}&per_page=100&page={page}", token=token)
        batch = data[key] if key else data
        rows += batch
        if len(batch) < 100:
            break
    return rows


def sweep(token, repository="", conflicts=False):
    """Start a review for every open, ready PR that has been idle without a decision.

    With `repository`, only that repository is swept (each repository's own hourly workflow)
    and its PR numbers and errors are logged, since the log is that repository's own.
    With `conflicts` (a push to main), every PR that now conflicts with main is reviewed at once
    instead: it gets no CI, so nothing else would start its review."""
    repos = [repository] if repository else []
    page = 1
    while not repository:
        data = gh("api", f"installation/repositories?per_page=100&page={page}", token=token)
        repos += [row["full_name"] for row in data["repositories"] if not row["archived"]]
        if len(data["repositories"]) < 100:
            break
        page += 1
    started, failed = 0, 0
    for repo in repos:
        try:
            count, errors = sweep_repository(repo, token, log=bool(repository), conflicts=conflicts)
        except GitHubError as exc:
            count, errors = 0, [exc]
        # One unreadable repository or PR must not hide the others; the run still fails so it is seen and retried.
        started += count
        failed += bool(errors)
        if repository:
            for exc in errors:
                summary(str(exc))
    # Installation-wide, only counts are printed: that log may be visible more widely than the repositories.
    summary(f"Started {started} review(s) across {len(repos)} repositories.")
    if failed:
        raise RuntimeError(f"{failed} repositories could not be swept.")


def conflicting(repo, number, token):
    """Whether the PR conflicts with main; GitHub computes it lazily after main moves."""
    for _ in range(MERGEABILITY_POLLS):
        mergeable = gh("api", f"repos/{repo}/pulls/{number}", token=token).get("mergeable")
        if mergeable is not None:
            return mergeable is False
        time.sleep(10)
    return False  # still unknown: the hourly sweep picks it up


def sweep_repository(repo, token, log=False, conflicts=False):
    """Dispatch reviews for one repository's idle PRs (or, with `conflicts`, its PRs that conflict with main);
    returns how many started and each PR's error."""
    try:
        workflow = gh("api", f"repos/{repo}/actions/workflows/pr-review.yml", token=token)
    except GitHubError as exc:
        if "HTTP 404" in exc.output:  # this repository has no reviewer
            return 0, []
        raise
    started, errors = 0, []
    pulls = listing(f"repos/{repo}/pulls?state=open", token)
    default = pulls[0]["base"]["repo"]["default_branch"] if pulls else ""
    idle = [row for row in pulls if row["base"]["ref"] == default and allowed_author(row)
            and (conflicts or iso_age(row["updated_at"]) > SWEEP_IDLE_SECONDS)]
    if conflicts:
        try:
            idle = [row for row in idle if conflicting(repo, row["number"], token)]
        except GitHubError as exc:
            return 0, [exc]
    if not idle:
        return 0, []
    active = set()
    for state in ("requested", "queued", "in_progress", "waiting", "pending"):
        for run in listing(f"repos/{repo}/actions/workflows/{workflow['id']}/runs?status={state}", token,
                           key="workflow_runs"):
            numbers = set(re.findall(r"\b(\d+)\b", run["display_title"]))
            # A rerun keeps its run's creation time; its own attempt started at run_started_at.
            if iso_age(max(filter(None, (run["created_at"], run.get("run_started_at"))))) < STALE_RUN_SECONDS:
                active |= numbers
            elif numbers & {str(row["number"]) for row in idle}:
                # A review that never started or hung past every job timeout is replaced.
                gh("api", "--method", "POST", f"repos/{repo}/actions/runs/{run['id']}/cancel", token=token)
    for row in idle:
        if str(row["number"]) in active:
            continue
        try:
            if awaiting_author(repo, row["number"], row["head"]["sha"], token=token):
                continue  # its repair for this head is posted and waits for the author
            gh("api", "--method", "POST", f"repos/{repo}/actions/workflows/{workflow['id']}/dispatches", token=token,
               payload={"ref": default, "inputs": {"pr": str(row["number"]), "apply": "true"}})
        except GitHubError as exc:
            errors.append(exc)  # the other idle PRs are still started
            continue
        if log:
            summary(f"Started a review for {'conflicting' if conflicts else 'idle'} PR #{row['number']}.")
        started += 1
    return started, errors


# ---------------------------------------------------------------- entry point


def resolve_pr(repo):
    number = os.environ.get("REVIEW_PR", "")
    if number or os.environ.get("GITHUB_EVENT_NAME") != "workflow_run":
        return number
    run = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text()).get("workflow_run") or {}
    if run.get("event") != "pull_request":
        return ""
    numbers = [str(row["number"]) for row in run.get("pull_requests") or []
               if (row.get("base") or {}).get("repo", {}).get("name") == repo.split("/")[1]]
    if numbers:
        return numbers[0]
    # Fork PRs are not listed on the run; match the exact open head instead.
    rows = gh("api", "--method", "GET", f"repos/{repo}/pulls", "-f", "state=open", "-f", "per_page=100")
    matches = [str(row["number"]) for row in rows if row["head"]["sha"] == run.get("head_sha")]
    return matches[0] if len(matches) == 1 else ""


def main():
    repo = os.environ["GITHUB_REPOSITORY"]
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repo):
        raise ValueError("Invalid repository")
    state_file = Path(os.environ["RUNNER_TEMP"]) / "pr-review-snapshot.json"
    mode = sys.argv[1]
    if mode == "sweep":
        sweep(os.environ["PR_REVIEW_GITHUB_TOKEN"], repo if os.environ.get("SWEEP_SCOPE") == "repository" else "",
              conflicts=os.environ.get("SWEEP_CONFLICTS") == "true")
        return
    if mode == "scope":
        saved = json.loads(state_file.read_text())
        token = os.environ.pop("ORG_SCOPE_TOKEN")
        try:
            names = readable_repositories(repo, token, saved["author"]) if saved["trusted"] else []
        finally:
            gh("api", "--method", "DELETE", "installation/token", token=token)  # owner-wide: never outlive this step
        action_output("repositories", ",".join(names))
        return
    if mode == "review":
        saved = json.loads(state_file.read_text())
        merge = saved.get("merge")
        action_output("decision", compact({"head": saved["head"], "state": saved["state"], "decision": decide(saved),
                                           "closes": saved["closes"],
                                           **({"merge": {"main": merge["main"], "base": merge["base"]}} if merge else {})}))
        return
    number = resolve_pr(repo) if mode == "snapshot" else os.environ.get("REVIEW_PR", "")
    if mode == "snapshot" and not number:
        summary("No open PR matches this event.")
        return
    if not re.fullmatch(r"[1-9][0-9]*", number):
        raise ValueError("Invalid PR number")
    if mode == "snapshot":
        saved = snapshot(repo, number)
        if "preset" in saved:
            summary(f"PR #{number}: {saved['preset']['reason']}")
            action_output("decision", compact({"head": saved["head"], "state": "", "decision": saved["preset"],
                                               "closes": saved["closes"], "preset": True}))
            action_output("pr", number)
            return
        if "evidence" not in saved:
            summary(f"PR #{number}: {saved['reason']}")
            return
        state_file.write_text(compact(saved))
        action_output("trusted", "true" if saved["trusted"] else "false")
        action_output("pr", number)
    elif mode == "publish":
        entry = json.loads(os.environ["REVIEW_DECISION"])
        publish(repo, number, entry, os.environ.get("REVIEW_APPLY") == "true")
    else:
        raise ValueError(f"Unknown mode: {mode}")


if __name__ == "__main__":
    main()
