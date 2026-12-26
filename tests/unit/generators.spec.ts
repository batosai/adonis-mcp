import { test } from '@japa/runner'
import { AppFactory } from '@adonisjs/application/factories'
import { McpManager } from '../../providers/mcp_provider.js'
import Server from '../../src/server.js'
import MakeTool from '../../commands/make/tool.js'
import MakeResource from '../../commands/make/resource.js'
import MakePrompt from '../../commands/make/prompt.js'

const servers = {
  docs: { directories: ['app/mcp/docs'] },
  shopping: { directories: ['app/mcp/shared', 'app/mcp/shopping'] },
  purchasing: { directories: ['app/mcp/shared', 'app/mcp/orders', 'app/mcp/payment'] },
  empty: { directories: [] },
}

test('generators resolve configured roots and reject ambiguous or invalid targets', ({
  assert,
}) => {
  const manager = new McpManager({ servers, default: 'docs' }, (config) => new Server(config))
  assert.equal(manager.generatorDirectory(), 'app/mcp/docs')
  assert.equal(manager.generatorDirectory('shopping'), 'app/mcp/shopping')
  assert.equal(manager.generatorDirectory('shopping', 'app/mcp/shared'), 'app/mcp/shared')
  assert.throws(() => manager.generatorDirectory('missing'), /Unknown MCP server/)
  assert.throws(() => manager.generatorDirectory('empty'), /no configured directories/)
  assert.throws(() => manager.generatorDirectory('purchasing'), /Specify --directory/)
  assert.throws(
    () => manager.generatorDirectory('shopping', 'app/mcp/docs'),
    /Invalid MCP directory/
  )
  const legacy = new McpManager({ servers }, (config) => new Server(config))
  assert.isUndefined(legacy.generatorDirectory())
  assert.throws(() => legacy.generatorDirectory(undefined, 'app/mcp/shop'), /named MCP server/)
})

test('make commands render standard and VineJS stubs in the selected server', async ({
  assert,
}) => {
  const app = new AppFactory().create(new URL('../../', import.meta.url))
  app.rcContents({ directories: { mcp: 'custom/mcp' } })
  await app.init()
  const stubs = await app.stubs.create()
  const manager = new McpManager({ servers }, (config) => new Server(config))
  for (const Command of [MakeTool, MakeResource, MakePrompt]) {
    const type = Command.commandName.split('-').pop()
    for (const usingVineJS of [false, true]) {
      for (const server of ['shopping', undefined]) {
        const root = server ? 'app/mcp/shopping' : 'custom/mcp'
        const command = {
          name: 'example',
          server,
          app: { usingVineJS, rcFile: app.rcFile, container: { make: async () => manager } },
          logger: { success() {} },
          createCodemods: async () => ({
            async makeUsingStub(source: string, path: string, data: Record<string, unknown>) {
              const stub = await stubs.build(path, { source })
              const result = await stub.prepare(data)
              assert.equal(
                result.destination,
                app.makePath(root, type + 's', 'example_' + type + '.ts')
              )
            },
          }),
        }
        await Command.prototype.run.call(command as any)
      }
    }
  }
})
