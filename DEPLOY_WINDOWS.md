# Deploying OpenHuman on Windows

## Prerequisites

Install the following before starting:

### 1. Node.js 22 or 24
Download from https://nodejs.org — choose the LTS installer for Windows.  
After installing, verify: `node -v` (should show v22.x or v24.x)

### 2. pnpm
```
npm install -g pnpm
```
Verify: `pnpm -v`

### 3. PostgreSQL 15 or 16
Download from https://www.postgresql.org/download/windows/ and run the installer.  
Remember the password you set for the `postgres` user.

---

## Setup Steps

### Step 1 — Extract the ZIP
Unzip `openhuman.zip` to a folder, e.g. `C:\openhuman`.

### Step 2 — Install dependencies
Open Command Prompt or PowerShell in `C:\openhuman` and run:
```
pnpm install
```

### Step 3 — Create your database
Open pgAdmin (installed with PostgreSQL) or run:
```
psql -U postgres -c "CREATE DATABASE openhuman;"
```

### Step 4 — Configure environment
Copy `.env.example` to `.env`:
```
copy .env.example .env
```
Open `.env` in Notepad and fill in:
```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/openhuman
SESSION_SECRET=<paste a long random string here>
OPENAI_API_KEY=sk-...   # optional — enables AI chat, reflections, analysis
```

To generate a secure SESSION_SECRET, run:
```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Step 5 — Start OpenHuman
Double-click `start.bat` or run it from Command Prompt:
```
start.bat
```

This will:
- Push the database schema automatically
- Start the API server (port 8080)
- Start the frontend (port 3000)
- Open two terminal windows (one per service)

### Step 6 — Open in browser
Navigate to: **http://localhost:3000**

---

## AI Features

All AI features (chat replies, memory embeddings, journal reflections, relationship insights, conversation analysis) require an OpenAI API key.

Without the key, the app runs fully but returns placeholder responses for AI actions. A yellow banner at the top of the UI will remind you when the key is missing.

Get a key at: https://platform.openai.com/api-keys

---

## Stopping the App

Close the two terminal windows that `start.bat` opened (the ones titled "OpenHuman API" and "OpenHuman Web").

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `pnpm: command not found` | Run `npm install -g pnpm` first |
| `DATABASE_URL` error on start | Check your postgres password in `.env` |
| Port 8080 or 3000 already in use | Change the port numbers in `start.bat` |
| `Cannot connect to database` | Make sure PostgreSQL service is running in Windows Services |
| App opens but shows no data | The DB schema push ran — wait 5 seconds and refresh |

---

## Updating

To pull updates, replace the files from a new ZIP and run `pnpm install` again.  
If DB schema changed, `start.bat` will push the new schema automatically.
