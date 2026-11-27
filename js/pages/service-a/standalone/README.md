# Ritual · Service A frontend (Ahmed's standalone app)

> Moved here from the root of `main` when the team merged everything into one frontend. The files are
> unchanged except `index.html`, which now loads `/css/base.css` (the same styles) and `/vendor/` from the root.

The Habit Management frontend uses HTML, CSS, browser JavaScript, and the React and ReactDOM 18.3.1 browser builds in `vendor/`. It runs directly in the browser and can be served by any static web server.

## Preview

Run this from the repository root with Node.js 22 or newer.

```bash
npm start
```

Open `http://localhost:8080/js/pages/service-a/standalone/index.html`. The app starts in demo mode with sample data. Demo changes are saved in the current browser. You can also open `index.html` directly for demo mode.

## Connect to the team gateway

Choose **Sign in**, enter the gateway origin (when served by `npm start` or the Docker image, enter `http://localhost:8080`: the same site forwards `/api` to the gateway), and use an account registered with the gateway. For a separate frontend origin, the gateway needs to allow `http://localhost:8080`, the `Authorization` and `Content-Type` headers, and the methods used by the Service A routes. The browser sends its bearer token to the gateway and holds it in memory for the current session.

The app supports habit and challenge creation and editing, pause/resume, archive/restore, deletion, search and filters, due habits by local date, and template adoption. An admin account can browse, create, and remove templates.
