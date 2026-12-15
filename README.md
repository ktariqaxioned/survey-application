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

Open [the Payload admin panel](http://localhost:3000/admin). On an empty database, Payload displays its first-user form. Submit your name, email, and password to create the initial administrator and sign in.

After initial setup, administrators can create more administrators in Users by selecting the admin role. Public registration at `/register` continues to create regular users.

If accounts already exist, sign in with an existing administrator. The local `scripts/bootstrap-admin.ts` command can promote an existing account when administrator recovery is needed.

## Source layout

- `src/app/(frontend)` contains the public pages and Tailwind stylesheet.
- `src/app/(payload)` contains the Payload admin UI and API routes.
- `src/components` contains shared React components.
- `src/lib` contains shared application code.
- `src/collections` contains Payload collection definitions.
