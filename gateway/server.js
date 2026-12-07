require("dotenv").config();

const express = require("express");
const session = require("express-session");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yaml");

const app = express();

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.SERVICE_API_KEY;

const HISTORY =
  process.env.HISTORY_SERVICE_URL || "http://localhost:4001";

const LINK =
  process.env.LINK_CHECK_URL || "http://localhost:4002";

const ANALYSIS =
  process.env.ANALYSIS_SERVICE_URL || "http://localhost:4003";

const AI =
  process.env.AI_AGENT_URL || "http://localhost:4004";

app.use(express.json({ limit: "200kb" }));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(YAML.parse(fs.readFileSync(path.join(__dirname, "openapi.yaml"), "utf8"))));
app.use((req,res,next) => { if (["POST","PATCH","DELETE"].includes(req.method) && req.get("sec-fetch-site") === "cross-site") return res.status(403).json({error:"Cross-site request denied"}); next(); });

// Local development sessions
app.use(
  session({
    name: "phish.sid",
    secret:
      process.env.SESSION_SECRET ||
      crypto.randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);

// Send authenticated requests to microservices
async function serviceRequest(url, method = "GET", body) {
  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY
    },
    body: ["GET", "HEAD", "DELETE"].includes(method)
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(120000)
  });

  const data =
    response.status === 204
      ? null
      : await response.json();

  return {
    status: response.status,
    ok: response.ok,
    data
  };
}

function sendResult(res, result) {
  if (result.status === 204) {
    return res.status(204).end();
  }

  return res.status(result.status).json(result.data);
}

async function forward(req, res, url, body = req.body) {
  try {
    const result = await serviceRequest(
      url,
      req.method,
      body
    );

    return sendResult(res, result);
  } catch {
    return res.status(502).json({
      error: "Backend service unavailable"
    });
  }
}

// Require an authenticated account
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({
      error: "Please log in to access scan history."
    });
  }

  next();
}

// Health check
app.get("/api/health", async (req, res) => {
  const services = {
    history: HISTORY,
    linkCheck: LINK,
    analysis: ANALYSIS,
    aiAgent: AI
  };

  const results = {};

  await Promise.all(
    Object.entries(services).map(async ([name, url]) => {
      try {
        const response = await fetch(`${url}/health`, {
          signal: AbortSignal.timeout(3000)
        });

        results[name] = response.ok ? "up" : "down";
      } catch {
        results[name] = "down";
      }
    })
  );

  const healthy = Object.values(results).every(
    status => status === "up"
  );

  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    services: results
  });
});

// Registration and login
async function authenticate(req, res, path) {
  try {
    const result = await serviceRequest(
      `${HISTORY}${path}`,
      "POST",
      {
        username: req.body?.username,
        password: req.body?.password
      }
    );

    if (!result.ok) {
      return sendResult(res, result);
    }

    const user = result.data.user || result.data;

    if (!user.id) {
      return res.status(502).json({
        error: "Invalid account response"
      });
    }

    req.session.regenerate(error => {
      if (error) {
        return res.status(500).json({
          error: "Unable to create login session"
        });
      }

      req.session.userId = user.id;

      req.session.save(error => {
        if (error) {
          return res.status(500).json({
            error: "Unable to save login session"
          });
        }

        return sendResult(res, result);
      });
    });

  } catch {
    return res.status(502).json({
      error: "Account service unavailable"
    });
  }
}

app.post("/api/register", (req, res) => {
  authenticate(req, res, "/users");
});

app.post("/api/login", (req, res) => {
  authenticate(req, res, "/users/login");
});

app.get("/api/session", requireLogin, (req,res) => forward(req,res,`${HISTORY}/users/${encodeURIComponent(req.session.userId)}`));

// Logout
app.post("/api/logout", (req, res) => {
  req.session.destroy(error => {
    if (error) {
      return res.status(500).json({
        error: "Unable to log out"
      });
    }

    res.clearCookie("phish.sid", { path: "/" });
    res.json({ success: true });
  });
});

// Email analysis and automatic saving
app.post("/api/analyze", (req, res) => {
  const body = {
    message: req.body?.message ?? req.body?.emailText
  };

  // Use the authenticated account, not a client-supplied ID
  if (req.session.userId) {
    body.userId = req.session.userId;
  }

  forward(req, res, `${ANALYSIS}/analyze`, body);
});

// Link checking
app.post("/api/check", (req, res) => {
  forward(req, res, `${LINK}/check`);
});

// AI analysis
app.post("/api/ai/analyze", (req, res) => {
  forward(req, res, `${AI}/analyze`, {
    emailText: req.body?.emailText || req.body?.message
  });
});

// Retrieve the logged-in user's scan history
app.get("/api/history", requireLogin, (req, res) => {
  const params = new URLSearchParams({
    userId: req.session.userId,
    limit: "100"
  });

  forward(req, res, `${HISTORY}/history?${params}`);
});

// Verify scan ownership
async function verifyScanOwnership(req, res, next) {
  try {
    const id = encodeURIComponent(req.params.id);

    const result = await serviceRequest(
      `${HISTORY}/scans/${id}`
    );

    if (!result.ok) {
      return sendResult(res, result);
    }

    if (result.data.userId !== req.session.userId) {
      return res.status(404).json({
        error: "Scan not found"
      });
    }

    req.scan = result.data;
    next();

  } catch {
    return res.status(502).json({
      error: "Scan history service unavailable"
    });
  }
}

// Retrieve an individual scan
app.get(
  "/api/history/:id",
  requireLogin,
  verifyScanOwnership,
  (req, res) => {
    res.json(req.scan);
  }
);

// Update a scan note
app.patch(
  "/api/history/:id",
  requireLogin,
  verifyScanOwnership,
  (req, res) => {
    const id = encodeURIComponent(req.params.id);

    if (
      typeof req.body?.note !== "string" ||
      req.body.note.length > 200
    ) {
      return res.status(400).json({
        error: "Note must contain at most 200 characters."
      });
    }

    forward(req, res, `${HISTORY}/scans/${id}`, {
      note: req.body.note
    });
  }
);

// Delete a scan
app.delete(
  "/api/history/:id",
  requireLogin,
  verifyScanOwnership,
  (req, res) => {
    const id = encodeURIComponent(req.params.id);

    forward(req, res, `${HISTORY}/scans/${id}`);
  }
);

// Unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: "Route not found"
  });
});

// Error handling
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Invalid JSON"
    });
  }

  res.status(500).json({
    error: "Internal server error"
  });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(
    `API Gateway running on http://localhost:${PORT}`
  );
});