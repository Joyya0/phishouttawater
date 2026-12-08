# Phish Outta Water

A React/Vite frontend connected to an Express API Gateway and four backend microservices.

## Requirements

- Node.js 24 or newer (the Scan History Service uses the built-in `node:sqlite` module)
- npm

## First-time setup

Run these commands from the project root (the folder containing this README):

```bash
npm run install-all
```

This installs each app's dependencies and creates any missing or empty `.env` files from the matching `.env.example` files. The local examples use the same development-only `SERVICE_API_KEY` across the Gateway and all services. The AI service starts in mock mode, so a Groq key is not required for local testing.

If you already have a non-empty `.env` file, the installer preserves it. Check that `SERVICE_API_KEY` matches in all five `.env` files if you have customized any configuration. Never use the example secrets in a deployed environment.

## Start the application

From the project root:

```bash
npm start
```

This starts the services on the following ports:

| Component | Port |
|---|---:|
| Scan History Service | 4001 |
| Link Check Service | 4002 |
| Analysis Service | 4003 |
| AI Agent Service | 4004 |
| API Gateway | 3000 |
| React/Vite frontend | 5173 |

Open **http://127.0.0.1:5173**. The Vite `/api` proxy forwards requests to the Gateway at `http://127.0.0.1:3000`. Keep the terminal running while using the app.

## Demo account (optional)

The included SQLite database is created automatically when the Scan History Service starts. To load the sample accounts and scan history, run this from the project root in a separate terminal:

```bash
npm run seed
```

Demo login: `demo` / `demo1234`. **Warning:** seeding clears the existing users and scan history in the local database before inserting the sample data. Skip this command if you want to keep existing local accounts and scans. You can instead register a new account in the app.

## Verify the API

Open these endpoints after startup:

- Frontend: http://127.0.0.1:5173
- Gateway health: http://127.0.0.1:3000/api/health
- Gateway API docs: http://127.0.0.1:3000/docs

The health response should report `ok` and all four backend services as `up`.

## Optional live AI mode

The default `AI_MODE=mock` returns a clearly labeled simulated AI result and does not require an API key. To use live Groq analysis, set `AI_MODE=live` and a valid `GROQ_API_KEY` in `backend/ai-agent-service/.env`, then restart the services. Keep API keys private and out of source control.

## Troubleshooting

- If login or registration returns **401**, check that the same `SERVICE_API_KEY` is set in `gateway/.env` and all four `backend/*-service/.env` files.
- If the browser cannot reach the API, make sure all services are running and use the provided Vite proxy configuration.
- If demo login fails, run `npm run seed` (this resets local database data) or register a new account.
- If the Gateway health endpoint reports a service as `down`, check that service's terminal for startup errors and confirm its configured port.

## Production/security note

The values in `.env.example` are for local development only. Before deployment, generate unique secrets, configure secure cookies and a persistent session store, and provide real external-service credentials through your deployment environment.
