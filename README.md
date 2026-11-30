# InkPilot Kit (墨图 Agent 接入套件)

Public agent integration kit for **InkPilot (墨图)** — the Agent-Native infinite canvas workbench.

This repository distributes:
- **`skills/inkpilot/SKILL.md`** — Agent Skill for Claude Code, Codex, Cursor, Antigravity, and CodeBuddy.
- **`bin/inkpilot`** — Zero-dependency Node.js 20+ thin CLI talking to your local InkPilot server (`http://127.0.0.1:4310`).
- **`install.sh`** — One-line installer for macOS & Linux.

## Quick Install

```bash
curl -fsSL https://raw.githubusercontent.com/leodknuth/inkpilot-kit/main/install.sh | bash
```

This installs:
- `~/.agents/skills/inkpilot/SKILL.md`
- `~/.local/bin/inkpilot`

## MCP Setup (Recommended, Zero Subprocess)

InkPilot exposes a built-in **Streamable HTTP MCP** endpoint directly on its local server:

```json
{
  "mcpServers": {
    "inkpilot": {
      "url": "http://127.0.0.1:4310/mcp"
    }
  }
}
```

## CLI Quick Reference

```bash
inkpilot health
inkpilot list
inkpilot call get_canvas_context '{"pageId":"page:page"}'
inkpilot call upload_doc_image --file image-arguments.json
inkpilot brief selection
inkpilot files
inkpilot tree my-project
inkpilot graph my-project
inkpilot graph --file 'my-project/my-project.tldr'
inkpilot read-artifact my-project/artifacts/spec.md
inkpilot open "inkpilot://canvas/my-project/my-project.tldr#page:page"
inkpilot docs
```

The CLI discovers tools from the running server. `inkpilot call` accepts an inline JSON object, `-` for stdin, or `--file PATH` for a local JSON file. It uses the same parameters and results as MCP.

With InkPilot 0.2.8, `inkpilot graph` reads the active project by default and returns its canvases, pages, references, and `okfBundle` summary. New projects include an OKF 0.3 bundle and an `llms.md` guide. Legacy InkPilot metadata is available through `legacyIndex`.

## Live API Docs (Single Source of Truth)

When InkPilot is running locally:
- Interactive Docs: `http://127.0.0.1:4310/docs`
- OpenAPI 3.1 JSON: `http://127.0.0.1:4310/openapi.json`
- Streamable HTTP MCP: `http://127.0.0.1:4310/mcp`

## License

MIT
