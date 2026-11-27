# Ritual · Service A frontend

The Habit Management frontend uses HTML, CSS, browser JavaScript, and the React and ReactDOM 18.3.1 browser builds in `vendor/`. It runs directly in the browser and can be served by any static web server.

## Preview

For an optional localhost preview, run this command from the repository root with Node.js 22 or newer.

```bash
node serve.cjs
```

Open `http://localhost:8080`. The app starts in demo mode with sample data. Demo changes are saved in the current browser. You can also open `index.html` directly for demo mode.

## Connect to the team gateway

Choose **Sign in**, enter the gateway origin (the lab default is `http://localhost:3000`), and use an account registered with the gateway. For a separate frontend origin, the gateway needs to allow `http://localhost:8080`, the `Authorization` and `Content-Type` headers, and the methods used by the Service A routes. The browser sends its bearer token to the gateway and holds it in memory for the current session.

The app supports habit and challenge creation and editing, pause/resume, archive/restore, deletion, search and filters, due habits by local date, and template adoption. An admin account can browse, create, and remove templates.
