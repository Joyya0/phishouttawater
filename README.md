# Phish Outta Water

A React/Vite frontend connected to an Express API Gateway and four backend microservices.

## Data

The Scan History Service is the only service that stores data, and it keeps everything in its own SQLite database (backend/scan-history-service/data/history.db). No other service touches that file. If another service needs history, it asks through the API.

Theere are 2 tables, where users hold each account, and scans hold the result of each email someone checks. Every scan has a userID that ends up pointing back the original user who ran it and deleting a user happens to delete their own scans too. We never save the email itself but only the result where it scores the risk level, the score itself, warning signs, and an opitional note.

Passwords are hashed before they're saved, so the database never has the real password. The API never sends the hash back either.

Sample users:

```json
{"id": "user-demo", "username": "demo", "createdAt": "2026-12-08T23:34:18.389Z"}
{"id": "user-alex", "username": "alex", "createdAt": "2026-12-08T23:34:18.402Z"}
```

Sample scans:

```json
{"id": "scan-001",  "userId": "user-demo", "riskLevel": "High", "score": 11,
"indicators": ["urgent_language", "personal_info_request", "suspicious_link"],
"note": "Fake bank security alert",  "createdAt": "2026-12-07T23:34:18.410Z"}

{"id": "scan-003", "userId": "user-demo", "riskLevel": "Medium", "score": 4,
"indicators":  ["urgent_language", "personal_info_request"], 
"note": "Account verification request", "createdAt": "2026-12-05T23:32:18.410Z"}

{"id":  "scan-005", "userId": "user-demo", "riskLevel": "Low", "score": 0,
"indicators": [], "note":  "Lunch plans from a coworker", "createdAt": "2026-12-03T23:30:18.410Z"}
```


npm run seed loads 3 users and 24 scans. The demo login is demo / demo1234.

Why SQLite: We needed real tables that are linked to each other which are users and scans, and SQLite does that without having to run a database server. Its one file, it comes built into Node, and anyone can run the project without having to set up the account. If we deployed this for real we'd move to a hosted database like MySQL and only db.js.

## API

The frontend only talks to the gateway on port 3000. The gateway adds the internal API key and forwards each request to the right service.

| Method | Path | Service | What it does |
|---|---|---|---|
| GET | `/api/health` | Gateway | Shows whether each service is up |
| POST | `/api/register` | Scan History | Creates an account |
| POST | `/api/login` | Scan History | Logs in |
| GET | `/api/session` | Scan History | Returns the logged-in user |
| POST | `/api/logout` | Gateway | Logs out |
| POST | `/api/analyze` | Analysis | Checks an email and saves the result |
| POST | `/api/check` | Link Check | Checks a single link |
| POST | `/api/ai/analyze` | AI Agent | Gets an AI explanation of an email |
| GET | `/api/history` | Scan History | Lists my saved scans |
| GET | `/api/history/{id}` | Scan History | Gets one scan |
| PATCH | `/api/history/{id}` | Scan History | Updates a scan's note |
| DELETE | `/api/history/{id}` | Scan History | Deletes a scan |

Swagger docs (with "Try it out"):

- Gateway: http://localhost:3000/docs
- Scan History: http://localhost:4001/docs
- Link Check: http://localhost:4002/docs
- Analysis: http://localhost:4003/docs
- AI Agent: http://localhost:4004/docs

How the services work together: When you analyze the email thats been sent the Analysis Service pulls out every link and sends each on to the Link Check Service. It ends up using those results to score the email, then sends a summary to the scan history service to save it under your own account. If link check is down the analysis will fall back to its own original blocklist and if history is down you will still get your results but it just doesn't get saved into history.

Lint result (npm run lint:api):

Woohoo! Your API descriptions are valid.
You have 36 warnings.

0 errors. The warnings are optional style suggestions, like missing tag descriptions.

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

## Troubleshooting

- If login or registration returns **401**, check that the same `SERVICE_API_KEY` is set in `gateway/.env` and all four `backend/*-service/.env` files.
- If the browser cannot reach the API, make sure all services are running and use the provided Vite proxy configuration.
- If demo login fails, run `npm run seed` (this resets local database data) or register a new account.
- If the Gateway health endpoint reports a service as `down`, check that service's terminal for startup errors and confirm its configured port.

## Testing

### API Tests 

I ran these for the gateway on port 3000 after 'npm run seed', logged in as 'demo' / 'demo1234'

Test 1: Saving a Scan
Request: POST /api/analyze with a short email(phisshing)
Expected: 200 and saved: true
Actual: 200, saved: true, and a scanID came  back  to me
Result: Passed

Test 2: List  my History
Request: GET /api/history
Expected: Got 200 with the scans, newest first
Actual: 200, 11 scans, and the one from the Test 1 was at the top
Result: Passed

Test 3: Get One Scan
Request: Get /api/history/{id} with the scanID from Test 1
Expected: 200 with the scan
Actual: 200, same id, risk level and indicators as Test 1
Result: Passed

Test 4: Deleting a Scan
Request: DELETE /api/history{id} for the same scan
Expected: 204
Actual: 204 with an empty body
Result: Passed

Test 5: Retrieve the Deleted Scan
Request: Get /api/history{id} again 
Expected: 404
Actual 404, {"error":"Scan '...' was not found."}
Result: Passed

Test 6: Empty Message
Request: POST /api/analuze with {"message:""}
Expected:400
Actual: 400, {"error::"message is required"}
Resulted: Passed

Test 7: Broken JSON
Request: POST /api/analuze witht eh body {bad}
Expected: 400
Actual 400, {"error":"Invalid JSON"}
Result: Passed

Test 8: Skipping the API key
Request GET http://127.0.0.1:4001/scans directly,  with no x-api-key header
Expected: 401
Actual:401, {"error":"Invalid or missing API key"}
Result: Passed

Test 9: History Service Down
Request: stop the scan history service, then GET /api/history
Expected: 502
Actual: 502, {"error":"Backend service unavailable"}
Result: Passed
