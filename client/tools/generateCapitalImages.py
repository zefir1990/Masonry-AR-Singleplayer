#!/usr/bin/env python3

import json
import os
import re
import subprocess
import sys
import time
import urllib.request

script_directory = os.path.dirname(os.path.abspath(__file__))
client_directory = os.path.dirname(script_directory)
assets_directory = os.path.join(client_directory, "assets")
capitals_source_path = os.path.join(client_directory, "src", "countryCapitals.ts")
comfy_ui_api_url = "http://127.0.0.1:8188"
checkpoint_name = "sd_turbo.safetensors"
image_width = 512
image_height = 512
sampling_steps = 4
cfg_scale = 2.0
sampler_name = "euler"
scheduler_name = "normal"
positive_style_suffix = ", photorealistic wide panoramic cityscape view, famous landmarks, natural daylight, clear sky, architectural photography, highly detailed, sharp focus"
negative_prompt = "text, watermark, signature, logo, people, cars, street level closeup, blurry, low quality, cartoon, drawing, painting, oversaturated"


def english_capital_names():
    capitals_source = open(capitals_source_path).read()
    return re.findall(r'new CountryCapital\("([^"]+)"', capitals_source)


def asset_name_for_capital(capital_name):
    slug = re.sub(r"[^a-z0-9]+", ".", capital_name.lower()).strip(".")
    return f"com.demensdeum.capital.{slug}"


def texture_path_for_capital(capital_name):
    return os.path.join(assets_directory, asset_name_for_capital(capital_name) + ".texture.jpg")


def api_get(path):
    with urllib.request.urlopen(comfy_ui_api_url + path, timeout=30) as response:
        return json.loads(response.read())


def api_post(path, payload):
    request = urllib.request.Request(
        comfy_ui_api_url + path,
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.loads(response.read())


def build_prompt(capital_name, seed):
    positive_prompt = f"{capital_name}{positive_style_suffix}"
    return {
        "4": {
            "class_type": "CheckpointLoaderSimple",
            "inputs": {"ckpt_name": checkpoint_name}
        },
        "6": {
            "class_type": "CLIPTextEncode",
            "inputs": {"text": positive_prompt, "clip": ["4", 1]}
        },
        "7": {
            "class_type": "CLIPTextEncode",
            "inputs": {"text": negative_prompt, "clip": ["4", 1]}
        },
        "5": {
            "class_type": "EmptyLatentImage",
            "inputs": {"width": image_width, "height": image_height, "batch_size": 1}
        },
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed,
                "steps": sampling_steps,
                "cfg": cfg_scale,
                "sampler_name": sampler_name,
                "scheduler": scheduler_name,
                "denoise": 1.0,
                "model": ["4", 0],
                "positive": ["6", 0],
                "negative": ["7", 0],
                "latent_image": ["5", 0]
            }
        },
        "8": {
            "class_type": "VAEDecode",
            "inputs": {"samples": ["3", 0], "vae": ["4", 2]}
        },
        "9": {
            "class_type": "SaveImage",
            "inputs": {"images": ["8", 0], "filename_prefix": "capital-image"}
        }
    }


def submit_and_wait(prompt, poll_interval_seconds):
    response = api_post("/prompt", {"prompt": prompt, "client_id": "capital-image-generator"})
    if "error" in response or response.get("node_errors"):
        raise RuntimeError(f"prompt rejected: {json.dumps(response)[:500]}")
    prompt_id = response["prompt_id"]
    while True:
        history = api_get(f"/history/{prompt_id}")
        if prompt_id in history:
            prompt_history = history[prompt_id]
            status = prompt_history.get("status", {})
            if prompt_history.get("outputs"):
                return prompt_history
            if status.get("status_str") == "error":
                error_messages = []
                for message in status.get("messages", []):
                    if message[0] == "execution_error":
                        error_messages.append(json.dumps(message[1])[:500])
                raise RuntimeError(f"prompt failed: {' '.join(error_messages)}")
            if status.get("status_str") == "success" or status.get("completed"):
                raise RuntimeError("prompt finished without image output")
        time.sleep(poll_interval_seconds)


def download_image(image_info):
    query = f"/view?filename={image_info['filename']}&subfolder={image_info['subfolder']}&type={image_info['type']}"
    with urllib.request.urlopen(comfy_ui_api_url + query, timeout=60) as response:
        return response.read()


def convert_png_bytes_to_jpeg_file(png_bytes, output_path):
    temporary_png_path = output_path + ".tmp.png"
    with open(temporary_png_path, "wb") as png_file:
        png_file.write(png_bytes)
    subprocess.run(
        ["sips", "-s", "format", "jpeg", "-s", "formatOptions", "75", temporary_png_path, "--out", output_path],
        check=True,
        stdout=subprocess.DEVNULL
    )
    os.remove(temporary_png_path)


def generate_capital_image(capital_name):
    texture_path = texture_path_for_capital(capital_name)
    if os.path.exists(texture_path):
        print(f"exists, skipping: {capital_name}")
        return
    print(f"generating: {capital_name}", flush=True)
    seed = int(time.time() * 1000) % (2**32)
    prompt_history = submit_and_wait(build_prompt(capital_name, seed), poll_interval_seconds=1)
    save_outputs = prompt_history["outputs"].get("9", {})
    images = save_outputs.get("images", [])
    if not images:
        error_messages = []
        for node_status in prompt_history.get("status", {}).get("messages", []):
            if node_status[0] == "execution_error":
                error_messages.append(json.dumps(node_status[1]))
        raise RuntimeError(f"no image output for {capital_name}: {' '.join(error_messages)}")
    png_bytes = download_image(images[0])
    convert_png_bytes_to_jpeg_file(png_bytes, texture_path)
    print(f"saved: {texture_path}")


def main():
    requested_capitals = sys.argv[1:]
    all_capitals = english_capital_names()
    if not requested_capitals:
        capitals_to_generate = all_capitals
    else:
        capitals_to_generate = []
        for requested_capital in requested_capitals:
            if requested_capital not in all_capitals:
                raise SystemExit(f"unknown capital: {requested_capital}")
            capitals_to_generate.append(requested_capital)
    print(f"{len(capitals_to_generate)} capitals to generate", flush=True)
    for capital_name in capitals_to_generate:
        generate_capital_image(capital_name)


if __name__ == "__main__":
    main()
