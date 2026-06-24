# Rhea DevOps Incident Demo Application

This is a lightweight Node.js Express application used to demonstrate Rhea's autonomous incident response pipeline. It simulates a database connection pool exhaustion leak and triggers alerts in Sentry and Datadog.

---

## 1. Local Setup

Install the application dependencies:

```bash
cd demo-app
npm install
```

---

## 2. Configuration & Credentials

Set up your Sentry DSN and Datadog environment variables before starting:

```bash
# Sentry DSN to dispatch exceptions
export SENTRY_DSN="https://your_sentry_dsn"

# Datadog settings (if using Datadog agent)
export DD_API_KEY="your_datadog_api_key"
export DD_ENV="production"
export DD_SERVICE="rhea-demo-app"

# Application port (defaults to 8000)
export PORT=8000
```

Start the application:

```bash
npm run start
```

---

## 3. Configure Webhook Alerts on Sentry

To route alerts from Sentry to Rhea:
1. In Rhea's dashboard, create an API key under **Settings / API Keys** (e.g. `rhea_pk_xxxx`).
2. In Sentry, go to your **Settings / Integrations / Webhooks** (or configure an Alert Rule with Webhook action).
3. Paste Rhea's alerts ingestion URL, substituting your API Key:
   ```
   http://YOUR_RHEA_HOST/api/alerts/webhook?apiKey=YOUR_RHEA_KEY&source=sentry
   ```

---

## 4. Triggering the Outage

To trigger the connection pool exhaustion, call the leak endpoint 11 times (or until the pool limit of 10 is exceeded):

- **Trigger Leak**: `GET http://localhost:8000/trigger-leak`
- **Reset Leak**: `GET http://localhost:8000/reset-leak` (use this to reset the active connections back to 0)

Once the limit is exceeded, Sentry will capture the fatal exception, route it to Rhea's webhook, and create a tenant-scoped incident on your dashboard for Rhea to troubleshoot and repair.
