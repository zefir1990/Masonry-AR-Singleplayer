#!/usr/bin/env python3

import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

PAGES_BRANCH_NAME = "gh-pages"
NO_JEKYLL_FILE_NAME = ".nojekyll"
WINDOWS_GIT_EXECUTABLE_PATH = Path(r"C:\git\cmd\git.exe")
RUNTIME_ENTRIES = (
    "index.html",
    "style.css",
    "site.webmanifest",
    "browserconfig.xml",
    "favicon.ico",
    "favicon-16x16.png",
    "favicon-32x32.png",
    "android-chrome-192x192.png",
    "android-chrome-512x512.png",
    "apple-touch-icon.png",
    "mstile-150x150.png",
    "safari-pinned-tab.svg",
    "assets",
    "build",
)


def resolve_git_executable() -> str:
    git_on_path = shutil.which("git")
    if git_on_path is not None:
        return git_on_path
    if WINDOWS_GIT_EXECUTABLE_PATH.exists():
        return str(WINDOWS_GIT_EXECUTABLE_PATH)
    raise RuntimeError("git executable not found")


def run_git(arguments: list[str], environment: dict[str, str], working_directory: Path) -> str:
    completed_process = subprocess.run(
        [resolve_git_executable(), *arguments],
        cwd=working_directory,
        env=environment,
        check=True,
        capture_output=True,
        text=True
    )
    return completed_process.stdout.strip()


def build_client(client_directory: Path) -> None:
    build_script = client_directory / "tools" / "build.py"
    subprocess.run([sys.executable, str(build_script)], cwd=client_directory, check=True)


def stage_runtime_entries(client_directory: Path, staging_directory: Path) -> None:
    for entry_name in RUNTIME_ENTRIES:
        source_path = client_directory / entry_name
        if not source_path.exists():
            raise RuntimeError(f"Missing runtime entry: {source_path}")
        destination_path = staging_directory / entry_name
        if source_path.is_dir():
            shutil.copytree(source_path, destination_path)
        else:
            shutil.copy2(source_path, destination_path)
    (staging_directory / NO_JEKYLL_FILE_NAME).write_text("")


def publish_pages_branch(repository_root: Path, staging_directory: Path) -> None:
    with tempfile.NamedTemporaryFile(delete=False) as index_file:
        index_path = Path(index_file.name)
    environment = {
        **os.environ,
        "GIT_DIR": str(repository_root / ".git"),
        "GIT_WORK_TREE": str(staging_directory),
        "GIT_INDEX_FILE": str(index_path)
    }
    try:
        run_git(["read-tree", "--empty"], environment, staging_directory)
        run_git(["add", "--force", "--all"], environment, staging_directory)
        tree_hash = run_git(["write-tree"], environment, staging_directory)
        commit_hash = run_git(["commit-tree", tree_hash, "-m", "Deploy client build"], environment, staging_directory)
        run_git(["push", "--force", "origin", f"{commit_hash}:refs/heads/{PAGES_BRANCH_NAME}"], environment, staging_directory)
    finally:
        index_path.unlink(missing_ok=True)


def main() -> None:
    script_path = Path(__file__).resolve()
    client_directory = script_path.parents[1]
    repository_root = script_path.parents[2]
    build_client(client_directory)
    with tempfile.TemporaryDirectory(prefix="masonry-ar-pages-") as staging_name:
        staging_directory = Path(staging_name)
        stage_runtime_entries(client_directory, staging_directory)
        publish_pages_branch(repository_root, staging_directory)
    print(f"Published client build to the {PAGES_BRANCH_NAME} branch")


if __name__ == "__main__":
    main()
