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

    # 1. Build Client
    client_dir = os.path.join(base_dir, 'client')
    if os.path.exists(client_dir):
        print("--- Building Client ---")
        # The build.py script likely needs to be run from the client directory
        # because it uses relative paths like '.'
        build_script = os.path.join('tools', 'build.py')
        run_command(f"python3 {build_script}", cwd=client_dir)
    else:
        print(f"Error: Client directory {client_dir} not found.")
        exit(1)

    # 2. Build Server
    server_dir = os.path.join(base_dir, 'server')
    if os.path.exists(server_dir):
        print("\n--- Building Server ---")
        run_command("cargo build", cwd=server_dir)
    else:
        print(f"Error: Server directory {server_dir} not found.")
        exit(1)

    print("\n--- Starting Servers ---")

    # Start API Server
    print(f"Starting API Server at https://localhost:3000")
    server_binary = os.path.join(server_dir, "target", "debug", "masonry-ar-server")
    api_server = subprocess.Popen([server_binary], cwd=server_dir)

    # Start Client Server
    print(f"Starting Client Server at https://localhost:8080")
    client_server = subprocess.Popen(["node", "server.js"], cwd=client_dir)

    try:
        api_server.wait()
        client_server.wait()
    except KeyboardInterrupt:
        print("\nStopping servers...")
        api_server.terminate()
        client_server.terminate()

if __name__ == "__main__":
    main()
