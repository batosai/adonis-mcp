/**
 * @jrmc/adonis-mcp
 *
 * @license MIT
 * @copyright Jeremy Chaufourier <jeremy@chaufourier.fr>
 */

import type { HttpContext } from '@adonisjs/core/http'
import type { JsonRpcRequest } from '../../types/jsonrpc.js'
import type McpServer from '../../server.js'
import HttpTransport from '../transports/http_transport.js'

export default class McpController {
  async post(ctx: HttpContext, mcp: McpServer) {
    const body = ctx.request.body() as JsonRpcRequest

    // Passed directly, not via connect() -- `mcp` is a container
    // singleton shared across every concurrent request, so connect()'s
    // shared field isn't safe here (see Server#handle's own comment).
    await mcp.handle(body, new HttpTransport(ctx))
  }
}
