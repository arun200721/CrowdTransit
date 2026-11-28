import React, { useState, useEffect } from 'react';
import {
  TransitRoute,
  TripSchedule,
  Stop,
  BusTicket,
} from '../data/transitData.ts';
import { Language, TRANSLATIONS } from '../data/translations.ts';
import {
  Ticket,
  QrCode,
  CreditCard,
  Smartphone,
  Banknote,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  User,
  Users,
  Download,
  Check,
  RotateCw,
  Sparkles,
} from 'lucide-react';

interface TicketBookingProps {
  language: Language;
  routes: TransitRoute[];
  trips: TripSchedule[];
  stops: Record<string, Stop>;
  selectedTripId: string;
  initialOriginStopId?: string;
  initialDestStopId?: string;
  initialTripId?: string;
  onSelectTrip: (tripId: string) => void;
  onNavigateToMap: (tripId: string) => void;
}

export const TicketBooking: React.FC<TicketBookingProps> = ({
  language,
  routes,
  trips,
  stops,
  selectedTripId,
  initialOriginStopId,
  initialDestStopId,
  initialTripId,
  onSelectTrip,
  onNavigateToMap,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const [activeSubTab, setActiveSubTab] = useState<'book' | 'my-tickets'>('book');
  const [selectedRouteId, setSelectedRouteId] = useState<string>('route-77');
  const [tripId, setTripId] = useState<string>(initialTripId || selectedTripId || 'trip-77-0830');
  const [originStopId, setOriginStopId] = useState<string>(initialOriginStopId || 'periyar');
  const [destStopId, setDestStopId] = useState<string>(initialDestStopId || 'mattuthavani');

  // Sync when initial props change
  useEffect(() => {
    if (initialTripId) {
      setTripId(initialTripId);
      const matchedTrip = trips.find((t) => t.tripId === initialTripId);
      if (matchedTrip) setSelectedRouteId(matchedTrip.routeId);
    }
    if (initialOriginStopId) setOriginStopId(initialOriginStopId);
    if (initialDestStopId) setDestStopId(initialDestStopId);
  }, [initialTripId, initialOriginStopId, initialDestStopId, trips]);
  const [adults, setAdults] = useState<number>(1);
  const [children, setChildren] = useState<number>(0);
  const [seniors, setSeniors] = useState<number>(0);
  const [reserveSeniorSeat, setReserveSeniorSeat] = useState<boolean>(true);
  const [seniorSeatNumbers, setSeniorSeatNumbers] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'cash'>('upi');

  // Keep senior citizen reserved seats in sync
  useEffect(() => {
    if (seniors > 0) {
      setReserveSeniorSeat(true);
      const seats = Array.from({ length: seniors }, (_, i) => `SC-${i + 1} (Front Row)`);
      setSeniorSeatNumbers(seats);
    } else {
      setSeniorSeatNumbers([]);
    }
  }, [seniors]);

  const [tickets, setTickets] = useState<BusTicket[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [justBookedTicket, setJustBookedTicket] = useState<BusTicket | null>(null);
  const [validationMsg, setValidationMsg] = useState<{ id: string; msg: string; valid: boolean } | null>(null);
  const [currentTimeSec, setCurrentTimeSec] = useState<string>('');

  // Live anti-screenshot clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeSec(now.toLocaleTimeString());
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch tickets on load
  const loadTickets = async () => {
    try {
      const res = await fetch('/api/tickets');
      if (res.ok) {
        const data = await res.json();
        if (data.tickets) {
          setTickets(data.tickets);
        }
      }
    } catch (err) {
      console.warn('Failed to load tickets:', err);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  // Sync route stops
  useEffect(() => {
    const route = routes.find((r) => r.id === selectedRouteId);
    if (route && route.stopIds.length >= 2) {
      if (!route.stopIds.includes(originStopId)) {
        setOriginStopId(route.stopIds[0]);
      }
      if (!route.stopIds.includes(destStopId) || destStopId === originStopId) {
        setDestStopId(route.stopIds[route.stopIds.length - 1]);
      }
    }
  }, [selectedRouteId, routes]);

  const currentRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];
  const availableTrips = trips.filter((t) => t.routeId === selectedRouteId);

  // Compute stages & fare
  const originIdx = currentRoute.stopIds.indexOf(originStopId);
  const destIdx = currentRoute.stopIds.indexOf(destStopId);
  const stageCount = Math.max(1, Math.abs(destIdx - originIdx));
  const singleAdultFare = Math.min(25, Math.max(8, 8 + stageCount * 3));
  const totalFare = Math.round(
    adults * singleAdultFare +
    children * (singleAdultFare * 0.5) +
    seniors * (singleAdultFare * 0.75)
  );
  const totalPassengers = adults + children + seniors;

  const handleBookTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalPassengers <= 0) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId,
          routeId: selectedRouteId,
          originStopId,
          destStopId,
          adults,
          children,
          seniors,
          paymentMethod,
          seniorSeatReserved: Boolean(reserveSeniorSeat && seniors > 0),
          seniorSeatNumbers: reserveSeniorSeat && seniors > 0 ? seniorSeatNumbers : [],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.ticket) {
          setJustBookedTicket(data.ticket);
          setTickets((prev) => [data.ticket, ...prev]);
          setActiveSubTab('my-tickets');
        }
      }
    } catch (err) {
      console.error('Error booking ticket:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleValidateTicket = async (ticketId: string) => {
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/validate`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        setValidationMsg({
          id: ticketId,
          msg: data.message,
          valid: data.valid,
        });
        setTimeout(() => setValidationMsg(null), 4000);
      }
    } catch (err) {
      console.error('Validation check failed:', err);
    }
  };

  // Helper for localized stop name
  const getStopName = (stopId: string) => {
    const s = stops[stopId];
    if (!s) return stopId;
    return s.names?.[language] || s.name;
  };

  const getRouteName = (route: TransitRoute) => {
    return route.names?.[language] || route.name;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                {t.bookingTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t.bookingSubtitle}
              </p>
            </div>
          </div>

          {/* Sub-tabs: Book vs Active Tickets */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            <button
              onClick={() => setActiveSubTab('book')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                activeSubTab === 'book'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.bookNewTab}
            </button>
            <button
              onClick={() => setActiveSubTab('my-tickets')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                activeSubTab === 'my-tickets'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{t.myTicketsTab}</span>
              {tickets.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-bold">
                  {tickets.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* BOOK NEW TICKET TAB */}
      {activeSubTab === 'book' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Booking Form (8 cols) */}
          <form
            onSubmit={handleBookTicket}
            className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5"
          >
            {/* Step 1: Select Route */}
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                1. {t.step1Route}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {routes.map((r) => {
                  const isSelected = r.id === selectedRouteId;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setSelectedRouteId(r.id);
                        const match = trips.filter((t) => t.routeId === r.id);
                        if (match.length > 0) setTripId(match[0].tripId);
                      }}
                      className={`p-2.5 rounded-lg border text-left transition-all ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: r.color }}
                        ></span>
                        <span className="font-bold text-xs text-slate-900">
                          Route {r.number}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {getRouteName(r)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Trip Departure */}
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                2. {t.selectTrip}
              </label>
              <select
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-800 font-mono focus:ring-2 focus:ring-emerald-500"
              >
                {availableTrips.map((tr) => (
                  <option key={tr.tripId} value={tr.tripId}>
                    {tr.tripId} ({tr.departureTime} departure · {tr.direction} · {tr.busRegNo || 'TN Bus'})
                  </option>
                ))}
              </select>
            </div>

            {/* Step 3: Boarding & Alighting Stops */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                  {t.selectOrigin}
                </label>
                <select
                  value={originStopId}
                  onChange={(e) => setOriginStopId(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:ring-2 focus:ring-emerald-500"
                >
                  {currentRoute.stopIds.map((id) => (
                    <option key={id} value={id}>
                      {getStopName(id)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                  {t.selectDest}
                </label>
                <select
                  value={destStopId}
                  onChange={(e) => setDestStopId(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:ring-2 focus:ring-emerald-500"
                >
                  {currentRoute.stopIds.map((id) => (
                    <option key={id} value={id} disabled={id === originStopId}>
                      {getStopName(id)} {id === originStopId ? '(Same as origin)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Step 4: Passenger Details */}
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                3. {t.passengerDetails}
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Adults */}
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <span className="block text-xs font-semibold text-slate-800">
                      {t.adults}
                    </span>
                    <span className="text-[11px] text-slate-500">₹{singleAdultFare} each</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAdults(Math.max(1, adults - 1))}
                      className="w-7 h-7 rounded border border-slate-300 bg-white text-slate-700 flex items-center justify-center font-bold text-sm hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="w-5 text-center text-xs font-bold">{adults}</span>
                    <button
                      type="button"
                      onClick={() => setAdults(adults + 1)}
                      className="w-7 h-7 rounded border border-slate-300 bg-white text-slate-700 flex items-center justify-center font-bold text-sm hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Children */}
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <span className="block text-xs font-semibold text-slate-800">
                      {t.children}
                    </span>
                    <span className="text-[11px] text-slate-500">₹{Math.round(singleAdultFare * 0.5)} each</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setChildren(Math.max(0, children - 1))}
                      className="w-7 h-7 rounded border border-slate-300 bg-white text-slate-700 flex items-center justify-center font-bold text-sm hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="w-5 text-center text-xs font-bold">{children}</span>
                    <button
                      type="button"
                      onClick={() => setChildren(children + 1)}
                      className="w-7 h-7 rounded border border-slate-300 bg-white text-slate-700 flex items-center justify-center font-bold text-sm hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Senior Citizen (Above 60) */}
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <span className="block text-xs font-semibold text-slate-800">
                      {t.seniorCitizenAbove60 || 'Senior Citizen (Above 60)'}
                    </span>
                    <span className="text-[11px] text-slate-500">₹{Math.round(singleAdultFare * 0.75)} each · Concession</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSeniors(Math.max(0, seniors - 1))}
                      className="w-7 h-7 rounded border border-slate-300 bg-white text-slate-700 flex items-center justify-center font-bold text-sm hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="w-5 text-center text-xs font-bold">{seniors}</span>
                    <button
                      type="button"
                      onClick={() => setSeniors(seniors + 1)}
                      className="w-7 h-7 rounded border border-slate-300 bg-white text-slate-700 flex items-center justify-center font-bold text-sm hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Dedicated Senior Citizen Priority Seat Reservation in Bus */}
              {seniors > 0 && (
                <div className="mt-3 p-3.5 bg-amber-50/90 border border-amber-300/80 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={reserveSeniorSeat}
                        onChange={(e) => setReserveSeniorSeat(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded border-amber-300 focus:ring-emerald-500"
                      />
                      <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-amber-700" />
                        {t.reserveSeniorSeat || 'Reserve Priority Seat for Senior Citizen in Bus'}
                      </span>
                    </label>
                    <span className="text-[10px] font-bold bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Age 60+ Priority
                    </span>
                  </div>

                  {reserveSeniorSeat && (
                    <div className="space-y-2 pt-1 text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-slate-600 text-[11px] font-medium">Reserved Bus Seat(s):</span>
                        {seniorSeatNumbers.map((seat) => (
                          <span
                            key={seat}
                            className="bg-white border border-amber-400 font-bold text-amber-900 text-[11px] px-2.5 py-1 rounded shadow-2xs flex items-center gap-1"
                          >
                            <span>💺</span>
                            <span>{seat}</span>
                          </span>
                        ))}
                      </div>
                      <p className="text-[11px] text-amber-900/80 leading-relaxed">
                        {t.seniorSeatNotice || 'Designated priority front-row seat reserved under TN Senior Transit rules.'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 5: Payment Method */}
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                4. {t.paymentMethod}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi')}
                  className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-all ${
                    paymentMethod === 'upi'
                      ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-semibold text-xs text-slate-900 block">{t.payUpi}</span>
                    <span className="text-[10px] text-slate-500">Instant QR</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-all ${
                    paymentMethod === 'card'
                      ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-semibold text-xs text-slate-900 block">{t.payCard}</span>
                    <span className="text-[10px] text-slate-500">Tap & Pay</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-all ${
                    paymentMethod === 'cash'
                      ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Banknote className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-semibold text-xs text-slate-900 block">{t.payCash}</span>
                    <span className="text-[10px] text-slate-500">Pay on bus</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Submit Action */}
            <button
              type="submit"
              disabled={isSubmitting || totalPassengers <= 0}
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" />
                  <span>Processing Payment & Generating Ticket...</span>
                </>
              ) : (
                <>
                  <Ticket className="w-4 h-4" />
                  <span>{t.confirmAndPay} (₹{totalFare})</span>
                </>
              )}
            </button>
          </form>

          {/* Fare Summary & Trip Preview (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>{t.fareSummary}</span>
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Selected Route:</span>
                  <span className="font-semibold text-slate-900">Route {currentRoute.number}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Stage Count:</span>
                  <span className="font-medium text-slate-800">{stageCount} transit stages</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>{t.totalPassengers}:</span>
                  <span className="font-medium text-slate-800">{totalPassengers} rider(s)</span>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-900">{t.totalFare}:</span>
                  <span className="text-lg font-extrabold text-emerald-600">₹{totalFare}</span>
                </div>

                {seniors > 0 && reserveSeniorSeat && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-950 space-y-1">
                    <div className="font-bold flex items-center gap-1 text-amber-900">
                      <span>💺 {t.reservedSeniorSeatBadge || 'Senior Citizen Reserved Seat'}</span>
                    </div>
                    <p>
                      {seniorSeatNumbers.join(', ')} assigned in front-row priority section.
                    </p>
                  </div>
                )}
              </div>

              <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-lg text-[11px] text-slate-700 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Government Bus Stage Fare Rules</span>
                </div>
                <p>
                  Includes transit safety surcharge and automated stage calculation for Madurai Urban Transport.
                </p>
              </div>
            </div>

            {/* Quick Live Tracking shortcut */}
            <div className="bg-slate-900 text-white rounded-xl p-4 border border-slate-800 space-y-2 text-xs">
              <span className="font-bold text-emerald-400 block">Want to track this bus first?</span>
              <p className="text-slate-300 text-[11px]">
                Check real-time crowdsourced GPS coordinates shared by passengers on trip {tripId}.
              </p>
              <button
                type="button"
                onClick={() => onNavigateToMap(tripId)}
                className="w-full mt-2 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <span>{t.trackOnMap}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MY ACTIVE TICKETS TAB */}
      {activeSubTab === 'my-tickets' && (
        <div className="space-y-6">
          {tickets.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <Ticket className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700">{t.noActiveTickets}</p>
              <button
                onClick={() => setActiveSubTab('book')}
                className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-500 transition-colors"
              >
                {t.bookNewTab}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {tickets.map((ticket) => {
                const isValid = new Date(ticket.validUntil).getTime() > Date.now();
                const route = routes.find((r) => r.id === ticket.routeId);

                return (
                  <div
                    key={ticket.ticketId}
                    className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden relative flex flex-col justify-between"
                  >
                    {/* Official Transit Header with Dynamic Live Anti-Screenshot Ribbon */}
                    <div className="bg-slate-900 text-white p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="px-2 py-0.5 rounded text-xs font-bold text-white"
                            style={{ backgroundColor: route?.color || '#059669' }}
                          >
                            Route {ticket.routeNumber}
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-400">
                            {ticket.ticketId}
                          </span>
                        </div>

                        {/* Status Badge */}
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isValid ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
                            }`}
                          ></span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-200">
                            {isValid ? t.activeStatus : t.expiredStatus}
                          </span>
                        </div>
                      </div>

                      {/* Anti-screenshot live verification watermark */}
                      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 bg-slate-800/80 px-2 py-1 rounded">
                        <span>LIVE CONDUCTOR WATERMARK:</span>
                        <span className="font-mono font-bold text-amber-400 tracking-wider">
                          {currentTimeSec}
                        </span>
                      </div>
                    </div>

                    {/* Ticket Body */}
                    <div className="p-5 space-y-4">
                      {/* Journey Route */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                          <span>{getStopName(ticket.originStopId)}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{getStopName(ticket.destStopId)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                          <span>Trip: {ticket.tripId}</span>
                          <span aria-hidden="true">·</span>
                          <span>Bus: {ticket.busRegNo || 'TN 58 N 2489'}</span>
                        </div>
                      </div>

                      {/* QR Code and Validation Section */}
                      <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        {/* Authentic SVG QR Code representation */}
                        <div className="w-24 h-24 bg-white p-1.5 rounded-lg border border-slate-200 shrink-0 flex items-center justify-center shadow-xs">
                          <svg className="w-full h-full text-slate-900" viewBox="0 0 100 100">
                            {/* Pattern corners */}
                            <rect x="5" y="5" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="5" />
                            <rect x="12" y="12" width="14" height="14" fill="currentColor" />
                            <rect x="67" y="5" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="5" />
                            <rect x="74" y="12" width="14" height="14" fill="currentColor" />
                            <rect x="5" y="67" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="5" />
                            <rect x="12" y="74" width="14" height="14" fill="currentColor" />
                            {/* Data matrix dots */}
                            <circle cx="42" cy="18" r="4" fill="currentColor" />
                            <circle cx="52" cy="18" r="4" fill="currentColor" />
                            <circle cx="48" cy="28" r="4" fill="currentColor" />
                            <circle cx="48" cy="48" r="6" fill="#059669" />
                            <circle cx="18" cy="48" r="4" fill="currentColor" />
                            <circle cx="28" cy="48" r="4" fill="currentColor" />
                            <circle cx="78" cy="48" r="4" fill="currentColor" />
                            <circle cx="88" cy="48" r="4" fill="currentColor" />
                            <circle cx="42" cy="78" r="4" fill="currentColor" />
                            <circle cx="58" cy="78" r="4" fill="currentColor" />
                            <circle cx="78" cy="78" r="4" fill="currentColor" />
                            <circle cx="88" cy="88" r="4" fill="currentColor" />
                          </svg>
                        </div>

                        <div className="text-xs space-y-1 flex-1">
                          <div className="flex items-center justify-between text-slate-600">
                            <span>{t.totalPassengers}:</span>
                            <span className="font-bold text-slate-900">{ticket.totalPassengers}</span>
                          </div>
                          <div className="flex items-center justify-between text-slate-600">
                            <span>Amount Paid:</span>
                            <span className="font-bold text-emerald-700">₹{ticket.totalFare} ({ticket.paymentMethod.toUpperCase()})</span>
                          </div>
                          <div className="flex items-center justify-between text-slate-600">
                            <span>Valid Until:</span>
                            <span className="font-mono text-slate-900">
                              {new Date(ticket.validUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Senior Citizen Seat Reservation Badge on Ticket */}
                      {ticket.seniorSeatReserved && (
                        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-start gap-2">
                          <span className="text-base leading-none">💺</span>
                          <div>
                            <span className="font-bold block text-amber-900">
                              {t.reservedSeniorSeatBadge || 'Senior Citizen Reserved Seat (Front Row)'}
                            </span>
                            <span className="text-[11px] text-amber-800">
                              Reserved: {ticket.seniorSeatNumbers?.join(', ') || 'SC-1 (Front Row Priority)'} · Dedicated front-row seating for senior passenger above 60.
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Notice */}
                      <p className="text-[11px] text-slate-500 leading-snug">
                        {t.conductorNotice}
                      </p>

                      {validationMsg && validationMsg.id === ticket.ticketId && (
                        <div className="p-2 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 flex items-center gap-1.5 animate-fadeIn">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{validationMsg.msg}</span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2">
                      <button
                        onClick={() => handleValidateTicket(ticket.ticketId)}
                        className="flex-1 py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Simulate Conductor Scan</span>
                      </button>

                      <button
                        onClick={() => window.print()}
                        className="p-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-xs transition-colors"
                        title={t.downloadTicket}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
