import subprocess
import os

def run_command(command, cwd=None):
    """Runs a shell command in the specified directory."""
    try:
        print(f"Running: '{command}' in '{cwd or os.getcwd()}'")
        subprocess.run(command, shell=True, check=True, cwd=cwd)
    except subprocess.CalledProcessError as e:
        print(f"Error running command: {e}")
        exit(1)

def main():
    base_dir = os.getcwd()

    # Client tools
    client_dir = os.path.join(base_dir, 'client')
    if os.path.exists(client_dir):
        run_command("npm i --save-dev @types/three", cwd=client_dir)
        run_command("npm i --save-dev @types/dat.gui", cwd=client_dir)
    else:
        print(f"Warning: Directory {client_dir} not found.")

    # Server tools
    server_dir = os.path.join(base_dir, 'server')
    if os.path.exists(server_dir):
        run_command("cargo --version", cwd=server_dir)
    else:
        print(f"Warning: Directory {server_dir} not found.")

if __name__ == "__main__":
    main()
