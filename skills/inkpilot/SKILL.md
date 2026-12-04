---
name: inkpilot
description: Operate InkPilot (墨图) canvases (.tldr / .tldraw) through the InkPilot MCP tools or CLI. Use for reading a canvas or selection, reviewing spatial comments, arranging shapes, or proposing reversible structural edits.
---

# InkPilot（墨图）画布操作

## 路由

- 处理 `.tldr` / `.tldraw` 时用墨图，不要另起画布应用，也不要直接改 JSON 文件。只有用户明确要求看原始字节时才例外。
- 工具清单、字段枚举和返回值以服务自述为准：MCP `tools/list`、`inkpilot --help`、`/openapi.json`。本文只写判断与顺序。

## 读画布

1. 从 `<inkpilot_context>` 入手，它给出页面、节点正文、选区锚点、关系边与批注。
2. 多个窗口时先 `list_canvas_windows`，再把 `windowId` 传给读取类工具。不传会读到当前活动窗口，可能不是用户所指的那一个。
3. 需要某个节点的全文时按 `inkpilot://` URI 解析；需要制品全文时才读制品。不要反复整页重取。

## 改画布

1. 结构化改动走提议，让用户在 Diff 里逐项接受或拒绝。不要绕过提议直接落盘。
2. 多节点架构、流程或分层图用 `layout_topology`：只声明分区、节点和连线，坐标由求解器算，天然不重叠。
3. 手写坐标的复杂排版先 `dryRun: true` 看 `layoutWarnings`，再正式提交。
4. 已提交的提议若要改，先撤回旧提议再发新的；同一画布同时只应有一个待审提议。
5. 提交后人工审核是异步的，不要在同一轮反复查询结果。

## 字段速记

- 图形与便签的正文是 `text`；`title` 只用于 Markdown 文档和 Tana 节点。
- 连线用 `from` / `to` 引用节点 ID；`routing` 默认正交折线。
- 颜色取 13 个 tldraw v5 标准值。写错字段会被直接拒绝，不会静默丢弃。

## 需要授权的操作

带 `authorized` 的工具只写本机配置或触发系统界面。只有用户明确要求了那次具体操作，才传 `authorized: true`。不要把一次宽泛的任务当成授权。

## 图式选择

树用于层级，有序泳道用于流程，分层框用于系统结构，等宽网格用于分镜与对照。长文放进 Markdown 制品并在画布上引用，不要塞进卡片。

## 排障

技能、CLI 或 MCP 缺失时，从 https://github.com/leodknuth/inkpilot-kit 读取安装说明并引导修复。墨图自带 Node.js 运行时，不要求用户另装。
