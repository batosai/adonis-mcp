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

export default class MakePrompt extends BaseCommand {
  static commandName = 'make:mcp-prompt'
  static description = 'Create a new MCP prompt'

  static options: CommandOptions = {
    startApp: true,
  }

  @args.string({ description: 'Name of the prompt' })
  declare name: string

  @flags.string({ description: 'Named MCP server to generate for' })
  declare server?: string

  @flags.string({ description: 'Configured MCP root directory for the selected server' })
  declare directory?: string

  async run() {
    const manager = await this.app.container.make('jrmc.mcp.servers')
    const directory = manager.generatorDirectory(this.server, this.directory)

    const codemods = await this.createCodemods()
    let stubPath = `make/mcp/prompts/main.ts.stub`

    if (this.app.usingVineJS) {
      stubPath = `make/mcp/prompts/with_vine.ts.stub`
    }

    await codemods.makeUsingStub(stubsRoot, stubPath, {
      directory: directory ?? this.app.rcFile.directories['mcp'] ?? 'app/mcp/',
      name: string.pascalCase(this.name),
    })

    this.logger.success(`Prompt created successfully for: ${this.name}`)
  }
}
