"""Build the Grade submission ZIP without placing OpenAI OAuth settings in Claude's folder."""

import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
PLUGIN = ROOT / "plugins/grade"
MANIFEST = ".codex-plugin/plugin.json"
OPENAI = "openai-mcp.json"


def package():
    manifest = json.loads((PLUGIN / MANIFEST).read_bytes())
    shared = json.loads((PLUGIN / ".mcp.json").read_bytes())["mcpServers"]["grade"]
    config = (ROOT / "packaging" / OPENAI).read_bytes()
    server = json.loads(config)["mcpServers"]["grade"]
    if shared != {key: server[key] for key in ("type", "url")}:
        raise ValueError("Grade's shared and OpenAI MCP endpoints must match")
    if manifest["mcpServers"] != "./.mcp.json" or (PLUGIN / OPENAI).exists():
        raise ValueError("Keep OpenAI OAuth settings outside the shared plugin")

    manifest["mcpServers"] = "./" + OPENAI
    files = {
        MANIFEST: (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode(),
        OPENAI: config,
        "LICENSE": (PLUGIN / "LICENSE").read_bytes(),
    }
    for key in ("composerIcon", "composerIconDark", "logo"):
        icon = Path(manifest["interface"][key])
        if icon.parent != Path("assets"):
            raise ValueError(f"Expected an icon in assets for {key}")
        files[icon.as_posix()] = (PLUGIN / icon).read_bytes()
    for skill in sorted((PLUGIN / "skills").glob("*/SKILL.md")):
        files[skill.relative_to(PLUGIN).as_posix()] = skill.read_bytes()
    if "skills/grade/SKILL.md" not in files:
        raise ValueError("Missing Grade skill")
    return files


if __name__ == "__main__":
    files = package()
    output = ROOT / "dist/chatgpt-plugin.zip"
    output.parent.mkdir(exist_ok=True)
    with ZipFile(output, "w") as archive:
        for name, contents in files.items():
            archive.writestr(ZipInfo(name), contents, compress_type=ZIP_DEFLATED)
    print(output)
