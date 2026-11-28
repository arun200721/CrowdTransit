# Front-end integration notes

Share this with the friend building the website UI.

## Passenger-powered bus location

1. Add a clear **Share my ride location** button. Explain that location is used to estimate the selected bus's position, and ask permission only after the rider opts in.
2. Use `navigator.geolocation.watchPosition()` while sharing is active. Send the latest coordinates to `POST /api/live-location/reports` every 10–15 seconds.
3. Create a random `sharingId` for the active share. Send `consent: true`, `sharingId`, `routeId`, `fromStopId`, `toStopId`, `tripId`, `lat`, `lng`, and GPS `accuracyM`.
4. `tripId` must identify one specific departure. Do not reuse just `route-3` for every Route 3 bus, or separate buses could be combined. Add a schedule/trips list with stable trip IDs before launch.
5. Poll `GET /api/trips/{tripId}/live-location` about every 10 seconds while viewing a trip. Render its `position` on the map and show `status`, `activeRiderReports`, and `updatedAt`.
6. When the rider taps **Stop sharing**, call `clearWatch()` and `DELETE /api/live-location/reports/{sharingId}`. If a location is older than 30 seconds, show unavailable instead of leaving a live-looking marker.

The marker is a crowdsourced estimate. Label it that way, especially when only one rider has shared a position.

## Friendly website helper

Send the recent conversation to `POST /api/assistant` as JSON:

```json
{
  "messages": [
    { "role": "user", "content": "How do I get from Periyar to Mattuthavani?" }
  ]
}
```

Display the returned `answer`. The backend keeps the OpenAI API key server-side; never call OpenAI directly from browser code. The assistant currently knows only sample routes, so don’t present it as the source of verified schedules, fares, or live bus positions.
