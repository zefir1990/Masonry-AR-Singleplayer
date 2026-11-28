import subprocess
import shutil
import os

def deleteDirectory(dir):
    try:
        shutil.rmtree(dir)
    except Exception as e:
        print(e)

def copyFiles(from_dir, to_dir):
    shutil.copytree(from_dir, to_dir, dirs_exist_ok=True)

def runCommand(command):
    try:
        subprocess.run(command.split(), check=True, shell=True)
    except subprocess.CalledProcessError as e:
        print(f"An error occurred! Exit code: {e.returncode}")
        exit(e.returncode)

deleteDirectory("D:/WAMP/www/masonry-ar/client/build")
copyFiles("D:/Sources/Masonry-AR/client/build", "D:/WAMP/www/masonry-ar/client/build")
copyFiles("D:/Sources/Masonry-AR/server/src", "D:/WAMP/www/masonry-ar/server")
copyFiles("D:/Sources/MasonryARConfigOverride", "D:/WAMP/www/masonry-ar/server")

