import React, { useState, useMemo } from 'react';
import {
  TransitRoute,
  TripSchedule,
  Stop,
  AggregatedTripLocation,
} from '../data/transitData.ts';
import { Language, TRANSLATIONS } from '../data/translations.ts';
import {
  findAvailableBuses,
  calculateTransitDistanceKm,
  AvailableBusOption,
  TransitSearchResult,
} from '../utils/distance.ts';
import {
  Calendar,
  Clock,
  ArrowRight,
  Radio,
  MapPin,
  CheckCircle,
  Ticket,
  Navigation,
  ArrowRightLeft,
  Sparkles,
  Layers,
  Filter,
} from 'lucide-react';

interface ScheduleListProps {
  language: Language;
  routes: TransitRoute[];
  trips: TripSchedule[];
  stops: Record<string, Stop>;
  selectedTripId: string;
  liveLocation?: AggregatedTripLocation | null;
  onSelectTrip: (tripId: string) => void;
  onTrackTrip: (tripId: string) => void;
  onShareForTrip: (tripId: string) => void;
  onBookForTrip?: (tripId: string, originId?: string, destId?: string) => void;
}

export const ScheduleList: React.FC<ScheduleListProps> = ({
  language,
  routes,
  trips,
  stops,
  selectedTripId,
  liveLocation,
  onSelectTrip,
  onTrackTrip,
  onShareForTrip,
  onBookForTrip,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  // View Mode: 'planner' (find buses by destination with distance) vs 'all' (browse all route departures)
  const [viewMode, setViewMode] = useState<'planner' | 'all'>('planner');
  const [selectedRouteFilter, setSelectedRouteFilter] = useState<string>('all');

  // Destination & Distance Planner states
  const [originStopId, setOriginStopId] = useState<string>('periyar');
  const [destStopId, setDestStopId] = useState<string>('mattuthavani');
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  const stopList = Object.values(stops);

  const getStopName = (stopId: string) => {
    const s = stops[stopId];
    if (!s) return stopId;
    return s.names?.[language] || s.name;
  };

  const getRouteName = (route: TransitRoute | undefined) => {
    if (!route) return '';
    return route.names?.[language] || route.name;
  };

  // GPS auto-locate
  const handleUseCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setGpsNotice('Geolocation not supported on this browser.');
      return;
    }
    setIsLocating(true);
    setGpsNotice(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        let closestStopId = 'periyar';
        let minDistance = Infinity;

        Object.values(stops).forEach((stop) => {
          const d = Math.hypot(stop.lat - latitude, stop.lng - longitude);
          if (d < minDistance) {
            minDistance = d;
            closestStopId = stop.id;
          }
        });

        setOriginStopId(closestStopId);
        setGpsNotice(`Nearest stop detected: ${getStopName(closestStopId)}`);
        setTimeout(() => setGpsNotice(null), 4000);
      },
      () => {
        setIsLocating(false);
        setGpsNotice('Unable to fetch GPS position.');
        setTimeout(() => setGpsNotice(null), 3000);
      },
      { timeout: 8000 }
    );
  };

  const handleSwapStops = () => {
    const temp = originStopId;
    setOriginStopId(destStopId);
    setDestStopId(temp);
  };

  // Search transit options for selected origin and destination
  const searchResult: TransitSearchResult | null = useMemo(() => {
    return findAvailableBuses(originStopId, destStopId, stops, routes, trips);
  }, [originStopId, destStopId, stops, routes, trips]);

  // Filtered trips for master timetable
  const filteredAllTrips =
    selectedRouteFilter === 'all'
      ? trips
      : trips.filter((tr) => tr.routeId === selectedRouteFilter);

  return (
    <div className="space-y-6">
      {/* Top Header & Mode Switcher */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              <span>Journey & Timetable Planner</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select your destination to calculate transit distance and view upcoming bus timings, or browse the complete city timetable.
            </p>
          </div>

          {/* Segmented Control to toggle between Destination Planner vs All Timetables */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            <button
              onClick={() => setViewMode('planner')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                viewMode === 'planner'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Find by Destination</span>
            </button>
            <button
              onClick={() => setViewMode('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                viewMode === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>All Route Timetables</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: DESTINATION & DISTANCE FINDER */}
      {viewMode === 'planner' && (
        <div className="space-y-6">
          {/* Origin & Destination Pickers */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              {/* Origin (5 cols) */}
              <div className="md:col-span-5 space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                    <span>Starting Bus Stop (Origin)</span>
                  </label>
                  <button
                    onClick={handleUseCurrentLocation}
                    disabled={isLocating}
                    className="text-[11px] text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1"
                  >
                    <Navigation className="w-3 h-3 text-emerald-600" />
                    <span>{isLocating ? 'Locating...' : 'My Location'}</span>
                  </button>
                </div>

                <select
                  value={originStopId}
                  onChange={(e) => setOriginStopId(e.target.value)}
                  className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {stopList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {getStopName(s.id)} ({s.landmark})
                    </option>
                  ))}
                </select>
              </div>

              {/* Swap Button (2 cols) */}
              <div className="md:col-span-2 flex justify-center py-1 md:py-0">
                <button
                  onClick={handleSwapStops}
                  title="Swap Origin and Destination"
                  className="p-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-300 shadow-2xs hover:scale-105 transition-all"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
              </div>

              {/* Destination (5 cols) */}
              <div className="md:col-span-5 space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600"></span>
                  <span>Destination Bus Stop</span>
                </label>

                <select
                  value={destStopId}
                  onChange={(e) => setDestStopId(e.target.value)}
                  className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {stopList.map((s) => (
                    <option key={s.id} value={s.id} disabled={s.id === originStopId}>
                      {getStopName(s.id)} ({s.landmark}) {s.id === originStopId ? '· (Same as origin)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {gpsNotice && (
              <div className="p-2 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
                {gpsNotice}
              </div>
            )}

            {/* Calculated Distance and Metrics Card */}
            {searchResult && originStopId !== destStopId && (
              <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 border border-slate-800 mt-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800">
                  <div className="pt-2 sm:pt-0 sm:px-3 first:px-0">
                    <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                      Transit Distance
                    </span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-2xl font-black text-emerald-400 font-mono">
                        {searchResult.distanceKm}
                      </span>
                      <span className="text-xs font-medium text-slate-300">km</span>
                    </div>
                    <span className="text-[10px] text-slate-500">Corridor road network</span>
                  </div>

                  <div className="pt-2 sm:pt-0 sm:px-3">
                    <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                      Est. Travel Time
                    </span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-2xl font-black text-white font-mono">
                        {searchResult.estimatedTimeMin}
                      </span>
                      <span className="text-xs font-medium text-slate-300">mins</span>
                    </div>
                    <span className="text-[10px] text-slate-500">Normal city traffic</span>
                  </div>

                  <div className="pt-2 sm:pt-0 sm:px-3">
                    <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                      Estimated Fare
                    </span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-2xl font-black text-amber-400 font-mono">
                        ₹{searchResult.directBuses.length > 0 ? searchResult.directBuses[0].fareEstimate : 15}
                      </span>
                      <span className="text-xs font-medium text-slate-300">/ adult</span>
                    </div>
                    <span className="text-[10px] text-slate-500">Government stage rate</span>
                  </div>

                  <div className="pt-2 sm:pt-0 sm:px-3">
                    <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                      Available Buses
                    </span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-2xl font-black text-emerald-400 font-mono">
                        {searchResult.directBuses.length}
                      </span>
                      <span className="text-xs font-medium text-slate-300">departures</span>
                    </div>
                    <span className="text-[10px] text-slate-500">
                      {searchResult.directBuses.length > 0 ? 'Direct buses available' : 'Transfer required'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Available Buses with Timings */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>Available Buses & Scheduled Timings</span>
              </h3>
              <span className="text-xs text-slate-500">
                {getStopName(originStopId)} → {getStopName(destStopId)}
              </span>
            </div>

            {originStopId === destStopId ? (
              <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-xs text-slate-500 shadow-xs">
                Please select different origin and destination stops above to see available buses.
              </div>
            ) : searchResult && searchResult.directBuses.length > 0 ? (
              <div className="space-y-3">
                {searchResult.directBuses.map((busOpt) => {
                  return (
                    <div
                      key={busOpt.trip.tripId}
                      className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 p-4 transition-all shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="px-2.5 py-0.5 rounded text-xs font-extrabold text-white"
                            style={{ backgroundColor: busOpt.route.color }}
                          >
                            Route {busOpt.route.number}
                          </span>

                          {busOpt.isExpress && (
                            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded uppercase tracking-wide">
                              Express Direct
                            </span>
                          )}

                          <span className="font-mono text-xs font-bold text-slate-700">
                            {busOpt.trip.tripId}
                          </span>

                          {busOpt.trip.busRegNo && (
                            <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {busOpt.trip.busRegNo}
                            </span>
                          )}

                          <span className="text-[11px] text-slate-500">
                            Frequency: every {busOpt.route.frequencyMinutes} mins
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-medium block">
                              Departs Origin
                            </span>
                            <span className="font-bold text-slate-900 text-sm">
                              {busOpt.departureTime}
                            </span>
                          </div>

                          <ArrowRight className="w-4 h-4 text-slate-400 mt-2 shrink-0" />

                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-medium block">
                              Arrives Destination
                            </span>
                            <span className="font-bold text-slate-900 text-sm">
                              {busOpt.estimatedArrival}
                            </span>
                          </div>

                          <div className="hidden sm:block border-l border-slate-200 pl-4">
                            <span className="text-[10px] text-slate-400 uppercase font-medium block">
                              Duration
                            </span>
                            <span className="font-semibold text-emerald-700">
                              ~{busOpt.durationMinutes} mins
                            </span>
                          </div>

                          <div className="hidden sm:block border-l border-slate-200 pl-4">
                            <span className="text-[10px] text-slate-400 uppercase font-medium block">
                              Fare
                            </span>
                            <span className="font-bold text-slate-900">
                              ₹{busOpt.fareEstimate}
                            </span>
                          </div>
                        </div>

                        {busOpt.intermediateStops.length > 0 && (
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 flex-wrap pt-0.5">
                            <span className="font-medium text-slate-600">Via:</span>
                            {busOpt.intermediateStops.map((st, i) => (
                              <span key={st.id} className="inline-flex items-center gap-1">
                                <span>{getStopName(st.id)}</span>
                                {i < busOpt.intermediateStops.length - 1 && (
                                  <span className="text-slate-300">→</span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        <button
                          onClick={() => onTrackTrip(busOpt.trip.tripId)}
                          className="flex-1 sm:flex-none py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center justify-center gap-1.5"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Track Live</span>
                        </button>

                        {onBookForTrip && (
                          <button
                            onClick={() =>
                              onBookForTrip(
                                busOpt.trip.tripId,
                                originStopId,
                                destStopId
                              )
                            }
                            className="flex-1 sm:flex-none py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Ticket className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Book Ticket</span>
                          </button>
                        )}

                        <button
                          onClick={() => onShareForTrip(busOpt.trip.tripId)}
                          title="Share GPS for this trip"
                          className="py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs transition-colors"
                        >
                          <Radio className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : searchResult?.hasTransfer && searchResult.transferDetails ? (
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-5 space-y-4 text-slate-800">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-700" />
                  <span className="text-xs font-bold uppercase text-amber-900 tracking-wider">
                    Recommended 1-Transfer Journey
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-white p-3.5 rounded-lg border border-amber-200 space-y-1">
                    <span className="text-[10px] text-amber-800 uppercase font-bold block">
                      Leg 1: Board Route {searchResult.transferDetails.firstLeg.route.number}
                    </span>
                    <div className="font-semibold text-slate-900">
                      {getStopName(originStopId)} → {getStopName(searchResult.transferDetails.transferStop.id)}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Departs at <strong>{searchResult.transferDetails.firstLeg.departureTime}</strong> (~{searchResult.transferDetails.firstLeg.durationMinutes} mins)
                    </div>
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-amber-200 space-y-1">
                    <span className="text-[10px] text-amber-800 uppercase font-bold block">
                      Leg 2: Transfer to Route {searchResult.transferDetails.secondLeg.route.number}
                    </span>
                    <div className="font-semibold text-slate-900">
                      {getStopName(searchResult.transferDetails.transferStop.id)} → {getStopName(destStopId)}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Connects to <strong>{searchResult.transferDetails.secondLeg.departureTime}</strong> departure
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-amber-200 text-xs">
                  <div>
                    <span>Total Distance: <strong>{searchResult.transferDetails.totalDistanceKm} km</strong></span>
                    <span aria-hidden="true" className="mx-2">·</span>
                    <span>Total Time: <strong>~{searchResult.transferDetails.totalDurationMin} mins</strong></span>
                  </div>
                  <button
                    onClick={() => onTrackTrip(searchResult.transferDetails!.firstLeg.trip.tripId)}
                    className="py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-xs"
                  >
                    Track Leg 1 Bus
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center bg-white rounded-xl border border-slate-200 text-xs text-slate-500">
                No direct buses found connecting these two stops.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: ALL ROUTE MASTER TIMETABLES */}
      {viewMode === 'all' && (
        <div className="space-y-4">
          {/* Route Filter Buttons */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3 shadow-xs">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Filter by Route:
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                onClick={() => setSelectedRouteFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  selectedRouteFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                All Routes
              </button>
              {routes.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelectedRouteFilter(r.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    selectedRouteFilter === r.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Route {r.number}
                </button>
              ))}
            </div>
          </div>

          {/* Master Departure Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAllTrips.map((trip) => {
              const route = routes.find((r) => r.id === trip.routeId);
              const isSelected = trip.tripId === selectedTripId;

              return (
                <div
                  key={trip.tripId}
                  className={`bg-white rounded-xl border transition-all p-4 shadow-sm flex flex-col justify-between ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded text-xs font-bold text-white"
                          style={{ backgroundColor: route?.color || '#059669' }}
                        >
                          Route {route?.number}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-800">
                          {trip.tripId}
                        </span>
                      </div>

                      <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        Departs {trip.departureTime}
                      </span>
                    </div>

                    <div className="mt-2.5">
                      <h3 className="text-sm font-bold text-slate-900">
                        {getRouteName(route)}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {route?.via}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                      <span>Est. Arrival: {trip.estimatedArrival}</span>
                      <span aria-hidden="true">·</span>
                      <span>Bus: {trip.busRegNo || 'TN Regular'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{trip.initialStatus}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100">
                    <button
                      onClick={() => onTrackTrip(trip.tripId)}
                      className="flex-1 py-2 px-3 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Track on Map</span>
                    </button>

                    {onBookForTrip && (
                      <button
                        onClick={() => onBookForTrip(trip.tripId)}
                        className="py-2 px-3 text-xs font-semibold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors flex items-center gap-1.5"
                      >
                        <Ticket className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Book Ticket</span>
                      </button>
                    )}

                    <button
                      onClick={() => onShareForTrip(trip.tripId)}
                      title="Share GPS for this trip"
                      className="py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs transition-colors"
                    >
                      <Radio className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
