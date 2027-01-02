from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import select_tests  # noqa: E402

RUN_ALL = r"(^|/)(requirements[^/]*\.txt|conftest\.py)$|^\.github/workflows/ci\.yml$"


def repo(tmp_path, files):
    for path, text in files.items():
        (tmp_path / path).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / path).write_text(text)
    return tmp_path


def chosen(root, *changed):
    return select_tests.select(root, list(changed), ["tests"], RUN_ALL)


LAYOUT = {
    "app/__init__.py": "",
    "app/core.py": "def f(): return 1\n",
    "app/service.py": "from app.core import f\n",
    "app/prompts.py": "from pathlib import Path\nPROMPT = Path(__file__).parent / 'agent_chack.yaml'\n",
    "app/agent_chack.yaml": "system_prompt: hi\n",
    "app/templates/__init__.py": "from pathlib import Path\ndef load(): return list(Path(__file__).parent.rglob('*.yaml'))\n",
    "app/templates/dos/slow.yaml": "id: slow\n",
    "app/loader.py": "import glob\nFILES = glob.glob('**/*.yaml')\n",
    "tests/test_core.py": "from app.core import f\n",
    "tests/test_service.py": "import app.service\n",
    "tests/test_prompt.py": "from app import prompts\n",
    "tests/test_templates.py": "from app.templates import load\n",
    "tests/test_loader.py": "import app.loader\n",
    "tests/test_docs.py": "README = open('README.md').read()\n",
    "tests/test_terraform.py": "from pathlib import Path\nFILES = Path('.').glob('*.tf')\n",
    "main.tf": "resource {}\n",
    "tests/test_cors.py": "HEADERS = {'Access-Control-Allow-Origin': '*', 'q': 'a?b'}\n",
    "tests/helpers.py": "from app.core import f\n",
    "README.md": "docs\n",
    "docs/guide.md": "guide\n",
}


def test_a_module_change_runs_its_tests_and_those_of_every_module_built_on_it(tmp_path):
    root = repo(tmp_path, LAYOUT)
    assert chosen(root, "app/core.py") == ["tests/test_core.py", "tests/test_service.py"]


def test_importers_are_followed_only_as_far_as_the_limit(tmp_path):
    root = repo(tmp_path, {**LAYOUT, "app/api.py": "import app.service\n", "app/main.py": "import app.api\n",
                           "tests/test_api.py": "import app.api\n", "tests/test_main.py": "import app.main\n"})

    def names(**limit):
        return [Path(path).stem for path in select_tests.select(root, ["app/core.py"], ["tests"], RUN_ALL, **limit)]

    assert names(importer_depth=1) == ["test_core"]
    assert names() == ["test_core", "test_service"]
    assert names(importer_depth=3) == ["test_api", "test_core", "test_service"]
    assert names(importer_depth=0) == ["test_api", "test_core", "test_main", "test_service"]


def test_a_prompt_change_runs_only_the_tests_of_the_code_that_loads_it(tmp_path):
    root = repo(tmp_path, LAYOUT)
    assert chosen(root, "app/agent_chack.yaml") == ["tests/test_prompt.py"]


def test_package_data_reaches_the_tests_of_its_package(tmp_path):
    root = repo(tmp_path, LAYOUT)
    assert chosen(root, "app/templates/dos/slow.yaml") == ["tests/test_templates.py"]


def test_docs_nothing_reads_run_no_test_and_a_read_doc_runs_its_reader(tmp_path):
    root = repo(tmp_path, LAYOUT)
    assert chosen(root, "docs/guide.md") == []
    assert chosen(root, "README.md") == ["tests/test_docs.py"]


def test_a_test_that_globs_an_extension_checks_every_such_file(tmp_path):
    root = repo(tmp_path, LAYOUT)
    assert chosen(root, "main.tf") == ["tests/test_terraform.py"]
    assert chosen(root, "app/agent_chack.yaml") == ["tests/test_prompt.py"]  # app/loader.py's "**/*.yaml" is generic


def test_a_test_walking_the_sources_checks_every_module_it_never_imports(tmp_path):
    root = repo(tmp_path, {**LAYOUT, "tests/test_routes.py": "from pathlib import Path\nROUTES = Path('app').glob('*.py')\n"})
    assert chosen(root, "app/core.py") == ["tests/test_core.py", "tests/test_routes.py", "tests/test_service.py"]
    assert chosen(root, "app/agent_chack.yaml") == ["tests/test_prompt.py"]
    # A module walking the sources is a generic loader, not a check of each module.
    assert chosen(repo(tmp_path / "loader", {**LAYOUT, "app/loader.py": "import glob\nFILES = glob.glob('**/*.py')\n"}),
                  "app/core.py") == ["tests/test_core.py", "tests/test_service.py"]


def test_deleting_a_module_runs_the_tests_that_imported_it(tmp_path):
    root = repo(tmp_path, {k: v for k, v in LAYOUT.items() if k != "app/core.py"})
    assert chosen(root, "app/core.py") == ["tests/test_core.py", "tests/test_service.py"]


def test_a_changed_test_runs_itself_and_dependencies_or_configuration_run_everything(tmp_path):
    root = repo(tmp_path, LAYOUT)
    assert chosen(root, "tests/test_core.py") == ["tests/test_core.py"]
    assert chosen(root, "requirements.txt") is None
    assert chosen(root, "tests/conftest.py") is None
    assert chosen(root, ".github/workflows/ci.yml") is None
    assert chosen(root, ".github/workflows/deploy.yml") == []


def run_action(tmp_path, change):
    import os
    import subprocess

    action = Path(__file__).resolve().parents[1] / "action.yml"
    lines = action.read_text().split("\n")
    start = lines.index("      run: |") + 1
    script = "\n".join(line[8:] for line in lines[start:])
    root = repo(tmp_path / "repo", LAYOUT)
    git = ["git", "-C", str(root), "-c", "user.email=t@t", "-c", "user.name=t"]
    subprocess.run([*git, "init", "-q"], check=True)
    subprocess.run([*git, "add", "-A"], check=True)
    subprocess.run([*git, "commit", "-qm", "base"], check=True)
    change(root)
    subprocess.run([*git, "add", "-A"], check=True)
    subprocess.run([*git, "commit", "-qm", "change"], check=True)
    temp, output = tmp_path / "runner", tmp_path / "output"
    temp.mkdir()
    env = {**os.environ, "RUNNER_TEMP": str(temp), "GITHUB_OUTPUT": str(output), "TESTS": "tests",
           "RUN_ALL": "", "IMPORTER_DEPTH": "2", "EVENT": "pull_request", "GITHUB_ACTION_PATH": str(action.parent)}
    subprocess.run(["bash", "-e", "-c", script], cwd=root, env=env, check=True, capture_output=True)
    return output.read_text().split("\n"), (temp / "selected-tests").read_text().split()


def test_an_unread_file_skips_every_test(tmp_path):
    mode, files = run_action(tmp_path, lambda root: (root / "NOTES.txt").write_text("x\n"))
    assert "mode=none" in mode and files == []


def test_a_bare_wildcard_string_in_a_test_does_not_select_it_for_every_file(tmp_path):
    root = repo(tmp_path, LAYOUT)
    assert chosen(root, ".github/workflows/review.yml") == []


def test_the_action_step_selects_for_every_file_of_a_multi_file_pull_request(tmp_path):
    def change(root):
        (root / "app/core.py").write_text("def f(): return 2\n")
        (root / "app/agent_chack.yaml").write_text("system_prompt: bye\n")
    mode, files = run_action(tmp_path, change)
    assert "mode=some" in mode
    assert files == ["tests/test_core.py", "tests/test_prompt.py", "tests/test_service.py"]


def test_imports_inside_nested_statements_reach_their_callers(tmp_path):
    root = repo(tmp_path, {
        "app/core.py": "def read(): return 1\n",
        "app/service.py": (
            "def run(value):\n"
            "    match value:\n"
            "        case True:\n"
            "            try:\n"
            "                return int(value)\n"
            "            except ValueError:\n"
            "                from app.core import read\n"
            "                return read()\n"
        ),
        "tests/test_service.py": "from app.service import run\n",
    })
    assert chosen(root, "app/core.py") == ["tests/test_service.py"]


def test_removing_a_module_selects_relative_importers_in_package_initializers(tmp_path):
    root = repo(tmp_path, {
        "app/__init__.py": "from .core import read\n",
        "tests/test_app.py": "from app import read\n",
    })
    assert chosen(root, "app/core.py") == ["tests/test_app.py"]
