# Installation

## Starter Kit

If you want to create a **dedicated MCP server** with the minimum required setup, you can use the [AdonisJS MCP Starter Kit](/starter). It provides a lightweight AdonisJS application pre-configured with MCP support — ideal when your application's sole purpose is to expose an MCP server.

```bash
npm init adonisjs@latest -- -K="batosai/adonisjs-mcp-starter-kit" my-mcp-server
```

::: tip
If your goal is to add MCP capabilities to a larger application (with a database, authentication, views, etc.), skip the starter kit and follow the instructions below to install the package into an existing AdonisJS project.
:::

## Adding to an Existing Project

To get started, install Adonis MCP into your project using the ace command:

```bash
node ace add @jrmc/adonis-mcp
```

The installer will ask **"Is Vinejs used for validation?"** (Yes / No). If you choose Yes, the VineJS provider is registered and you can use `request.validateUsing()` in your MCP handlers. See [Validation](/validation) for details.

This will create a configuration file `config/mcp.ts` and set up the necessary directories for your MCP implementation.

## Configuration

Server MCP configuration is located in the `config/mcp.ts` file. By default, the file looks like this:

```typescript
import { defineConfig } from '@jrmc/adonis-mcp'

export default defineConfig({
  name: 'adonis-mcp-server',
  version: '1.0.0',
})
```

### Configuration Options

- **name**: The name of your MCP server (used for identification)
- **version**: The version of your MCP server
- **completions**: Enable argument completions for prompts and resources (default: `false`)
- **instructions**: Guidance sent to clients during `server/discover` or legacy `initialize`. Use it to describe when to use this server.
- **defaultPaginationLength**: Number of entries per [list page](/protocol#pagination) (default: `15`).
- **maxPaginationLength**: Upper limit on the page size (default: `50`). With both defaults, each page contains up to 15 entries.
- **cache**: Configure [cache hints](/protocol#cache-hints) for discovery, tools, resources, resource templates and prompts.
- **servers** and **default**: Define [named servers](#multiple-mcp-servers) and select the fallback server. Each named server has its own options. Top-level server options apply to the legacy server only.

Set the HTTP endpoint with [`router.mcp('/custom-mcp-path')`](#registering-the-mcp-route). The provider currently ignores the `path` field accepted by the configuration type.

Example with completions enabled:

```typescript
import { defineConfig } from '@jrmc/adonis-mcp'

export default defineConfig({
  name: 'adonis-mcp-server',
  version: '1.0.0',
  instructions: 'Search the catalog by SKU before requesting product details.',
  defaultPaginationLength: 20,
  maxPaginationLength: 40,
  completions: true,
})
```

## Custom MCP Directory

By default, your MCP tools, resources, and prompts will be stored in `app/mcp`. If you want to use a different path, you can configure it in your `adonisrc.ts` file:

```typescript
directories: {
  mcp: 'app/custom/mcp', // Optional: custom path for MCP files (defaults to 'app/mcp')
}
```

## Multiple MCP servers

Define named servers in `config/mcp.ts`. Each directory is relative to the application root and can contain `tools/`, `resources/`, and `prompts/`. Share a directory by listing it on multiple servers.

```ts
import { defineConfig } from '@jrmc/adonis-mcp'

export default defineConfig({
  default: 'docs',
  servers: {
    docs: { name: 'Documentation', directories: ['app/mcp/docs'] },
    shopping: { name: 'Shopping', directories: ['app/mcp/catalog', 'app/mcp/shopping'] },
    purchasing: { name: 'Purchasing', directories: ['app/mcp/catalog', 'app/mcp/purchasing'] },
  },
})
```

Select the server on each HTTP route in `start/routes.ts`. Here, `/mcp` serves public documentation. The application supplies the `agentRole` middleware to restrict access to each private endpoint.

```ts
router.mcp()
router.mcp('/mcp/shopping', { server: 'shopping' })
  .use(middleware.auth())
  .use(middleware.agentRole({ role: 'shopping' }))
router.mcp('/mcp/purchasing', { server: 'purchasing' })
  .use(middleware.auth())
  .use(middleware.agentRole({ role: 'purchasing' }))
```

Apply your Shield CSRF exclusions to every MCP endpoint. Each server lists and executes only its own tools, resources and prompts. For example, a tool in `app/mcp/purchasing/tools/` is unavailable through the shopping endpoint, even by direct call. Duplicate tool names, prompt names or resource URIs within a named server fail at startup.

For stdio, run `node ace mcp:start --server=shopping`. HTTP middleware applies only to HTTP routes.

When you omit the server on a route or command, the package uses `default`. An unknown server name fails at startup. Without `default`, the package uses the top-level options and scans the directory set by `directories.mcp` in `adonisrc.ts`, falling back to `app/mcp` only when that setting is omitted. It scans the `tools/`, `resources/` and `prompts/` subdirectories recursively. Set `default` to a public server when exposing an unnamed public route.

### Generating files for a server

Use the server key from `config/mcp.ts`. With the configuration above, these commands write to `app/mcp/shopping/tools/`, `app/mcp/docs/resources/` and `app/mcp/purchasing/prompts/` respectively.

```bash
node ace make:mcp-tool search --server=shopping
node ace make:mcp-resource guide --server=docs
node ace make:mcp-prompt confirm --server=purchasing
```

A server with one directory uses that directory, even if it is shared. With multiple directories, the generator selects the only directory exclusive to that server. If the choice is ambiguous, specify a configured root with `--directory`. To deliberately share a tool with both shopping and purchasing, run:

```bash
node ace make:mcp-tool list_products --server=shopping --directory=app/mcp/catalog
```

Omit `--server` to use `default`. Without either, the generators use `directories.mcp` from `adonisrc.ts` or `app/mcp`. An unknown server, an empty directory list or a directory outside the selected server's configuration stops generation.

## Registering the MCP Route

To expose your MCP server via HTTP, register the MCP route in your `start/routes.ts` file:

```typescript
import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

// Register MCP route (defaults to /mcp)
router.mcp()
```

You can also specify a custom path and apply middleware:

```typescript
// With authentication middleware
router.mcp('/custom-mcp-path').use(middleware.auth())
```

### CSRF Protection

::: warning Important
If you have CSRF protection enabled in your application, you **must** exclude the MCP route from CSRF validation. MCP clients typically don't include CSRF tokens in their requests.

In your `config/shield.ts` file, add the MCP route to the CSRF exceptions:

```typescript
export const shieldConfig = defineConfig({
  csrf: {
    enabled: true,
    exceptRoutes: [
      '/mcp', // Or your custom MCP path
    ],
  },
})
```
:::
