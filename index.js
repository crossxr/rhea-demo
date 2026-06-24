import "dotenv/config";
import express from "express";
import * as Sentry from "@sentry/node";
import tracer from "dd-trace";

// Initialize Datadog APM Tracer (runs if DD_API_KEY is configured in env)
if (process.env.DD_API_KEY) {
  tracer.init({
    logInjection: true,
  });
}

const app = express();
const PORT = process.env.PORT || 8000;

// Initialize Sentry Node SDK
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 1.0,
  });
}

app.use(express.json());

let activeConnections = 0;
const poolLimit = 10;

app.get("/", (req, res) => {
  res.json({
    message: "Rhea Incident Demo App is running!",
    activeConnections,
    poolLimit
  });
});

app.get("/trigger-leak", (req, res) => {
  activeConnections++;
  console.log(`[DemoApp] Active database connections: ${activeConnections}/${poolLimit}`);

  if (activeConnections > poolLimit) {
    const error = new Error(`Database connection pool exhausted: Active connections (${activeConnections}) exceeded limit (${poolLimit}).`);
    
    // Log to console (so Datadog agent captures logs)
    console.error(`[FATAL] Database connection pool limit hit: ${error.message}`);
    
    // Capture to Sentry
    if (process.env.SENTRY_DSN) {
      Sentry.captureException(error);
    }

    // Send event to Datadog Events API directly (doesn't require a running local agent)
    if (process.env.DD_API_KEY) {
      const ddSite = process.env.DD_SITE || "datadoghq.com";
      fetch(`https://api.${ddSite}/api/v1/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "DD-API-KEY": process.env.DD_API_KEY,
        },
        body: JSON.stringify({
          title: "Database connection pool exhausted",
          text: `DatabaseError: connection pool exhausted: Active connections (${activeConnections}) exceeded limit (${poolLimit}).`,
          priority: "normal",
          tags: ["service:rhea-demo-app", "env:production"],
          alert_type: "error",
        }),
      }).catch((err) => {
        console.error("[DemoApp] Failed to send event to Datadog:", err.message);
      });
    }
    
    return res.status(500).json({ error: error.message, active: activeConnections });
  }

  res.json({
    status: "success",
    message: "Database connection opened.",
    active: activeConnections,
    limit: poolLimit
  });
});

app.get("/reset-leak", (req, res) => {
  activeConnections = 0;
  console.log(`[DemoApp] Connection pool count reset to 0.`);
  res.json({ status: "success", message: "Connection pool reset to 0." });
});

app.listen(PORT, () => {
  console.log(`[DemoApp] Server listening on port ${PORT}`);
});
