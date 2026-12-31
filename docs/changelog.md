# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 2.1.1

> Released at *2026-12-31*

### Fixed

- Answer HTTP notifications with `202 Accepted` and no body, as Streamable HTTP requires. Clients such as Codex dropped the server on the previous empty `200`.

## 2.1.0

> Released at *2026-12-26*

### Added

- Run several MCP servers in one application. Define them under `servers` in `config/mcp.ts`, each with its own options and directories, and choose the fallback with `default` ([#10](https://github.com/batosai/adonis-mcp/issues/10))
- Select a named server on an HTTP route with `router.mcp(path, { server })`, or over stdio with `mcp:start --server`
- Generate files for a named server with the `--server` and `--directory` flags of `make:mcp-tool`, `make:mcp-resource` and `make:mcp-prompt`

### Documentation

- Document multiple servers, responses, pagination and prompt message roles, and update the agent skill

## 2.0.2

> Released at *2026-12-02*

### Fixed

- Return prompt arguments in `prompts/list` as required by MCP. Clients that read the previous `inputSchema` field should use `arguments` instead. Thanks to [Emir Müminoğlu](https://github.com/emirmuminoglu) for the fix in [#6](https://github.com/batosai/adonis-mcp/pull/6).

### Documentation

- Document OAuth authentication with Sesame and link to the [example application](https://github.com/batosai/adonis-mcp-sesame) from the Demos page. Update the agent skill's authentication reference.

## 2.0.1

> Released at *2026-11-11*

### Added

- Add date-based agent skill versioning through `metadata.version` (`YYYY.MM.DD.1`)

### Fixed

- Return `InvalidRequest` for malformed JSON-RPC envelopes instead of throwing before request handling
- Ignore notifications without responding and preserve support for request ID `0`
- Preserve original tool exceptions while continuing to serialize VineJS validation errors as tool error content
- Accept empty strings for argument completion while rejecting missing or non-string values
- Resolve tools, resources, and prompts through the application container during auto-discovery so constructor dependencies are injected
- Keep `mcp:start` alive until stdin closes and wait for pending requests before terminating the application
- Continue processing buffered stdio messages after JSON `null` and return `ParseError` for invalid JSON
- Update documentation and skill testing examples to use registry entries with `{ path, json }`, container-based instantiation, and `addResourceTemplate()` for URI templates

## 2.0.0

> Released at *2026-08-30*

### Added

- Support the stateless MCP `2026-07-28` protocol alongside `2025-11-25` and `2025-06-18`
- Add `server/discover`, per-request client metadata, and modern response envelopes
- Validate `MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name`, and `Mcp-Param-*` HTTP headers
- Add configurable cache hints and deterministic ordering for cacheable results
- Expose protocol version, generation, client capabilities, client identity, and log level on `McpContext`

### Changed

- Modern HTTP requests no longer require or emit `MCP-Session-Id`
- `initialize` and `ping` are now limited to legacy protocol clients
- Modern protocol errors for unsupported versions and header mismatches return HTTP 400
- The generated middleware now accepts stateless and legacy clients side by side

### Upgrade

- Republish the MCP middleware or update the existing middleware with the generated dual-generation implementation
- Keep cache scopes `private` whenever tools, prompts, or resources vary by authenticated user or Bouncer permissions

## 1.0.5

> Released at *2026-07-28*

### Fix

- Prevent concurrent HTTP requests from cross-wiring their JSON-RPC responses. `Server#handle()` now accepts the transport to answer through as an optional second argument, and captures it when the request starts instead of reading the shared field set by `connect()` at send time [#5](https://github.com/batosai/adonis-mcp/pull/5) by lexuzieel — fixes [#4](https://github.com/batosai/adonis-mcp/issues/4)

### Changed

- Add a `prepare` script so installing the package directly from git builds it

## 1.0.4

> Released at *2026-07-05*

### Added

- Agent skills for `@jrmc/adonis-mcp`, to help coding agents scaffold tools, resources and prompts

### Changed

- Add `AGENTS.md`
- Update dependency versions

## 1.0.3

> Released at *2026-05-31*

### Fix

- Make `@adonisjs/bouncer` truly optional by lazy-loading the MCP bouncer integration and awaiting transport binding before handling requests

## 1.0.2

> Released at *2026-05-31*

### Fix

- Prevent app startup and production builds from failing when an MCP `tools`, `resources`, or `prompts` directory is missing [#3](https://github.com/batosai/adonis-mcp/issues/3)

## 1.0.1

> Released at *2026-04-14*

### fix

- Windows path bug in McpProvider.registerMethods [#2](https://github.com/batosai/adonis-mcp/pull/2) by evanmosby


## 1.0.0

> Released at *2026-04-01*

## 1.0.0-beta.12

> Released at *2026-03-31*

### Change

- fix configure
- change importer for Bouncer

## 1.0.0-beta.11

> Released at *2026-03-22*

### Added

- Add events
- Add error logger

## 1.0.0-beta.10

> Released at *2026-03-12*

### Added

- Update middleware
- Update documentations
- Automatique make with VineJS
- Automatique create directories on configuration
- Update dependency versions

## 1.0.0-beta.9

> Released at *2026-03-04*

### Added

- `McpBouncer` wrapper class — wraps AdonisJS Bouncer and converts `E_AUTHORIZATION_FAILURE` into `JsonRpcException` for proper JSON-RPC error responses
- Full type-safe Bouncer integration with generic support (`McpBouncer<User, Abilities, Policies>`)
- Wrapped `PolicyAuthorizer` — calls to `.authorize()`, `.allows()`, `.denies()`, `.execute()` on policies are also converted
- `@adonisjs/bouncer` as optional `peerDependency`
- Authentication & Authorization documentation page
- Module augmentation support — users can declare their concrete Bouncer types on `McpContext` via `declare module` in the MCP middleware

### Changed

- `McpContext` interface no longer declares `bouncer` directly — it is extended by the user's app via declaration merging for full type-safety

## 1.0.0-beta.6

> Released at *2026-02-06*

- `request.validateUsing()` for validating request data using MCP schemas

## 1.0.0-beta.5

> Released at *2026-01-23*

- Dependency injection

## 1.0.0-beta.1

> Released at *2025-12-22*

### Added

- Initial release of Adonis MCP
- MCP tools support with type-safe schemas
- MCP resources support with URI templates
- MCP prompts support with argument validation
- HTTP transport for web applications
- Stdio transport for command-line tools
- Fake transport for testing
- Advanced cursor-based pagination
- Response metadata support with `withMeta()`
- Tool annotations: `@isReadOnly()`, `@isDestructive()`, `@isIdempotent()`, `@isOpenWorld()`
- Resource annotations: `@priority()`, `@audience()`, `@lastModified()`
- Argument completion support for prompts and resources
- MCP Inspector for debugging and testing
- Session management support
- Authentication and Bouncer integration
- JSON Schema support for input validation
- Zod integration for schema definition
- Multiple response types: text, structured, image, audio, blob
- Resource links and embedded resources
- Comprehensive documentation
- Unit testing utilities and examples
