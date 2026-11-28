import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import mongoose, { Schema } from 'mongoose';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { ROUTES, TRIPS, STOPS } from './src/data/transitData.ts';

const app = express();
app.use(express.json({ limit: '1mb' }));
const PORT = Number(process.env.PORT || 3000);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/crowdtransit';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const routeSchema = new Schema({ id: { type: String, unique: true }, data: Schema.Types.Mixed }, { timestamps: true });
const tripSchema = new Schema({ tripId: { type: String, unique: true }, data: Schema.Types.Mixed }, { timestamps: true });
const stopSchema = new Schema({ id: { type: String, unique: true }, data: Schema.Types.Mixed }, { timestamps: true });
const ticketSchema = new Schema({
  ticketId: { type: String, unique: true, index: true }, tripId: String, routeId: String,
  routeNumber: String, originStopId: String, originStopName: String, destStopId: String,
  destStopName: String, departureTime: String, adults: Number, children: Number, seniors: Number,
  totalPassengers: Number, totalFare: Number, paymentMethod: String, bookingTime: String,
  validUntil: String, qrPayload: String, status: { type: String, default: 'active' },
  busRegNo: String, seniorSeatReserved: Boolean, seniorSeatNumbers: [String]
}, { timestamps: true });
const reportSchema = new Schema({
  sharingId: { type: String, index: true }, tripId: { type: String, index: true }, routeId: String,
  fromStopId: String, toStopId: String, lat: Number, lng: Number, accuracyM: Number,
  consent: Boolean, timestamp: { type: Date, default: Date.now, index: true }
});
const crowdSchema = new Schema({ tripId: { type: String, index: true }, routeId: String, passengers: Number, source: String, recordedAt: { type: Date, default: Date.now } });
const Route = mongoose.model('Route', routeSchema);
const Trip = mongoose.model('Trip', tripSchema);
const Stop = mongoose.model('Stop', stopSchema);
const Ticket = mongoose.model('Ticket', ticketSchema);
const LocationReport = mongoose.model('LocationReport', reportSchema);
const CrowdRecord = mongoose.model('CrowdRecord', crowdSchema);

const asyncHandler = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => Promise.resolve(fn(req, res)).catch(next);

function fareFor(routeId: string, fromId: string, toId: string, adults: number, children: number, seniors: number) {
  const route = ROUTES.find(r => r.id === routeId);
  if (!route || !route.stopIds.includes(fromId) || !route.stopIds.includes(toId) || fromId === toId) {
    throw new Error('Choose two different stops on the selected route.');
  }
  const stages = Math.max(1, Math.abs(route.stopIds.indexOf(toId) - route.stopIds.indexOf(fromId)));
  const adultFare = Math.min(25, Math.max(8, 8 + stages * 3));
  return Math.round(adults * adultFare + children * adultFare * 0.5 + seniors * adultFare * 0.75);
}

async function seedTransitData() {
  await Promise.all([
    ...ROUTES.map(r => Route.updateOne({ id: r.id }, { $set: { data: r } }, { upsert: true })),
    ...TRIPS.map(t => Trip.updateOne({ tripId: t.tripId }, { $set: { data: t } }, { upsert: true })),
    ...Object.values(STOPS).map(s => Stop.updateOne({ id: s.id }, { $set: { data: s } }, { upsert: true }))
  ]);
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'CrowdTransit API' }));
app.get('/api/routes', asyncHandler(async (_req, res) => {
  const rows = await Route.find().lean();
  res.json({ routes: rows.length ? rows.map(x => x.data) : ROUTES });
}));
app.get('/api/trips', asyncHandler(async (_req, res) => {
  const rows = await Trip.find().lean();
  res.json({ trips: rows.length ? rows.map(x => x.data) : TRIPS });
}));
app.get('/api/stops', asyncHandler(async (_req, res) => {
  const rows = await Stop.find().lean();
  const stops = rows.length ? Object.fromEntries(rows.map(x => [x.id, x.data])) : STOPS;
  res.json({ stops });
}));

app.post('/api/tickets', asyncHandler(async (req, res) => {
  const { tripId, routeId, originStopId, destStopId, adults = 0, children = 0, seniors = 0,
    paymentMethod = 'cash', seniorSeatReserved = false, seniorSeatNumbers = [] } = req.body || {};
  const trip = TRIPS.find(t => t.tripId === tripId && t.routeId === routeId);
  const route = ROUTES.find(r => r.id === routeId);
  const counts = [adults, children, seniors];
  if (!trip || !route || counts.some(n => !Number.isInteger(n) || n < 0) || counts.reduce((a,b) => a+b, 0) < 1) {
    return res.status(400).json({ error: 'Invalid trip, route or passenger count.' });
  }
  if (!['upi', 'card', 'cash'].includes(paymentMethod)) return res.status(400).json({ error: 'Invalid payment method.' });
  let totalFare: number;
  try { totalFare = fareFor(routeId, originStopId, destStopId, adults, children, seniors); }
  catch (e) { return res.status(400).json({ error: (e as Error).message }); }
  const now = new Date();
  const ticketId = `CT-${now.getTime()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const originStopName = STOPS[originStopId]?.name || originStopId;
  const destStopName = STOPS[destStopId]?.name || destStopId;
  const ticket = await Ticket.create({ ticketId, tripId, routeId, routeNumber: route.number,
    originStopId, originStopName, destStopId, destStopName, departureTime: trip.departureTime,
    adults, children, seniors, totalPassengers: adults + children + seniors, totalFare, paymentMethod,
    bookingTime: now.toISOString(), validUntil: new Date(now.getTime() + 6 *  60 * 60 * 1000).toISOString(),
    qrPayload: `CROWDTRANSIT:${ticketId}`, status: 'active', busRegNo: trip.busRegNo,
    seniorSeatReserved: Boolean(seniorSeatReserved && seniors > 0), seniorSeatNumbers: seniors > 0 ? seniorSeatNumbers : []
  });
  // Booking totals are useful as an estimate, but do not represent confirmed onboard occupancy.
  await CrowdRecord.create({ tripId, routeId, passengers: adults + children + seniors, source: 'booking' });
  res.status(201).json({ ticket });
}));

app.get('/api/tickets', asyncHandler(async (_req, res) => {
  const tickets = await Ticket.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ tickets });
}));
app.post('/api/tickets/:ticketId/validate', asyncHandler(async (req, res) => {
  const ticket = await Ticket.findOne({ ticketId: String(req.params.ticketId) });
  if (!ticket) return res.status(404).json({ valid: false, message: 'Ticket not found.' });
  if (ticket.status !== 'active' || !ticket.validUntil || new Date(String(ticket.validUntil)) < new Date()) {
    if (ticket.status === 'active') { ticket.status = 'expired'; await ticket.save(); }
    return res.json({ valid: false, message: 'Ticket is expired or already used.' });
  }
  ticket.status = 'used';
  await ticket.save();
  res.json({ valid: true, message: 'Ticket validated successfully.' });
}));

app.post('/api/live-location/reports', asyncHandler(async (req, res) => {
  const { consent, sharingId, routeId, fromStopId, toStopId, tripId, lat, lng, accuracyM } = req.body || {};
  if (consent !== true || !sharingId || !tripId || !routeId || !fromStopId || !toStopId ||
      !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180 ||
      !Number.isFinite(accuracyM) || accuracyM < 0 || accuracyM > 1000) {
    return res.status(400).json({ error: 'Invalid location report or consent missing.' });
  }
  const trip = TRIPS.find(t => t.tripId === tripId && t.routeId === routeId);
  if (!trip) return res.status(404).json({ error: 'Trip not found.' });
  await LocationReport.findOneAndUpdate({ sharingId }, { $set: { consent, sharingId, routeId, fromStopId, toStopId, tripId, lat, lng, accuracyM, timestamp: new Date() } }, { upsert: true, new: true });
  res.status(202).json({ accepted: true });
}));
app.delete('/api/live-location/reports/:sharingId', asyncHandler(async (req, res) => {
  await LocationReport.deleteMany({ sharingId: req.params.sharingId });
  res.json({ stopped: true });
}));
app.get('/api/trips/:tripId/live-location', asyncHandler(async (req, res) => {
  const trip = TRIPS.find(t => t.tripId === req.params.tripId);
  if (!trip) return res.status(404).json({ error: 'Trip not found.' });
  const cutoff = new Date(Date.now() - 30_000);
  const reports = await LocationReport.find({ tripId: req.params.tripId, consent: true, timestamp: { $gte: cutoff }, accuracyM: { $lte: 100 } }).sort({ timestamp: -1 }).limit(30).lean();
  if (!reports.length) return res.json({ tripId: trip.tripId, routeId: trip.routeId, status: 'unavailable', position: null, activeRiderReports: 0, updatedAt: null, crowdsourceConfidence: 'none' });
  // Average recent reports to create an approximate crowdsourced location.
  const lat = reports.reduce((sum, r) => sum + Number(r.lat ?? 0), 0) / reports.length;
  const lng = reports.reduce((sum, r) => sum + Number(r.lng ?? 0), 0) / reports.length;
  const latest = reports[0];
  const ageSeconds = Math.floor((Date.now() - latest.timestamp.getTime()) / 1000);
  res.json({ tripId: trip.tripId, routeId: trip.routeId, status: 'live', position: { lat, lng }, accuracyM: Math.round(reports.reduce((s,r) => s + Number(r.accuracyM ?? 0), 0) / reports.length), activeRiderReports: reports.length, updatedAt: latest.timestamp.toISOString(), ageSeconds, crowdsourceConfidence: reports.length > 1 ? 'multiple_verified' : 'single_rider' });
}));

app.get('/api/trips/:tripId/crowd', asyncHandler(async (req, res) => {
  const trip = TRIPS.find(t => t.tripId === req.params.tripId);
  if (!trip) return res.status(404).json({ error: 'Trip not found.' });
  const bookings = await Ticket.aggregate([{ $match: { tripId: trip.tripId, status: { $in: ['active', 'used'] } } }, { $group: { _id: null, passengers: { $sum: '$totalPassengers' } } }]);
  const booked = bookings[0]?.passengers || 0;
  const capacity = 50; // Replace with the actual capacity from the bus record when available.
  const percent = Math.min(100, Math.round(booked / capacity * 100));
  const crowdLevel = percent >= 80 ? 'High' : percent >= 40 ? 'Medium' : 'Low';
  res.json({ tripId: trip.tripId, estimatedPassengers: booked, capacity, occupancyPercent: percent, crowdLevel, source: 'booking_count_estimate', note: 'This is booked-passenger data, not a verified onboard passenger count.' });
}));

app.post('/api/assistant', asyncHandler(async (req, res) => {
  const { messages = [], language = 'en' } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) return res.status(400).json({ error: 'Messages are required.' });
  if (!process.env.GEMINI_API_KEY) return res.json({ answer: 'The transit assistant is not configured yet. Please add GEMINI_API_KEY to the backend .env file. You can still browse routes, schedules and tickets.' });
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const transcript = messages.slice(-12).map((m: any) => `${m.role === 'assistant' ? 'Assistant' : 'Passenger'}: ${String(m.content || '').slice(0, 1500)}`).join('\n');
  const routeSummary = ROUTES.map(r => `${r.number}: ${r.name}; stops: ${r.stopIds.map(id => STOPS[id]?.name || id).join(' -> ')}`).join('\n');
  const result = await ai.models.generateContent({ model: process.env.GEMINI_MODEL || 'gemini-2.5-flash', contents: `You are CrowdTransit, a helpful bus travel assistant. Reply in language code ${language}. Use only the sample route information below. Do not invent live bus locations, verified schedules, fares or availability. If unknown, say so.\nROUTES:\n${routeSummary}\nCONVERSATION:\n${transcript}` });
  res.json({ answer: result.text || 'Sorry, I could not generate an answer right now.' });
}));

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

async function start() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');
  await seedTransitData();
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'dist', 'index.html')));
  }
  app.listen(PORT, () => console.log(`CrowdTransit running at http://localhost:${PORT}`));
}

start().catch(err => { console.error('Failed to start CrowdTransit:', err); process.exit(1); });
