# Select affected tests

Composite action that tells a repository's PR CI which test files a pull request can affect, so a prompt or docs change does not run the whole suite. Callers pin it like the reviewer: `Axcalon/ai-gents.github.io/.github/actions/select-tests@<sha>`, after a `pull_request` checkout with `fetch-depth: 2`.

- **Inputs:** `tests`, the test directories whose `test_*.py` files may be selected (default `tests`); `run-all`, an extra regular expression for paths that must run everything, such as the caller's own CI workflow.
- **Outputs:** `mode` is `all`, `some` or `none`. `files` is a file listing the selected tests, one per line.
- **Selection:** done by [select_tests.py](select_tests.py) on the merge commit's diff, old and new names included.
  - A changed test file selects itself.
  - A changed or deleted Python module selects the tests that import it, directly or through other repository modules up to `importer-depth` imports away (default 2: its importers and their importers; 0 follows all of them). Tests further away reach almost every module of a large repository and rarely exercise the changed one.
    It also selects every test that walks the sources (`rglob("*.py")`, a route or boundary check), which reads the module without importing it.
  - A data file (prompt, template, doc) selects the tests that name it, and the tests that import a module naming it. A module names a file by its path, its file name, or a glob such as `*_chack.yaml`; extension-only globs like `*.md` count only in a test file, which then checks every such file; a bare `*` names nothing. Package data that nothing names selects the tests of the modules in its package.
- **When it runs everything:** dependency files (`requirements*.txt`, `pyproject.toml`, `setup.py`/`setup.cfg`, lock files), `pytest.ini`, `tox.ini`, any `conftest.py`, a `run-all` match, a non-`pull_request` event, or a selection error.
- **When it runs nothing:** a change no test reads, such as a doc nothing references.

The workflow still runs and reports success, so the Final quality PR reviewer, triggered by `workflow_run`, still starts. A workflow-level `paths:` filter would never start the run and leave the PR unreviewed. Tests: [tests/test_select_tests.py](tests/test_select_tests.py).
