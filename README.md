# Survey Application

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

## Authentication

This app uses Payload authentication with two roles: `admin` and `user`. Public registration always creates `user` accounts. Administrator accounts are created only through the bootstrap command (first admin) or by an existing admin.

Routes:

| Route | Access |
| --- | --- |
| `/login`, `/register` | Public |
| `/dashboard` | Authenticated `user` |
| `/manage`, `/manage/admins`, `/manage/admins/create` | Authenticated `admin` |
| `/admin` | Authenticated `admin` (Payload admin UI) |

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

Then open [http://localhost:3000/login](http://localhost:3000/login) and sign in. Admins are redirected to `/manage`.

### Create the first administrator (production)

1. Set `PAYLOAD_SECRET` and a strong unique `BOOTSTRAP_SECRET` in the production environment (secrets manager / host env). Do not put `BOOTSTRAP_SECRET` in client bundles or public docs.
2. Deploy the app and ensure the database is reachable.
3. Run the same `pnpm bootstrap:admin` command on a secure server-side shell (one-off job, SSH session, or CI step with secrets), using production env vars for `DATABASE_URL`, `PAYLOAD_SECRET`, and `BOOTSTRAP_SECRET`.
4. Confirm login at `/login`, then remove or rotate `BOOTSTRAP_SECRET` from the runtime environment if your ops policy requires it. Bootstrap remains disabled once an admin exists even if the secret is still present.
5. Use **Admin management** (`/manage/admins`) for any further administrators.

### Create additional administrators

1. Sign in as an existing administrator.
2. Open [Admin management](http://localhost:3000/manage/admins) → **Create admin**.
3. Submit name, email, and password. The server assigns `role: admin`; the client cannot set or escalate roles.

Normal users never see admin management links and are redirected away from `/manage`.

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
