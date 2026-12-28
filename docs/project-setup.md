# Project setup and folder structure

## Current foundation

The application uses Next.js App Router, Payload CMS, PostgreSQL, TypeScript, Tailwind CSS and pnpm. The repository already contains the main application folders, local database configuration and test configuration.

## Folder map

```text
src/
  app/
    (frontend)/
      (auth)/                 Login and registration routes
      (app)/                  Dashboard, KTLs, overview, map and admin pages
    (payload)/                Payload admin and generated API routes
    api/                      Custom HTTP routes
  collections/                Payload collection definitions
  access/                     Collection access definitions
  components/
    ui/                       Shared UI primitives
    ktl/                      Shared KTL components
  data/
    queries/                  Read operations
    mutations/                Write operations
    integrations/             External service calls
    payload.ts                Server-side Payload client
  lib/
    auth/                     Existing authentication helpers
    ktl/                      KTL calculations and formatting
    validation/               Shared validation schemas
  payload.config.ts           Payload configuration
  payload-types.ts            Generated types
scripts/                      Local setup and seed commands
tests/
  e2e/                        Browser tests
  int/                        Integration tests
  helpers/                    Shared test fixtures
docs/                         Project and feature documentation
media/                        Local uploaded media
```

Route groups in parentheses do not appear in URLs. Keep components used by one route beside its `page.tsx`. Put components shared across routes in `src/components/`.

## Local setup

1. Install versions of Node.js and pnpm supported by `package.json`.
2. Copy `.env.example` to `.env` and fill in the local values described in the README.
3. Start PostgreSQL with `docker compose up -d --wait postgres`.
4. Install dependencies with `pnpm install --frozen-lockfile`.
5. Start the app with `pnpm dev` and open `http://localhost:3000`.
6. Follow the README's first administrator setup and optional KTL seed instructions as applicable.

## Implementation plan

| Stage | Work | Status |
| --- | --- | --- |
| 1 | Establish routing, collection, data and shared UI folders | Existing |
| 2 | Document folder responsibilities and local startup | Documented here and in README |
| 3 | Add a TypeScript check command to the package scripts | Added |
| 4 | Keep new feature UI beside its route until it is reused | Ongoing convention |
| 5 | Run the existing checks and browser tests when preparing a release | Run against a configured environment |

## Common changes

| Change | Location |
| --- | --- |
| Add a page | `src/app/(frontend)/` |
| Add a collection | `src/collections/` and `src/payload.config.ts` |
| Add a shared UI primitive | `src/components/ui/` |
| Add a KTL calculation | `src/lib/ktl/` |
| Read or change records | `src/data/queries/` or `src/data/mutations/` |
| Add a seed command | `scripts/` and package scripts |
| Update generated collection types | Run `pnpm generate:types` after schema changes |

## Development commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm typecheck` | Check TypeScript types |
| `pnpm lint` | Run ESLint |
| `pnpm test:int` | Run integration tests |
| `pnpm test:e2e` | Run browser tests |
| `pnpm build` | Build the production app |
| `pnpm start` | Serve the production build |
