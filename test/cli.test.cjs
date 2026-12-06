const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { mkdtemp, rm, writeFile } = require('node:fs/promises')
const { createServer } = require('node:http')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { test } = require('node:test')

const bin = path.resolve(__dirname, '../bin/moveto')

function run(baseUrl, args, input) {
	const child = spawn(process.execPath, [bin, ...args], {
		env: { ...process.env, MOVETO_API: baseUrl }, timeout: 5000, stdio: ['pipe', 'pipe', 'pipe'],
	})
	let stdout = ''
	let stderr = ''
	child.stdout.setEncoding('utf8').on('data', (data) => { stdout += data })
	child.stderr.setEncoding('utf8').on('data', (data) => { stderr += data })
	child.stdin.end(input)
	return once(child, 'close').then(([code]) => ({ code, stdout, stderr }))
}

test('discovers live MCP tools and preserves native JSON arguments and results', async (t) => {
	const requests = []
	const server = createServer(async (req, res) => {
		res.setHeader('Content-Type', 'application/json')
		if (req.url === '/api/git/log') {
			res.end(JSON.stringify({ commits: [] }))
			return
		}
		if (req.url?.startsWith('/api/genui/health')) {
			res.end(JSON.stringify({ ok: true, count: 1, records: [{ id: 'dock:app-1', status: 'ok', error: null }] }))
			return
		}
		if (req.url === '/api/genui/apps/app-1/invoke') {
			const chunks = []
			for await (const chunk of req) chunks.push(chunk)
			const body = JSON.parse(Buffer.concat(chunks))
			res.end(JSON.stringify({ ok: true, invoked: body }))
			return
		}
		if (req.url?.startsWith('/api/genui/apps?appId=')) {
			res.end(JSON.stringify({ ok: true, level: 'L1', app: { id: 'app-1', appId: 'app-1' } }))
			return
		}
		if (req.url?.startsWith('/api/genui/apps')) {
			res.end(JSON.stringify({ ok: true, level: 'L0', apps: [{ id: 'app-1', appId: 'app-1' }] }))
			return
		}
		const chunks = []
		for await (const chunk of req) chunks.push(chunk)
		const { id, method, params } = JSON.parse(Buffer.concat(chunks))
		requests.push({ method, params })
		const envelope = { jsonrpc: '2.0', id }
		if (method === 'tools/list') {
			envelope.result = params.cursor
				? { tools: [{ name: 'get_canvas_brief' }] }
				: { tools: [{ name: 'new_live_tool', inputSchema: { properties: { value: {} } } }], nextCursor: 'next' }
		} else if (params.name === 'unknown') {
			envelope.result = { isError: true, content: [{ type: 'text', text: 'Tool unavailable' }] }
		} else {
			const text = params.name === 'get_canvas_brief'
				? '<moveto_context>Page</moveto_context>'
				: JSON.stringify({ echo: params.arguments, markdown: '# Data' })
			envelope.result = { content: [{ type: 'text', text }] }
		}
		res.end(JSON.stringify(envelope))
	})
	server.listen(0, '127.0.0.1')
	t.after(() => server.close())
	await once(server, 'listening')
	const baseUrl = 'http://127.0.0.1:' + server.address().port
	const listed = await run(baseUrl, ['list'])
	assert.deepEqual(listed, { code: 0, stdout: 'new_live_tool (value)\nget_canvas_brief\n', stderr: '' })
	assert.deepEqual(requests.slice(0, 2).map(({ params }) => params), [{}, { cursor: 'next' }])

	const dir = await mkdtemp(path.join(tmpdir(), 'moveto-kit-test-'))
	t.after(() => rm(dir, { recursive: true, force: true }))
	const jsonPath = path.join(dir, 'tool args.json')
	const data = { value: { enabled: true, labels: ['节点', 'file name'] } }
	await writeFile(jsonPath, JSON.stringify(data))
	for (const [argv, stdin] of [
		[[JSON.stringify(data)], undefined],
		[['-'], JSON.stringify(data)],
		[['@' + jsonPath], undefined],
		[['--file', jsonPath], undefined],
	]) {
		const called = await run(baseUrl, ['call', 'new_live_tool', ...argv], stdin)
		assert.equal(called.code, 0)
		assert.deepEqual(JSON.parse(called.stdout), { echo: data, markdown: '# Data' })
	}
	assert.equal((await run(baseUrl, ['call', 'get_canvas_brief'])).stdout, '<moveto_context>Page</moveto_context>\n')
	const error = await run(baseUrl, ['call', 'unknown'])
	assert.equal(error.code, 1)
	assert.match(error.stderr, /Tool unavailable/)
	assert.match((await run(baseUrl, ['call', 'new_live_tool', '[]'])).stderr, /JSON object/)
	assert.deepEqual(JSON.parse((await run(baseUrl, ['git-log'])).stdout), { commits: [] })
	assert.equal(JSON.parse((await run(baseUrl, ['genui-health', 'app-1'])).stdout).records[0].status, 'ok')
	assert.equal(JSON.parse((await run(baseUrl, ['app', 'list'])).stdout).level, 'L0')
	assert.equal(JSON.parse((await run(baseUrl, ['app', 'help', 'app-1'])).stdout).level, 'L1')
	assert.deepEqual(
		JSON.parse((await run(baseUrl, ['app', 'run', 'app-1', 'ping', '@' + jsonPath])).stdout).invoked,
		{ action: 'ping', args: data }
	)
})
