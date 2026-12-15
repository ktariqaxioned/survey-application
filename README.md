# Survey Application

## Local development

Set up `.env` once after cloning the repository.

```sh
cp .env.example .env
openssl rand -hex 32
```

Set `PAYLOAD_SECRET` in `.env` to the generated value. The example `DATABASE_URL` connects to the local Postgres container from the host.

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

### Set up an administrator

With Postgres running, use the local bootstrap command to create an administrator. Choose a password in your shell so it stays out of the command history.

```sh
read -rs BOOTSTRAP_ADMIN_PASSWORD
BOOTSTRAP_ADMIN_EMAIL=admin@example.com BOOTSTRAP_ADMIN_NAME='Site Admin' \
  BOOTSTRAP_ADMIN_PASSWORD="$BOOTSTRAP_ADMIN_PASSWORD" pnpm payload run scripts/bootstrap-admin.ts
unset BOOTSTRAP_ADMIN_PASSWORD
```

For an existing account, set only `BOOTSTRAP_ADMIN_EMAIL` and run the command. It grants the admin role using the account's current password. Accounts from before the role field was added start with the user role.

For a Docker-only setup, export the bootstrap variables above and run the command inside the app container.

```sh
docker compose exec -e BOOTSTRAP_ADMIN_EMAIL -e BOOTSTRAP_ADMIN_NAME -e BOOTSTRAP_ADMIN_PASSWORD \
  payload pnpm payload run scripts/bootstrap-admin.ts
```

Sign in at [the Payload admin panel](http://localhost:3000/admin). Public registration uses `POST /api/users` with a name, email, and password. Regular users can read and update their own accounts and manage their own uploads.

## Source layout

- `src/app/(frontend)` contains the public pages and Tailwind stylesheet.
- `src/app/(payload)` contains the Payload admin UI and API routes.
- `src/components` contains shared React components.
- `src/lib` contains shared application code.
- `src/collections` contains Payload collection definitions.
