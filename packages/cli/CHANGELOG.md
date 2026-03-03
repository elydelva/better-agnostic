# @better-agnostic/cli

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
