#!/usr/bin/env bash
set -euo pipefail

REPO_RAW="${MOVETO_KIT_RAW:-https://raw.githubusercontent.com/leodknuth/moveto-kit/main}"
SKILL_DIR="${HOME}/.agents/skills/moveto"
BIN_DIR="${HOME}/.local/bin"

mkdir -p "$SKILL_DIR" "$BIN_DIR"

echo "Installing MoveTo Agent Skill -> ${SKILL_DIR}/SKILL.md"
curl -fsSL "${REPO_RAW}/skills/moveto/SKILL.md" -o "${SKILL_DIR}/SKILL.md"

echo "Installing MoveTo thin CLI -> ${BIN_DIR}/moveto"
curl -fsSL "${REPO_RAW}/bin/moveto" -o "${BIN_DIR}/moveto"
chmod +x "${BIN_DIR}/moveto"

echo ""
echo "✓ MoveTo Kit installed!"
echo "  - Skill: ${SKILL_DIR}/SKILL.md"
echo "  - CLI:   ${BIN_DIR}/moveto"
echo ""
if [[ ":${PATH}:" != *":${BIN_DIR}:"* ]]; then
  echo "Tip: add ${BIN_DIR} to your PATH:"
  echo "  export PATH=\"\$HOME/.local/bin:\$PATH\""
  echo ""
fi
echo "Streamable HTTP MCP endpoint (no subprocess needed):"
echo "  http://127.0.0.1:4310/mcp"
