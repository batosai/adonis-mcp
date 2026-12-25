import { test } from '@japa/runner'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Provider, { McpManager } from '../../providers/mcp_provider.js'
import Server from '../../src/server.js'

test('discovery resolves constructor dependencies through the container', async ({ assert }) => {
  const root = await mkdtemp(join(tmpdir(), 'mcp-discovery-'))
  try {
    await writeFile(join(root, 'package.json'), '{"type":"module"}')
    for (const type of ['tool', 'resource', 'prompt']) {
      await mkdir(join(root, type + 's'))
      await writeFile(
        join(root, type + 's', 'injected_' + type + '.js'),
        'export default class { constructor(service) { this.name = service.name; this.uri = "test://resource" } toJson() { return { name: this.name } } }'
      )
    }
    const server = new Server({})
    const app = {
      rcFile: { directories: { mcp: root } },
      makePath: (...parts: string[]) => join(...parts),
      container: {
        make: async (target: any) =>
          target === 'jrmc.mcp' ? server : new target({ name: 'injected' }),
      },
    } as any
    const provider = new Provider(app)
    await provider.registerMethods('tool', server)
    await provider.registerMethods('resource', server)
    await provider.registerMethods('prompt', server)
    assert.equal(server.tools.injected.json.name, 'injected')
    assert.equal(server.resources['test://resource'].json.name, 'injected')
    assert.equal(server.prompts.injected.json.name, 'injected')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('named servers share directories but isolate catalogs and HTTP routes', async ({ assert }) => {
  const root = await mkdtemp(join(tmpdir(), 'mcp-servers-'))
  try {
    await writeFile(join(root, 'package.json'), '{"type":"module"}')
    for (const name of ['catalog', 'purchase']) {
      await mkdir(join(root, name, 'tools'), { recursive: true })
      await writeFile(
        join(root, name, 'tools', name + '_tool.js'),
        `export default class { name = "${name}"; toJson() { return { name: this.name } } }`
      )
    }
    const manager = new McpManager(
      {
        default: 'shop',
        servers: {
          shop: { directories: ['catalog'] },
          checkout: { directories: ['catalog', 'purchase'] },
        },
      },
      (options) => new Server(options)
    )
    const routes = new Map()
    const router = {
      group(callback: () => void) {
        callback()
      },
      post(pattern: string, handler: Function) {
        routes.set(pattern, handler)
      },
    } as any
    const app = {
      makePath: (...parts: string[]) => join(root, ...parts),
      container: {
        make: async (target: any) => {
          if (target === 'router') return router
          if (target === 'jrmc.mcp.servers') return manager
          return new target()
        },
      },
    } as any
    const provider = new Provider(app)
    await provider.start()
    router.mcp()
    router.mcp('/checkout', { server: 'checkout' })
    assert.throws(() => router.mcp('/bad', { server: 'missing' }), /Unknown MCP server/)
    assert.strictEqual(manager.use(), manager.use('shop'))
    assert.deepEqual(Object.keys(manager.use().tools), ['catalog'])
    assert.deepEqual(Object.keys(manager.use('checkout').tools), ['catalog', 'purchase'])
    const calls: string[] = []
    for (const name of ['shop', 'checkout']) {
      manager.use(name).handle = async () => {
        calls.push(name)
      }
    }
    const ctx = { request: { body: () => ({}), header: () => undefined } }
    await routes.get('/checkout')(ctx)
    await routes.get('/mcp')(ctx)
    assert.deepEqual(calls, ['checkout', 'shop'])
    await assert.rejects(
      () => provider.registerMethods('tool', manager.use(), 'catalog'),
      /Duplicate MCP tool/
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('omitting default keeps the legacy server and invalid names fail', ({ assert }) => {
  const config = { name: 'legacy', servers: { docs: { directories: [] } } }
  const create = (options: typeof config | {}) => new Server(options)
  const manager = new McpManager(config, create)
  assert.equal(manager.use().name, 'legacy')
  assert.notStrictEqual(manager.use(), manager.use('docs'))
  assert.throws(
    () => new McpManager({ ...config, default: 'missing' }, create),
    /Unknown MCP server/
  )
})
