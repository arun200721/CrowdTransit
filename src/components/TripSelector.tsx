import React from 'react';
import {
  TransitRoute,
  TripSchedule,
  Stop,
  AggregatedTripLocation,
} from '../data/transitData.ts';
import { Language, TRANSLATIONS } from '../data/translations.ts';
import {
  Bus,
  Clock,
  Users,
  MapPin,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  Radio,
  ArrowRight,
} from 'lucide-react';

interface TripSelectorProps {
  language: Language;
  routes: TransitRoute[];
  trips: TripSchedule[];
  stops: Record<string, Stop>;
  selectedTripId: string;
  onSelectTrip: (tripId: string) => void;
  liveLocation: AggregatedTripLocation | null;
  onOpenShareModal: () => void;
}

export const TripSelector: React.FC<TripSelectorProps> = ({
  language,
  routes,
  trips,
  stops,
  selectedTripId,
  onSelectTrip,
  liveLocation,
  onOpenShareModal,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const currentTrip = trips.find((t) => t.tripId === selectedTripId) || trips[0];
  const currentRoute = routes.find((r) => r.id === currentTrip?.routeId);

  const isLive =
    liveLocation?.status === 'live' &&
    liveLocation.position &&
    (liveLocation.ageSeconds === undefined || liveLocation.ageSeconds <= 30);

  const getStopName = (stopId: string) => {
    const s = stops[stopId];
    if (!s) return stopId;
    return s.names?.[language] || s.name;
  };

  const getRouteName = (route: TransitRoute | undefined) => {
    if (!route) return '';
    return route.names?.[language] || route.name;
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5">
      {/* Active Trip Header */}
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="text-xs font-bold px-2 py-0.5 rounded text-white"
              style={{ backgroundColor: currentRoute?.color || '#059669' }}
            >
              Route {currentRoute?.number}
            </span>
            <span className="text-xs font-mono font-semibold text-slate-500">
              {currentTrip?.tripId}
            </span>
          </div>

          <span className="text-xs font-medium text-slate-500">
            {currentTrip?.departureTime} {t.departure}
          </span>
        </div>

        <h3 className="text-base font-bold text-slate-900 mt-1">
          {getRouteName(currentRoute)}
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">{currentRoute?.via}</p>
      </div>

      {/* Live Crowdsourced Status Card */}
      <div
        className={`p-3.5 rounded-lg border text-xs ${
          isLive
            ? liveLocation?.crowdsourceConfidence === 'single_rider'
              ? 'bg-amber-50/70 border-amber-200 text-slate-800'
              : 'bg-emerald-50/70 border-emerald-200 text-slate-800'
            : 'bg-slate-50 border-slate-200 text-slate-700'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 font-semibold">
            <span
              className={`w-2 h-2 rounded-full ${
                isLive
                  ? liveLocation?.crowdsourceConfidence === 'single_rider'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-emerald-500 animate-pulse'
                  : 'bg-slate-400'
              }`}
            ></span>
            <span>
              {isLive
                ? liveLocation?.crowdsourceConfidence === 'single_rider'
                  ? 'Crowdsourced Estimate · 1 Rider'
                  : 'Crowdsourced Estimate · Consensus'
                : t.liveUnavailable}
            </span>
          </div>

          {currentTrip?.busRegNo && (
            <span className="text-[10px] font-mono text-slate-600 bg-white/70 border border-slate-200 px-1.5 py-0.5 rounded">
              {currentTrip.busRegNo}
            </span>
          )}
        </div>

        {isLive ? (
          <div className="space-y-1.5 text-[11px] text-slate-600">
            <div className="flex items-center justify-between">
              <span>{t.activeBroadcasters}</span>
              <span className="font-semibold text-slate-900">
                {liveLocation?.activeRiderReports} {t.reporting}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>{t.gpsEstimateFresh}</span>
              <span className="font-semibold text-slate-900">
                {liveLocation?.ageSeconds ?? 0}s ago
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>{t.estimatedAccuracy}</span>
              <span className="font-semibold text-slate-900">
                ±{liveLocation?.accuracyM || 10}m
              </span>
            </div>
          </div>
        ) : (
          <div className="text-[11px] text-slate-600 space-y-1">
            <p>
              {t.noReports30s} for departure <strong>{currentTrip?.tripId}</strong>.
            </p>
            <p className="text-slate-500">
              Marker is suppressed to prevent showing inaccurate live positions.
            </p>
          </div>
        )}

        <div className="mt-3 pt-2 border-t border-slate-200/80 flex items-center justify-between">
          <button
            onClick={onOpenShareModal}
            className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
          >
            <Radio className="w-3 h-3 text-emerald-600" />
            <span>{t.onThisBusShare}</span>
          </button>
        </div>
      </div>

      {/* Trip Switcher Dropdown */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          {t.switchTrip}
        </label>
        <select
          value={selectedTripId}
          onChange={(e) => onSelectTrip(e.target.value)}
          className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          {trips.map((tr) => {
            const r = routes.find((route) => route.id === tr.routeId);
            return (
              <option key={tr.tripId} value={tr.tripId}>
                Route {r?.number || ''} · {tr.departureTime} ({tr.tripId})
              </option>
            );
          })}
        </select>
      </div>

      {/* Stop Sequence Timeline */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            {t.routeStops} ({currentRoute?.stopIds.length || 0})
          </span>
          <span className="text-[11px] text-slate-500">
            {getStopName(currentRoute?.stopIds[0] || '')} → {getStopName(currentRoute?.stopIds[(currentRoute?.stopIds.length || 1) - 1] || '')}
          </span>
        </div>

        <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
          {currentRoute?.stopIds.map((stopId, idx) => {
            const stop = stops[stopId];
            if (!stop) return null;
            const isFirst = idx === 0;
            const isLast = idx === (currentRoute.stopIds.length - 1);

            return (
              <div key={stopId} className="relative group">
                {/* Dot */}
                <div
                  className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 bg-white flex items-center justify-center transition-transform group-hover:scale-110 ${
                    isFirst || isLast
                      ? 'border-emerald-600 bg-emerald-50'
                      : 'border-slate-400'
                  }`}
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${
                      isFirst || isLast ? 'bg-emerald-600' : 'bg-slate-400'
                    }`}
                  />
                </div>

                <div className="text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">
                      {getStopName(stopId)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Stop {idx + 1}
                    </span>
                  </div>
                  {language !== 'en' && (
                    <div className="text-[11px] text-slate-400">{stop.name}</div>
                  )}
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {stop.landmark}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
