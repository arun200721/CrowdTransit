# CrowdTransit backend (MongoDB)

## Requirements
- Node.js 20+
- MongoDB Community Server running locally OR a MongoDB Atlas connection string
- Optional Gemini API key for the assistant

## Setup
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set `MONGODB_URI`. Add `GEMINI_API_KEY` if you want the chatbot enabled.
3. Start MongoDB.
4. Run `npm run dev` and open `http://localhost:3000`.
5. Check `http://localhost:3000/api/health`.

The server seeds the existing sample route, trip and stop data from `src/data/transitData.ts` into MongoDB on startup. Existing React fetch calls use same-origin `/api/...` URLs and therefore need no frontend URL changes.

## Implemented APIs
- GET `/api/health`, `/api/routes`, `/api/trips`, `/api/stops`
- GET `/api/tickets`; POST `/api/tickets`; POST `/api/tickets/:ticketId/validate`
- POST `/api/live-location/reports`; DELETE `/api/live-location/reports/:sharingId`
- GET `/api/trips/:tripId/live-location`
- GET `/api/trips/:tripId/crowd`
- POST `/api/assistant`

## Important prototype limitations
- The fare formula mirrors the current frontend demo formula. Replace it with verified transport-authority fare rules before real use.
- Ticket creation is a demo booking, not a payment. Do not treat `upi` or `card` selection as a completed payment. Integrate a payment gateway before accepting real money.
- Ticket list and validation currently have no passenger login/conductor authentication. Add authentication and authorization before deployment; do not expose all passengers' tickets publicly.
- Crowd level uses booked ticket passenger counts and a demo capacity of 50. It is not a verified onboard count. Update capacity per bus and include other ticketing channels before relying on it.
- GPS aggregation is a rough average of recent consenting rider reports, not an authoritative bus GPS feed. Use a proper clustering/outlier rejection strategy and privacy/retention policy before deployment.
- Gemini assistant uses sample route names and is instructed not to invent verified schedules, live positions or fares.
