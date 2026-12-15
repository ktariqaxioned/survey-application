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

Open [the homepage](http://localhost:3000) or go to [the Payload admin panel](http://localhost:3000/admin) to create the first admin user.

## Source layout

- `src/app/(frontend)` contains the public pages and Tailwind stylesheet.
- `src/app/(payload)` contains the Payload admin UI and API routes.
- `src/components` contains shared React components.
- `src/lib` contains shared application code.
- `src/collections` contains Payload collection definitions.
