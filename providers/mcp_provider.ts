/**
 * @jrmc/adonis-mcp
 *
 * @license MIT
 * @copyright Jeremy Chaufourier <jeremy@chaufourier.fr>
 */

import type { ApplicationService } from '@adonisjs/core/types'
import type { RouteGroup } from '@adonisjs/core/http'
import type { McpConfig } from '../src/types/config.js'
import type { JsonRpcRequest, JsonRpcResponse } from '../src/types/jsonrpc.js'

import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { stat } from 'node:fs/promises'
import { fsReadAll } from '@adonisjs/core/helpers'
import string from '@adonisjs/core/helpers/string'
import { UriTemplate } from '../src/utils/uri_template.js'
import McpServer from '../src/server.js'

export class McpManager {
  readonly catalogs = new Map<McpServer, (string | undefined)[]>()
  #servers = new Map<string, McpServer>()
  #default: McpServer

  constructor(config: McpConfig, create: (options: McpConfig) => McpServer) {
    for (const [name, options] of Object.entries(config.servers ?? {})) {
      if (
        !name ||
        !Array.isArray(options.directories) ||
        options.directories.some((path) => !path.trim())
      ) {
        throw new Error(`Invalid MCP server configuration for "${name}"`)
      }
      const server = create(options)
      this.#servers.set(name, server)
      this.catalogs.set(server, options.directories)
    }
    if (config.default !== undefined) {
      this.#default = this.use(config.default)
    } else {
      this.#default = create(config)
      this.catalogs.set(this.#default, [undefined])
    }
  }

  use(name?: string): McpServer {
    if (name === undefined) return this.#default
    const server = this.#servers.get(name)
    if (!server) throw new Error(`Unknown MCP server "${name}"`)
    return server
  }
}

export default class McpProvider {
  constructor(protected app: ApplicationService) {}

  register() {
    this.app.container.singleton('jrmc.mcp.servers', async () => {
      const config = this.app.config.get<McpConfig>('mcp', {})
      const logger = await this.app.container.make('logger')
      const emitter = await this.app.container.make('emitter')
      return new McpManager(config, (options) => new McpServer(options, { logger, emitter }))
    })
    this.app.container.singleton('jrmc.mcp', async () => {
      const manager = await this.app.container.make('jrmc.mcp.servers')
      return manager.use()
    })
  }

  async start() {
    const router = await this.app.container.make('router')
    const manager = await this.app.container.make('jrmc.mcp.servers')
    router.mcp = (pattern = '/mcp', options = {}) => {
      const server = manager.use(options.server)
      return router.group(() => {
        router.post(pattern, async (ctx) => {
          const { default: McpController } =
            await import('../src/server/controllers/mcp_controller.js')
          await new McpController().post(ctx, server)
        })
      })
    }

    for (const [server, directories] of manager.catalogs) {
      for (const directory of directories) {
        for (const type of ['tool', 'resource', 'prompt'] as const) {
          await this.registerMethods(type, server, directory)
        }
      }
    }
  }

  async registerMethods(
    type: 'tool' | 'resource' | 'prompt',
    server: McpServer,
    directory?: string
  ) {
    const mcpPath = this.app.makePath(
      directory ?? this.app.rcFile.directories['mcp'] ?? 'app/mcp/',
      string.plural(type)
    )
    try {
      await stat(mcpPath)
    } catch {
      return
    }

    const files = await fsReadAll(mcpPath, {
      filter: (filePath) =>
        !filePath.endsWith('.map') &&
        (filePath.includes(`_${type}.ts`) || filePath.includes(`_${type}.js`)),
    })

    await Promise.all(
      files.map(async (file) => {
        const path = pathToFileURL(join(mcpPath, file)).href
        const { default: Method } = await import(path)
        const instance = await this.app.container.make(Method)
        const entry = { path, json: instance.toJson() }

        if (directory !== undefined) {
          const key = type === 'resource' ? instance.uri : instance.name
          const entries =
            type === 'resource'
              ? UriTemplate.isTemplate(key)
                ? server.resourceTemplates
                : server.resources
              : type === 'tool'
                ? server.tools
                : server.prompts
          if (Object.hasOwn(entries, key)) {
            throw new Error(`Duplicate MCP ${type} "${key}" in ${entries[key].path} and ${path}`)
          }
        }

        switch (type) {
          case 'tool':
            server.addTool({
              [instance.name]: entry,
            })
            break
          case 'resource':
            if (UriTemplate.isTemplate(instance.uri)) {
              server.addResourceTemplate({
                [instance.uri]: entry,
              })
            } else {
              server.addResource({
                [instance.uri]: entry,
              })
            }
            break
          case 'prompt':
            server.addPrompt({
              [instance.name]: entry,
            })
            break
        }
      })
    )
  }
}

declare module '@adonisjs/core/http' {
  interface Router {
    mcp: (pattern?: string, options?: { server?: string }) => RouteGroup
  }
}

declare module '@adonisjs/core/types' {
  interface ContainerBindings {
    'jrmc.mcp.servers': McpManager
    'jrmc.mcp': McpServer
  }

  interface EventsList {
    'mcp:request': JsonRpcRequest
    'mcp:response': JsonRpcResponse
  }
}
