/**
 * @jrmc/adonis-mcp
 *
 * @license MIT
 * @copyright Jeremy Chaufourier <jeremy@chaufourier.fr>
 */

import type { CommandOptions } from '@adonisjs/core/types/ace'

import { args, BaseCommand, flags } from '@adonisjs/core/ace'
import string from '@adonisjs/core/helpers/string'
import { stubsRoot } from '../../stubs/main.js'

export default class MakeResource extends BaseCommand {
  static commandName = 'make:mcp-resource'
  static description = 'Create a new MCP resource'

  static options: CommandOptions = {
    startApp: true,
  }

  @args.string({ description: 'Name of the resource' })
  declare name: string

  @flags.string({ description: 'Named MCP server to generate for' })
  declare server?: string

  @flags.string({ description: 'Configured MCP root directory for the selected server' })
  declare directory?: string

  async run() {
    const manager = await this.app.container.make('jrmc.mcp.servers')
    const directory = manager.generatorDirectory(this.server, this.directory)

    const codemods = await this.createCodemods()
    const stubPath = `make/mcp/resources/main.ts.stub`

    await codemods.makeUsingStub(stubsRoot, stubPath, {
      directory: directory ?? this.app.rcFile.directories['mcp'] ?? 'app/mcp/',
      name: string.pascalCase(this.name),
    })

    this.logger.success(`Resource created successfully for: ${this.name}`)
  }
}
