# How to run

Everything is free and runs on your own computer.

## What you need

1. [Node.js](https://nodejs.org) 22.9 or newer
2. [Docker Desktop](https://www.docker.com/products/docker-desktop/), started

## The easy way

Double-click **`start.bat`**. It starts the database and the dashboard on http://localhost:4300, then tests the demo shop 10 times so you can watch the flaky tests appear. The first run takes a few minutes, because it downloads what it needs.

## By hand

```bash
npm install
npm ci --prefix demo
cp .env.example .env            # Windows Command Prompt: copy .env.example .env
docker compose up -d --build    # dashboard on http://localhost:4300
npm run measure -- 10 0         # test the demo shop 10 times
```

`npm run measure` alone does the full experiment: 50 runs, then the ten fixes one by one. It takes about 25 minutes and prints the numbers in [METRICS.md](METRICS.md).

See the flaky tests without FlakeHunter: run `npm test --prefix demo` a few times. Different tests fail each time.

## Test FlakeHunter itself

```bash
docker compose up -d db
npm run migrate -w server
npm test
npm run lint
```

## Use it in your own repository

1. Host the server somewhere your CI can reach (see below).
2. Add your repository. This prints its token: `npm run add-repo -w server -- owner/name`
3. Save the token in GitHub under **Settings > Secrets and variables > Actions** as `FLAKEHUNTER_TOKEN`.
4. Add the lines from the [README](README.md#add-it-to-a-repository) to your workflow.

### Hosting for free

The server needs Node.js or Docker, and a PostgreSQL database. At the time of writing, [Neon](https://neon.tech) has a free PostgreSQL plan and [Render](https://render.com) can run the Dockerfile on a free plan. Check their current terms before you sign up. I have only run it on my computer and inside GitHub Actions.

There is no separate step for the database tables: the container creates them when it starts.

## Free up the space again

```bash
docker compose down -v
docker image rm flakehunter-server postgres:17-alpine
```

Then delete `node_modules`, `demo/node_modules` and `.measure`.

## If something goes wrong

- **"Docker is not running"**: start Docker Desktop and wait for the engine.
- **"port is already allocated"**: something else uses 4300 or 5433. Change the first number of the port in `docker-compose.yml`, and in `.env` for the database.
- **"No repository yet"** on the dashboard: run `npm run measure -- 10 0`.
