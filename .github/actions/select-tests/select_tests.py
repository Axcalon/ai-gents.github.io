"""Print the test files a pull request can affect, one per line, or ALL.

Reads the changed paths (old and new names, NUL- or newline-separated) on stdin.
A test file is selected when it changed, when it imports a changed module or a
module at most --importer-depth imports away from one (0 follows every
importer), or when it, or a module it directly
imports, names a changed data file (by repository path, file name, or a glob
string literal that matches it, which for a Python module counts only in a
test file that walks the sources); package data also reaches the tests that
import a module of its package. Prints ALL when a path matches the run-all
pattern (dependencies, test configuration, CI). Prints nothing when no test can
be affected.
"""

from __future__ import annotations

import argparse
import ast
from fnmatch import fnmatch
import os
from pathlib import Path, PurePosixPath
import re
import sys

SKIP_DIRS = {".git", "node_modules", ".venv", "venv", ".ci-venv", "site-packages", "__pycache__", "build", "dist",
             ".tox", ".mypy_cache", ".pytest_cache"}
GLOB = re.compile(r"""["']([^"'\n]*[*?][^"'\n]*)["']""")

# Pattern matching adds a statement container on Python 3.10 and newer.
STATEMENT_CONTAINERS = (ast.stmt, ast.ExceptHandler)
if hasattr(ast, "match_case"):
    STATEMENT_CONTAINERS += (ast.match_case,)


def python_files(root: Path):
    for directory, dirs, files in os.walk(root):
        dirs[:] = [name for name in dirs if name not in SKIP_DIRS]
        for name in files:
            if name.endswith(".py"):
                yield (Path(directory) / name).relative_to(root).as_posix()


def dotted(path: str) -> str:
    parts = list(PurePosixPath(path).with_suffix("").parts)
    if parts[-1] == "__init__" and len(parts) > 1:
        parts.pop()
    return ".".join(parts)


def suffixes(name: str) -> set[str]:
    """``a.b.c`` -> {a.b.c, b.c, c}: code also imports modules with a sub-directory on sys.path."""
    parts = name.split(".")
    return {".".join(parts[i:]) for i in range(len(parts))}


def imports(tree: ast.AST, package: str) -> set[str]:
    names: set[str] = set()
    pending = [tree]
    while pending:
        node = pending.pop()
        # Imports are statements. Expressions, annotations and patterns cannot contain them.
        pending.extend(child for child in ast.iter_child_nodes(node)
                       if isinstance(child, STATEMENT_CONTAINERS))
        if isinstance(node, ast.Import):
            names.update(alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom):
            base = node.module or ""
            if node.level:
                anchor = package.split(".")[: max(len(package.split(".")) - node.level + 1, 0)]
                base = ".".join([*anchor, base] if base else anchor)
            if base:
                names.add(base)
                names.update(f"{base}.{alias.name}" for alias in node.names)
    return names


def specific(pattern: str) -> bool:
    """A glob that names a kind of file (``*_chack.yaml``), not just an extension (``*.md``)."""
    stem = PurePosixPath(re.sub(r"[*?]|\[[^]]*\]", "", pattern)).name.rsplit(".", 1)[0].strip("/._-")
    return len(stem) >= 3


def extension(pattern: str) -> bool:
    """A glob that names a file extension (``*.tf``), not a bare wildcard such as a CORS ``"*"``."""
    return re.search(r"\.[\w-]+$", PurePosixPath(pattern).name) is not None


def names_file(source: str, globs: list[str], path: str, any_glob: bool) -> bool:
    name = PurePosixPath(path).name
    if path in source or (len(name) > 3 and re.search(r"(?<![\w.-])" + re.escape(name) + r"(?![\w-])", source)):
        return True
    return any(((any_glob and extension(pattern)) or specific(pattern)) and (fnmatch(name, pattern) or fnmatch(path, "*/" + pattern.lstrip("*/")))
               for pattern in globs)


def select(root: Path, changed: list[str], test_roots: list[str], run_all: str,
           importer_depth: int = 2) -> list[str] | None:
    if run_all and any(re.search(run_all, path) for path in changed):
        return None
    if not changed:
        return []
    files = sorted(python_files(root))
    sources = {path: (root / path).read_text(encoding="utf-8", errors="replace") for path in files}

    def is_test(path: str) -> bool:
        return (any(path == r or path.startswith(r.rstrip("/") + "/") for r in test_roots)
                and PurePosixPath(path).name.startswith("test_"))

    python_changed = any(path.endswith(".py") for path in changed)
    data_changed = any(not path.endswith(".py") for path in changed)
    globs = {path: GLOB.findall(source) for path, source in sources.items() if data_changed or is_test(path)}

    # Python changes propagate through every importer. Data changes only reach
    # their immediate test importers, so parse just test files for a data-only diff.
    by_suffix: dict[str, set[str]] = {}
    for path in files:
        for suffix in suffixes(dotted(path)):
            by_suffix.setdefault(suffix, set()).add(path)
    imported: dict[str, set[str]] = {}
    importers: dict[str, set[str]] = {path: set() for path in files}
    for path, source in sources.items():
        if not python_changed and not is_test(path):
            continue
        try:
            tree = ast.parse(source)
        except SyntaxError:
            continue
        package = dotted(path) if path.endswith("__init__.py") else dotted(path).rpartition(".")[0]
        names = imports(tree, package)
        imported[path] = names
        for name in names:
            for target in by_suffix.get(name, ()):
                if target != path:
                    importers[target].add(path)

    seeds: set[str] = set()
    data_readers: set[str] = set()
    removed_modules: set[str] = set()
    for path in changed:
        if path.endswith(".py"):
            if path in sources:
                seeds.add(path)
            else:
                removed_modules |= suffixes(dotted(path))  # deleted or renamed away: its importers break
            # A test walking the source tree (``rglob("*.py")``) reads every module without importing it.
            data_readers |= {p for p in globs if p != path and is_test(p) and names_file(sources[p], globs[p], path, True)}
        else:
            # A test globbing an extension (``*.tf``) checks every such file; a module doing so is a generic walker.
            readers = {p for p, source in sources.items() if names_file(source, globs[p], path, is_test(p))}
            data_readers |= readers
            # Package data nothing names (templates found by a directory walk) is read by its package's modules.
            for parent in PurePosixPath(path).parents if not readers else ():
                if parent.as_posix() != "." and (parent / "__init__.py").as_posix() in sources:
                    data_readers.update(p for p in sources if PurePosixPath(p).parent == parent)
                    break
    if removed_modules:
        seeds.update(path for path, names in imported.items() if names & removed_modules)

    # Through large modules nearly every test imports nearly every module. The tests near a change are the
    # ones that exercise it, so importers are followed a bounded number of steps, nearest first.
    reached, frontier, steps = set(seeds), set(seeds), 0
    while frontier and (importer_depth == 0 or steps < importer_depth):
        frontier = {importer for path in frontier for importer in importers.get(path, ())} - reached
        reached |= frontier
        steps += 1
    # A data file reaches the tests that name it and the tests that import a module naming it; following
    # importers further would pull in every caller of a generic file loader.
    reached |= {path for path in data_readers if is_test(path)}
    reached |= {test for reader in data_readers for test in importers.get(reader, ()) if is_test(test)}
    return sorted(path for path in reached if is_test(path))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default=".")
    parser.add_argument("--tests", nargs="+", default=["tests"])
    parser.add_argument("--run-all", default="")
    parser.add_argument("--importer-depth", type=int, default=2)
    args = parser.parse_args()
    changed = [line for line in sys.stdin.read().replace("\0", "\n").splitlines() if line]
    selected = select(Path(args.root).resolve(), changed, args.tests, args.run_all, args.importer_depth)
    sys.stdout.write("ALL\n" if selected is None else "".join(f"{path}\n" for path in selected))


if __name__ == "__main__":
    main()
