import base64
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent / "public"
LAYERS = ["layer-vista.webp", "layer-canopy.webp", "layer-vista-data.png"]
JOURNEY = ["card-londrina.webp", "card-morretes-street.webp", "card-palmas.webp", "card-porto-rico.webp", "stamp.webp", "postmark.webp", "wave-forest.webp"]
TYPES = {".webp": "image/webp", ".png": "image/png", ".mp3": "audio/mpeg"}


def encode(path):
    data = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{TYPES[path.suffix]};base64,{data}"


def main():
    images = [ROOT / "assets/images" / name for name in LAYERS]
    postcards = sorted((ROOT / "assets/images").glob("card-*")) + [ROOT / "assets/images/journey" / name for name in JOURNEY]
    sounds = sorted((ROOT / "assets/sounds").rglob("*.mp3"))
    bundle = {path.relative_to(ROOT).as_posix(): encode(path) for path in images + postcards + sounds}
    target = ROOT / "scripts/localAssets.js"
    target.write_text("Viajar.localAssets = " + json.dumps(bundle, indent=1) + ";\n", encoding="utf-8")
    print(f"{target.name}: {len(bundle)} arquivos, {target.stat().st_size // 1024} KB")
    masks = [f'  --{name}: url("{encode(ROOT / "assets/images/journey" / (name + ".webp"))}");' for name in ("mask-paper", "mask-forest")]
    sheet = ROOT / "styles/waveMasks.css"
    sheet.write_text(":root {\n" + "\n".join(masks) + "\n}\n", encoding="utf-8")
    print(f"{sheet.name}: {sheet.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
