# @better-agnostic/cli

## 0.0.3

### Patch Changes

- Replace workspace:\* with ^0.0.2 for internal deps so published packages resolve correctly for consumers
- Initial release: shared infrastructure for better-auth-style libraries.

  - errors: BaseError, ValidationError, PermissionDeniedError, RateLimitError
  - schema: SchemaLanguage DSL, mergeSchemas, buildSchema
  - adapter: createAdapterHelpers, adapterChain
  - handler: CoreRequest/Response, dispatch, Plugin, HTTP utilities
  - handler-\*: Hono, Express, Next.js, Fastify integrations
  - adapter-drizzle: translateToDrizzle (PostgreSQL + SQLite)
  - client: createBaseClient with plugin support
  - cli: findConfig, loadConfig, createCli, runGenerate, runMigrate

- Updated dependencies
- Updated dependencies
  - @better-agnostic/schema@0.0.3
  - @better-agnostic/adapter-drizzle@0.0.3

## 0.0.2

### Patch Changes

- Initial release: shared infrastructure for better-auth-style libraries.

  - errors: BaseError, ValidationError, PermissionDeniedError, RateLimitError
  - schema: SchemaLanguage DSL, mergeSchemas, buildSchema
  - adapter: createAdapterHelpers, adapterChain
  - handler: CoreRequest/Response, dispatch, Plugin, HTTP utilities
  - handler-\*: Hono, Express, Next.js, Fastify integrations
  - adapter-drizzle: translateToDrizzle (PostgreSQL + SQLite)
  - client: createBaseClient with plugin support
  - cli: findConfig, loadConfig, createCli, runGenerate, runMigrate

- Updated dependencies
  - @better-agnostic/schema@0.0.2
  - @better-agnostic/adapter-drizzle@0.0.2
