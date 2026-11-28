# CrowdTransit

CrowdTransit is a React and TypeScript bus transit demo for Madurai. It includes route and timetable browsing, a passenger location sharing demo, ticket booking, and an optional AI assistant.

## Start on Windows

1. Install **Node.js 20 or newer** from https://nodejs.org/ (npm is included).
2. Install **MongoDB Community Server** and start the MongoDB service. The backend saves routes, bookings, and shared location reports in MongoDB.
3. Open this project folder in VS Code, then choose **Terminal → New Terminal**.
4. Install the project packages once:

   ```powershell
   npm install
   ```

5. Create your local settings file:

   ```powershell
   Copy-Item .env.example .env
   ```

   The default MongoDB address in `.env` works for a local MongoDB installation. The Gemini API key is optional; without it the route and ticket assistant shows a setup note and the rest of the app still runs.
6. Start the website and backend together:

   ```powershell
   npm run dev
   ```

7. Open **http://localhost:3000** in your browser. Keep the terminal open while you use it. Press **Ctrl+C** in that terminal to stop it.

## If it does not start

- `ECONNREFUSED 127.0.0.1:27017`: MongoDB is not running. Start the **MongoDB Server** Windows service, then retry `npm run dev`.
- `Port 3000 is already in use`: change `PORT=3000` in `.env` to another free port such as `3001`, restart, and open that port in the browser.
- `npm is not recognized`: install Node.js, close and reopen the terminal, then check `node --version` and `npm --version`.
- Map tiles need an internet connection. The sample routes and timetable are included locally.

## Build for production

```powershell
npm run build
npm start
```

Set `NODE_ENV=production` automatically through the `start` script. Configure `.env` with a reachable MongoDB connection before starting.

## Project folders

- `src/App.tsx`: main page and navigation between map, timetable, and tickets.
- `src/components/`: map, ticket booking, sharing, and assistant UI.
- `src/data/transitData.ts`: sample routes, trips, and stops.
- `server.ts`: API and MongoDB backend.

## Demo limitations

Ticket booking creates a demo ticket; selecting UPI or card does not charge money. Fares, timetable entries, vehicle capacity, and crowd estimates are sample/demo data. Location sharing sends the rider's location only after the rider starts sharing. Add authentication, verified transit data, actual payment processing, and a privacy/retention policy before real public use.
