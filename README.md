# KTL Excellence Hub

See the [project setup and folder structure guide](docs/project-setup.md) for the folder map, development commands and implementation plan.

## Local development

Set up `.env` once after cloning the repository.

```sh
cp .env.example .env
openssl rand -hex 32
```

Set `PAYLOAD_SECRET` in `.env` to the generated value. Generate a second secret for `BOOTSTRAP_SECRET` (at least 16 characters). The example `DATABASE_URL` connects to the local Postgres container from the host.

### Run Next.js on the host

Use a Node.js and pnpm version supported by `package.json`. Start Postgres with Docker Compose, then run the app.

```sh
docker compose up -d --wait postgres
pnpm install --frozen-lockfile
pnpm dev
```

### Run both services in Docker

```sh
docker compose up
```

Compose waits for Postgres to be healthy before starting the app and uses the `postgres` service hostname for the app's database connection. The `pgdata` volume persists the database across container restarts.

## Application architecture

The frontend uses Next.js App Router, shadcn/ui, and Tailwind CSS. Payload CMS owns collection schemas, access control, validation, hooks, and its generated REST/GraphQL APIs.

```text
src/
  app/
    (frontend)/           # Pages, layouts, and thin Server Actions
    (payload)/            # Payload admin and generated API routes
    api/auth/             # Custom OAuth HTTP entry points
  components/             # UI components; no database access
  data/
    payload.ts            # Server-only Payload Local API client
    queries/              # Read operations by feature
    mutations/            # Write operations and authenticated workflows
    integrations/         # External services (Microsoft token exchange)
  access/                 # Payload authorization policies
  collections/            # Payload schemas and lifecycle hooks
  lib/                    # Domain logic, helpers, and validation
  payload.config.ts
```

- Server Components call feature-specific functions in `data/queries` rather than fetch the app's own HTTP endpoints.
- Client components submit mutations through the existing Server Actions; these are thin entry points delegating to `data/mutations`.
- Each user-facing Local API operation passes the authenticated `user` and `overrideAccess: false`. Explicit privileged operations are limited to trusted internal configuration, verified administrator workflows, and authentication.
- Payload collection hooks and access functions continue to use `req.payload` and forward `req` as appropriate, preserving the request's transaction and context.
- External HTTP calls belong in `data/integrations`. Keep HTTP request/response handling in route handlers, not in UI components.
- Do not import the server data layer from client components. Return only the data the consuming UI needs and preserve authentication/authorization for every Server Action.
- The first-admin CLI injects its own Payload client; it does not import Next.js-specific server modules.

References: [Payload Local API](https://payloadcms.com/docs/local-api/overview), [Payload access control](https://payloadcms.com/docs/access-control/overview), and [Next.js data security](https://nextjs.org/docs/app/guides/data-security).

## Authentication

This app uses Payload authentication with two roles: `admin` and `user`. Public registration always creates `user` accounts. Administrator accounts are created only through the bootstrap command (first admin) or by an existing admin.

Routes:

| Route                 | Access                                   |
| --------------------- | ---------------------------------------- |
| `/login`, `/register` | Public                                   |
| `/dashboard`          | Authenticated `user`                     |
| `/admin`              | Authenticated `admin` (Payload admin UI) |

### Create the first administrator (local)

`BOOTSTRAP_SECRET` must never be exposed to frontend code. Run the one-time bootstrap after Postgres is up and `.env` is configured:

```sh
BOOTSTRAP_SECRET="$(grep '^BOOTSTRAP_SECRET=' .env | cut -d= -f2-)" \
BOOTSTRAP_ADMIN_EMAIL=admin@example.com \
BOOTSTRAP_ADMIN_NAME="Site Admin" \
BOOTSTRAP_ADMIN_PASSWORD='ChangeMe123' \
pnpm bootstrap:admin
```

Requirements:

- `BOOTSTRAP_SECRET` must match the value in `.env` and be at least 16 characters.
- Bootstrap runs only when **no** administrator exists.
- After the first admin is created, the command refuses further use.

Then open [http://localhost:3000/login](http://localhost:3000/login) and sign in. Admins are redirected to the Payload admin panel at `/admin`.

### Create the first administrator (production)

1. Set `PAYLOAD_SECRET` and a strong unique `BOOTSTRAP_SECRET` in the production environment (secrets manager / host env). Do not put `BOOTSTRAP_SECRET` in client bundles or public docs.
2. Deploy the app and ensure the database is reachable.
3. Run the same `pnpm bootstrap:admin` command on a secure server-side shell (one-off job, SSH session, or CI step with secrets), using production env vars for `DATABASE_URL`, `PAYLOAD_SECRET`, and `BOOTSTRAP_SECRET`.
4. Confirm login at `/login`, then remove or rotate `BOOTSTRAP_SECRET` from the runtime environment if your ops policy requires it. Bootstrap remains disabled once an admin exists even if the secret is still present.
5. Use the **Users** collection in Payload admin to create any further administrators.

### Create additional administrators

1. Sign in as an existing administrator.
2. Open [Payload admin](http://localhost:3000/admin) → **Users** → **Create New**.
3. Set name, email, password, and the administrator role. Only existing admins can assign or change account roles.

Normal users never see admin management links and are redirected away from admin-only routes.

### Public user registration

Anyone can register at `/register`. The server always assigns `role: user` and ignores any client-submitted role.

## Source layout

- `src/app/(frontend)` contains the public pages and Tailwind stylesheet.
- `src/app/(payload)` contains the Payload admin UI and API routes.
- `src/components` contains shared React components.
- `src/lib/auth` contains authentication helpers and first-admin bootstrap logic.
- `src/lib/validation` contains shared Zod schemas.
- `src/collections` contains Payload collection definitions.
- `scripts/bootstrap-admin.ts` creates the first administrator when none exist.

### Frontend UI structure

- `src/components/ui/`: shared shadcn-style UI primitives (buttons, cards, form controls, tables, badges, and alerts).
- `src/components/ktl/`: reusable KTL-specific UI components and Tailwind variants.
- `src/app/(frontend)/`: route-specific layouts, compositions, data fetching, and feature logic.
- `src/app/(frontend)/globals.css`: Tailwind imports, semantic shadcn theme tokens, and A4 paged-media metadata only.

Use semantic Tailwind utilities (e.g. `bg-card`, `text-muted-foreground`, `border-border`) and reusable component variants instead of adding custom CSS selectors or CSS modules. Dynamic graph coordinates and measured progress widths may use inline values when they are calculated from live data. Payload's separate admin panel uses its own built-in UI library.
