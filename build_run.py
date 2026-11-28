#!/usr/bin/env python3

import subprocess
import os

def run_command(command, cwd=None, shell=True):
    """Runs a shell command in the specified directory."""
    try:
        print(f"Running: '{command}' in '{cwd or os.getcwd()}'")
        subprocess.run(command, shell=shell, check=True, cwd=cwd)
    except subprocess.CalledProcessError as e:
        print(f"Error running command: {e}")
        exit(1)

def main():
    base_dir = os.getcwd()

    client_dir = os.path.join(base_dir, 'client')
    if not os.path.exists(client_dir):
        print(f"Error: Client directory {client_dir} not found.")
        exit(1)

    print("--- Building Client ---")
    build_script = os.path.join('tools', 'build.py')
    run_command(f"python3 {build_script}", cwd=client_dir)

    print("\n--- Starting Client Server ---")
    print("Starting Client Server at https://localhost:8080")
    client_server = subprocess.Popen(["node", "server.js"], cwd=client_dir)

    try:
        client_server.wait()
    except KeyboardInterrupt:
        print("\nStopping server...")
        client_server.terminate()

if __name__ == "__main__":
    main()
