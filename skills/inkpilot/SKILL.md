---
name: inkpilot
description: Operate InkPilot (墨图) Agent-Native infinite canvas workbenches (.tldr / .tldraw files, shapes, adaptive Section containers, Markdown doc cards, external artifacts, Tana cards, spatial comments, Git history, inkpilot:// resource URIs, and reviewable Diff proposals). ALWAYS prefer InkPilot first for ANY .tldr or .tldraw file or tldraw canvas task (avoiding native tldraw / tldraw-offline taking over), whenever INKPILOT_API or INKPILOT_FILE is set, or when the user asks to read, inspect, rename, draw, edit, comment on, or manage a canvas. Only fall back to tldraw-offline if the user explicitly requests tldraw-offline / tldraw office.
---

# InkPilot (墨图) Canvas Operations

InkPilot runs a local Agent-Native workbench server (default `http://127.0.0.1:4310`, or `$INKPILOT_API` when injected into your shell/chat environment).

## Hard Rules (Save Tokens & Prevent Mis-Routing)

1. **Always prefer InkPilot for ALL `.tldr` / `.tldraw` files and tldraw canvas operations**: Do NOT invoke `tldraw-offline` / `tq.mjs` / `~/Library/Application Support/tldraw/server.json` or launch the native tldraw desktop client unless the user explicitly asks for `tldraw-offline` / `tldraw office`. InkPilot is the primary canvas workbench with its own MCP, CLI, and HTTP API.
2. **Do NOT manually parse or overwrite `.tldr` JSON files with `node -e` / `jq` / file-edit tools** unless explicitly asked to inspect raw disk bytes. Always use InkPilot's API/MCP so edits go through the live canvas store and reviewable Diff staging flow.
3. **Never fabricate shape IDs or coordinates** — always read live context first.
4. **Use progressive context disclosure (L0 → L1 → L2)**: Start with the `<inkpilot_context>` L0 directory already provided in the conversation. Call `resolve_canvas_uri` only when a specific node needs full text or detail (L1), and call `read_artifact` only when the requested work needs the full contents of a specific artifact (L2). Do not repeatedly fetch an entire page when the existing brief is sufficient.
5. **Keep proposal review asynchronous**: For complex multi-shape layouts, submit a `dryRun: true` proposal first and inspect `layoutWarnings` before submission. If a pushed `pending` proposal needs correction, withdraw it with `cancel_proposal` before sending its replacement. After formal submission, human review is asynchronous; do not poll `get_proposal_result` in the same turn.
6. **Respect explicit local authorization**: Tools with an `authorized` field must receive `true` only after the user explicitly asks for that configuration write or native system action. Never infer authorization from a broader task or retry an unauthorized action without a new user request.

## Pre-Injected Environment Context

When launched inside InkPilot Chat UI or embedded PTY terminal, these variables are already set:
- `INKPILOT_API`: Base URL of the running InkPilot server (fallback: `http://127.0.0.1:4310`)
- `INKPILOT_WORKSPACE`: Active workspace directory containing `.tldr` files
- `INKPILOT_FILE`: Currently open `.tldr` file path

## Tool Priority (Fastest & Most Token-Efficient First)

### 1. InkPilot MCP Tools (Preferred when registered)
Streamable HTTP endpoint: `http://127.0.0.1:4310/mcp` (works directly in Claude Code, Codex, Cursor, and Antigravity).
- **Canvas & URI**: `get_canvas_brief`, `get_canvas_context`, `resolve_canvas_uri`, `open_canvas_uri`, `export_canvas`
  - Use `list_canvas_windows` to discover live windows. Pass `windowId` to `get_canvas_context`, `get_canvas_brief`, or `export_canvas` to inspect or render the window's active page as PNG/SVG without changing the desktop view.
- **Reversible Edits**: `propose_canvas_actions`, `propose_canvas_page_delete`, `propose_canvas_page_duplicate`, `get_pending_diff`, `set_diff_decisions`, `apply_proposal`, `cancel_proposal`, `get_proposal_result`. Applying a proposal skips items explicitly marked `pending` or `rejected`. Items without a decision default to accepted.
- **Projects & Artifacts**: `list_canvas_files`, `create_canvas_file`, `import_canvas_files`, `upgrade_canvas_project`, `switch_canvas_file`, `get_project_tree`, `get_project_graph` (project resources, pages, references, standard `okfBundle`, and legacy InkPilot `okf.json` metadata), `create_artifact`, `read_artifact`, `write_artifact`, `upload_doc_image`, `locate_artifact_on_canvas`
  - `import_canvas_files` accepts `{ files: [{ name, content }] }`. `content` is the canvas JSON text. Batch import and `upgrade_canvas_project` use the same project creation flow as the workspace UI and activate the resulting canvas.
  - `upload_doc_image` returns a Markdown-ready image URL and the artifact path. `locate_artifact_on_canvas` returns a canvas URI for a saved image or Markdown reference. Pass it to `open_canvas_uri` to navigate explicitly.
- **Spatial comments**: `list_canvas_comments`, `add_canvas_comment`, `resolve_canvas_comment`, `edit_canvas_comment`, `delete_canvas_comment`, `delete_canvas_comment_thread`, `dispatch_canvas_comments`.
- **Git**: `get_git_history`, `get_git_snapshot`, `commit_canvas`, `get_git_canvas_diff`, `propose_git_canvas_restore`, `set_git_version_note`. Pass `filePath` to history, snapshot, and commit tools to target a canvas without switching the user's view. Snapshots return `{ hash, content }`. For version notes, provide `filePath`, the full `hash`, and a single-line `note`. An empty note clears the annotation.
- **Tana**: `tana_status`, `tana_search`, `tana_read_node`, `tana_open_node`, `tana_write_node`, `tana_propose_card_refresh`, `tana_propose_child_graph`, `tana_propose_inline_reference`, `tana_propose_card_binding`
- **Terminals**: `list_terminals`, `create_terminal`, `read_terminal_output`, `inject_terminal_input`, `close_terminal`, `list_terminal_history` (`cwd` and `filePath` must stay inside the active workspace)
- **Agents & Context**: `list_agent_chats`, `get_agent_chat`, `create_agent_chat`, `update_agent_chat`, `delete_agent_chat`, `send_agent_chat_message`, `read_agent_chat_events`, `steer_agent_chat`, `stop_agent_chat`, `respond_agent_chat_prompt`, `set_agent_chat_permission_mode`, `clear_agent_chat`, `rehydrate_agent_chat`, `withdraw_agent_chat_queue`, `continue_chat_in_terminal`, `list_agent_slash_commands`, `search_workspace_files`, `read_context_file`, `pick_context_files`. `send_agent_chat_message` executes asynchronously and accepts `contextFiles` to attach validated workspace files as `<attached_files>`; poll incremental stream output with `read_agent_chat_events` (`afterSeq`, `waitMs`). Call `pick_context_files` only when interactive macOS file selection by the human is intended.
- **Setup & Diagnostics**: `get_agent_plans`, `get_agent_runtime_options`, `init_workspace_git`, `install_git`, `install_inkpilot_integration`, `complete_onboarding`, `setup_agent_runtime`, `configure_tana`, `get_diagnostic_status`, `set_diagnostic_enabled`, `read_diagnostic_logs`, `clear_diagnostic_logs`, `open_diagnostic_log_file`, `open_diagnostic_log_directory`, `set_default_tldr_handler`. Every operation that writes local configuration or launches system UI requires `authorized: true`. Set it only after the user explicitly requests that exact local action. `configure_tana.token` must come directly from the user, and the tool never echoes it.
- **Workspace Native Actions**: `select_workspace_folder`, `import_canvas_files_natively`, `open_workspace_resource`. These require `authorized: true` and are appropriate only when a user who can see the InkPilot host explicitly requests an interactive picker or system-open action.

### 2. `inkpilot` CLI (When MCP is unavailable)
Run `inkpilot --help` or:
- `inkpilot health` — Check server status, active file, and tool count
- `inkpilot brief [selection|page]` — Fetch token-efficient Markdown brief
- `inkpilot context` — Fetch structured canvas context JSON
- `inkpilot files` — List workspace `.tldr` projects
- `inkpilot tree <projectDir>` — List project `artifacts/` tree
- `inkpilot read-artifact <relPath>` / `inkpilot write-artifact <relPath>` — Read or update external Markdown artifacts
- `inkpilot open <inkpilot://...>` — Jump InkPilot to a canvas/page/shape URI
- `inkpilot comments` — List spatial comment threads
- `inkpilot propose '<JSON actions>' --summary "变更说明"` — Submit reviewable Diff proposal
- `inkpilot docs` — Print live OpenAPI/docs URLs

### 3. Live HTTP API & Self-Describing Docs (Zero Drift)
Base URL: `API="${INKPILOT_API:-http://127.0.0.1:4310}"`
- **Live health & active file**: `curl -s "$API/health"`
- **Token-efficient semantic brief** (prefer `scope=selection` when user refers to selected items):
  `curl -s "$API/api/canvas/brief?scope=selection"` or `scope=page`
- **HTTP contract lookup** (only when MCP is unavailable or the HTTP contract is needed):
  `curl -s "$API/docs"` (Interactive UI) or `curl -s "$API/openapi.json?tag=Proposals"` (filtered OpenAPI 3.1 JSON). When InkPilot MCP is registered, do not fetch the full `/openapi.json`; use a domain tag such as `?tag=Proposals` only when needed.

## Diagram Planning & Layout

For complex requests, match the visual form to the intent:
- Concept or brainstorm: mind map with a central topic and radial or tree branches.
- Sequential process, control loop, or agent workflow: flowchart or control DAG in ordered columns or swimlanes, with clean orthogonal arrows and feedback edges.
- System layers or dependencies: layered architecture with frames or adaptive sections per layer, plus a Markdown document for the specification or matrix.
- Multi-dimensional comparison or summary: infographic or comparison cards in aligned, equal-width columns.
- Long text with a visual index: hybrid canvas with a lightweight overview and a materialized Markdown document for the full report.

Use `create_section` (adaptive container) or `create_frame` for logical groups, leave at least 80 px between columns and 24–28 px of padding inside containers, and size boxes generously for Chinese and English wrapping. Use Markdown documents for structured reports and tables; route lines around unrelated cards. Before finishing a multi-shape change, review intent and hierarchy, complete edges and bindings, overlaps and clipped text, then readability and balance.

## Current Capability Notes

- **Pages, Sections, and Editing Actions:** Use `create_page` to add a page, `proposals.pageId` to target one, `create_section` for adaptive containers (auto-expands on drop), `parentId` to place shapes inside a page, frame, or section, and `create_draw`, `group_shapes`, `ungroup_shapes`, `rotate_shapes`, `reorder_shapes`, `align_shapes`, `distribute_shapes` in `propose_canvas_actions`.
- **Resource URIs:** `inkpilot://canvas/<relPath>[#<pageId>[/<shapeId>]][?shapes=id1,id2&root=<workspaceRoot>]` — resolve via `resolve_canvas_uri`, navigate via `open_canvas_uri`.
- **Connectors:** `create_arrow` supports `routing: 'arc' | 'elbow'` and `startAnchor` / `endAnchor` values `center | top | right | bottom | left`.
- **Colors:** Use only these 13 tldraw v5 colors: `black`, `grey`, `light-violet`, `violet`, `blue`, `light-blue`, `yellow`, `orange`, `green`, `light-green`, `light-red`, `red`, `white`.
- **Markdown and External Artifacts:** `create_markdown_doc` materializes content under `<project>/artifacts/*.md` with live bidirectional sync (`artifact:updated`). Use `create_artifact`, `read_artifact`, and `write_artifact` (with optional `expectedMtimeMs` optimistic concurrency) to operate on artifacts directly. Markdown cards do not render LaTeX `$...$` math; use plain Unicode and inline code instead.
- **Zero-Overlap Verification:** Always inspect `layoutWarnings` and `capabilities` in the `POST /api/proposals` response. If warnings report overlap or content out of frame, fix the coordinates before finishing.

## Collaboration Workflow

1. **Align with user focus**: Read `get_canvas_brief` (`scope=selection` / `scope=page`) or `get_canvas_context` first.
2. **Propose reversible edits**: Submit structural canvas changes via `propose_canvas_actions` (or `POST /api/proposals`) so the user can review and accept/reject each shape in Diff mode.
3. **Be concise & honest**: If a requested UI-only action has no API endpoint in `/openapi.json`, report it clearly instead of probing unrelated apps.
