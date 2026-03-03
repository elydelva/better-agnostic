# better-* — Conventions écosystème

Document de référence pour l'alignement des packages better-* (better-flag, better-permission, better-audit, better-config, better-consent, better-env, better-notify, better-protect, better-storage, better-webhook).

## Principes

- **TypeScript-first** : typage end-to-end
- **Agnostic** : zero lock-in framework/DB
- **Plugin-based** : core minimal, tout le reste en plugins
- **Adapter pattern** : storage/transport swappable
- **Opt-in** : pas de provider par défaut

## Structure monorepo

```
packages/
  core/           # Engine, factory, routes
  types/          # Types partagés (sans deps core)
  errors/         # Erreurs domaine
  adapter-{name}/ # memory, drizzle, redis, file...
  handler-{name}/ # express, hono, fastify, next
  plugin-{name}/
  bridge-{lib}/   # Intégration avec autre better-*
  client/
  cli/
packages/examples/
apps/
  documentation/  # Optionnel, Fumadocs
```

## Nommage packages et dossiers

- **Dossiers** : kebab-case uniquement (`adapter-drizzle`, `plugin-rate-limit`, `bridge-permission`). Pas de majuscules pour coller deux mots.
- **Packages** :

| Type | Format | Exemple |
|------|--------|---------|
| Scope | `@better-{repo}/` | `@better-audit/core` |
| Core | `core`, `types`, `errors` | — |
| Adapters | `adapter-{storage}` | `adapter-drizzle`, `adapter-memory` |
| Handlers | `handler-{framework}` | `handler-hono`, `handler-express` |
| Plugins | `plugin-{feature}` | `plugin-audit`, `plugin-integrity`, `plugin-rate-limit` |
| Bridges | `bridge-{lib}` | `bridge-permission`, `bridge-env` |

## Outils partagés

- **Lint/Format** : Biome (pas ESLint/Prettier)
- **Runtime** : Bun
- **Tests** : `bun test`, `*.spec.ts` colocated
- **Versioning** : Changesets
- **Pre-commit** : Husky + lint-staged

## Dépendances @better-agnostic

| Package | Usage |
|---------|-------|
| `@better-agnostic/errors` | BaseError, ValidationError, RateLimitError |
| `@better-agnostic/schema` | SchemaLanguage, buildSchema |
| `@better-agnostic/adapter` | createAdapterHelpers, adapterChain |
| `@better-agnostic/adapter-drizzle` | translateToDrizzle |
| `@better-agnostic/handler` | dispatch, CoreRequest/Response |
| `@better-agnostic/handler-*` | create*Handler |
| `@better-agnostic/client` | createBaseClient |
| `@better-agnostic/cli` | findConfig, loadConfig, createCli |

## Cibles

### Frameworks
- Next.js, Hono, Express, Fastify

### Base de données
- Drizzle + PostgreSQL
- Drizzle + SQLite

### Storage / cache
- Redis, Upstash
- In-memory
- File

## Bridges inter-packages

| Source | Cible | Usage |
|--------|-------|-------|
| better-audit | better-permission, better-flag, better-config, better-notify, better-storage, better-protect, better-webhook | Plugin audit optionnel |
| better-env | better-config | Source env validée |
| better-config | better-flag | Feature flags comme config bool |
| better-consent | better-permission | consentGate pour addAction |

## Documentation

- README : Install, Usage, Packages table, Development
- CHANGELOG : par package, généré Changesets
- API : optionnel, Fumadocs dans apps/documentation
