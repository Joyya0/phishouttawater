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
