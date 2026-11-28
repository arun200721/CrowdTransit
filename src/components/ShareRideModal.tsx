import React, { useState, useEffect } from 'react';
import {
  X,
  Radio,
  ShieldCheck,
  MapPin,
  Compass,
  AlertCircle,
  CheckCircle2,
  StopCircle,
  HelpCircle,
  Activity,
  Navigation,
} from 'lucide-react';
import { TransitRoute, TripSchedule, Stop } from '../data/transitData.ts';
import { Language, TRANSLATIONS } from '../data/translations.ts';

interface ShareRideModalProps {
  language: Language;
  isOpen: boolean;
  onClose: () => void;
  routes: TransitRoute[];
  trips: TripSchedule[];
  stops: Record<string, Stop>;
  selectedTripId: string;
  onTripSelect: (tripId: string) => void;
  isSharing: boolean;
  activeSharingId: string | null;
  onStartSharing: (config: {
    tripId: string;
    routeId: string;
    fromStopId: string;
    toStopId: string;
    useSimulation?: boolean;
  }) => void;
  onStopSharing: () => void;
  sharingStats: {
    pingsSent: number;
    lastPingTime: Date | null;
    currentCoords: { lat: number; lng: number; accuracyM: number } | null;
    error: string | null;
    isSimulating: boolean;
  };
}

export const ShareRideModal: React.FC<ShareRideModalProps> = ({
  language,
  isOpen,
  onClose,
  routes,
  trips,
  stops,
  selectedTripId,
  onTripSelect,
  isSharing,
  activeSharingId,
  onStartSharing,
  onStopSharing,
  sharingStats,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [selectedRouteId, setSelectedRouteId] = useState<string>('route-77');
  const [currentTripId, setCurrentTripId] = useState<string>(selectedTripId || 'trip-77-0830');
  const [fromStopId, setFromStopId] = useState<string>('periyar');
  const [toStopId, setToStopId] = useState<string>('mattuthavani');
  const [hasConsented, setHasConsented] = useState<boolean>(false);
  const [useSimulationMode, setUseSimulationMode] = useState<boolean>(false);

  // Sync internal state with external selected trip
  useEffect(() => {
    if (selectedTripId) {
      setCurrentTripId(selectedTripId);
      const trip = trips.find((tr) => tr.tripId === selectedTripId);
      if (trip) {
        setSelectedRouteId(trip.routeId);
        const route = routes.find((r) => r.id === trip.routeId);
        if (route && route.stopIds.length >= 2) {
          setFromStopId(route.stopIds[0]);
          setToStopId(route.stopIds[route.stopIds.length - 1]);
        }
      }
    }
  }, [selectedTripId, trips, routes]);

  // When route changes, update available trips and stops
  const handleRouteChange = (newRouteId: string) => {
    setSelectedRouteId(newRouteId);
    const matchingTrips = trips.filter((tr) => tr.routeId === newRouteId);
    if (matchingTrips.length > 0) {
      setCurrentTripId(matchingTrips[0].tripId);
      onTripSelect(matchingTrips[0].tripId);
    }
    const route = routes.find((r) => r.id === newRouteId);
    if (route && route.stopIds.length >= 2) {
      setFromStopId(route.stopIds[0]);
      setToStopId(route.stopIds[route.stopIds.length - 1]);
    }
  };

  const handleTripChange = (newTripId: string) => {
    setCurrentTripId(newTripId);
    onTripSelect(newTripId);
    const trip = trips.find((tr) => tr.tripId === newTripId);
    if (trip && trip.routeId !== selectedRouteId) {
      setSelectedRouteId(trip.routeId);
    }
  };

  const currentRoute = routes.find((r) => r.id === selectedRouteId);
  const availableTrips = trips.filter((tr) => tr.routeId === selectedRouteId);

  const getStopName = (stopId: string) => {
    const s = stops[stopId];
    if (!s) return stopId;
    return s.names?.[language] || s.name;
  };

  const getRouteName = (route: TransitRoute | undefined) => {
    if (!route) return '';
    return route.names?.[language] || route.name;
  };

  const handleStart = () => {
    if (!hasConsented) return;
    onStartSharing({
      tripId: currentTripId,
      routeId: selectedRouteId,
      fromStopId,
      toStopId,
      useSimulation: useSimulationMode,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              isSharing
                ? 'bg-amber-100 text-amber-700 ring-4 ring-amber-50'
                : 'bg-emerald-100 text-emerald-700 ring-4 ring-emerald-50'
            }`}
          >
            <Radio className={`w-6 h-6 ${isSharing ? 'animate-spin' : ''}`} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              {isSharing ? t.shareModalActiveTitle : t.shareModalTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {t.shareModalSubtitle}
            </p>
          </div>
        </div>

        {/* ACTIVE SHARING STATE */}
        {isSharing ? (
          <div className="space-y-4">
            <div className="bg-emerald-50/80 border border-emerald-200 p-4 rounded-xl text-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
                    {t.broadcastingEvery}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                  ID: {activeSharingId}
                </span>
              </div>

              {/* Location Being Shared Display (No measurements) */}
              <div className="bg-white/90 p-3.5 rounded-xl border border-emerald-100 space-y-2.5">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
                      {t.sharedLocationDisplay || 'Location being shared:'}
                    </span>
                    <span className="font-bold text-slate-900 text-sm">
                      {getStopName(fromStopId)} ➔ {getStopName(toStopId)}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-1">
                  <span className="font-medium text-slate-700">
                    Route {currentRoute?.number}: {getRouteName(currentRoute)}
                  </span>
                  <span className="font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-semibold">
                    Trip {currentTripId}
                  </span>
                </div>

                {/* Display current active transit section */}
                <div className="p-2.5 bg-emerald-50/60 rounded-lg text-xs text-emerald-900 flex items-center gap-2">
                  <Navigation className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    {t.sharingLocationAt || 'Sharing bus location at'} <strong>{getStopName(fromStopId)}</strong> corridor for waiting passengers.
                  </span>
                </div>
              </div>

              {sharingStats.error && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{sharingStats.error}</span>
                </div>
              )}

              <div className="text-[11px] text-emerald-800 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  Anonymous broadcast active · Live bus location visible to commuters on map
                </span>
              </div>
            </div>

            {/* Stop Sharing Button */}
            <button
              onClick={onStopSharing}
              className="w-full py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
            >
              <StopCircle className="w-4 h-4" />
              <span>{t.stopSharingBtn}</span>
            </button>
            <p className="text-[11px] text-center text-slate-500">
              {t.stopSharingHint}
            </p>
          </div>
        ) : (
          /* OPT-IN & SETUP STATE */
          <div className="space-y-4">
            {/* Clear Explanation */}
            <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs text-slate-600 leading-relaxed space-y-2">
              <div className="flex items-start gap-2 text-slate-900 font-semibold">
                <HelpCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{t.howItWorksTitle}</span>
              </div>
              <p>
                {t.howItWorksDesc}
              </p>
              <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{t.privacyNote}</span>
              </div>
            </div>

            {/* Select Route */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.step1Route}
              </label>
              <select
                value={selectedRouteId}
                onChange={(e) => handleRouteChange(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    Route {r.number}: {getRouteName(r)}
                  </option>
                ))}
              </select>
            </div>

            {/* Select Stable Departure Trip ID */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  {t.step2Trip}
                </label>
                <span className="text-[10px] text-slate-400">{t.step2TripHint}</span>
              </div>
              <select
                value={currentTripId}
                onChange={(e) => handleTripChange(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              >
                {availableTrips.map((tr) => (
                  <option key={tr.tripId} value={tr.tripId}>
                    {tr.tripId} ({tr.departureTime} departure · {tr.direction} {tr.busRegNo ? `· ${tr.busRegNo}` : ''})
                  </option>
                ))}
              </select>
            </div>

            {/* Boarding and Destination Stops */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.boardingStop}
                </label>
                <select
                  value={fromStopId}
                  onChange={(e) => setFromStopId(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {currentRoute?.stopIds.map((id) => (
                    <option key={id} value={id}>
                      {getStopName(id)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.destinationStop}
                </label>
                <select
                  value={toStopId}
                  onChange={(e) => setToStopId(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {currentRoute?.stopIds.map((id) => (
                    <option key={id} value={id}>
                      {getStopName(id)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Testing / Desktop Simulator Option */}
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <div>
                  <span className="font-semibold text-slate-800">{t.simulateCheckbox}</span>
                  <span className="block text-[11px] text-slate-500">
                    {t.simulateDesc}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={useSimulationMode}
                  onChange={(e) => setUseSimulationMode(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                />
              </label>
            </div>

            {/* Consent Checkbox */}
            <div className="pt-2 border-t border-slate-100">
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hasConsented}
                  onChange={(e) => setHasConsented(e.target.checked)}
                  className="w-4 h-4 mt-0.5 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                />
                <span className="leading-snug">
                  {t.consentLabel}
                </span>
              </label>
            </div>

            {/* Start Sharing Action Button */}
            <button
              disabled={!hasConsented}
              onClick={handleStart}
              className={`w-full py-3 px-4 font-semibold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 ${
                hasConsented
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>{t.startSharingBtn}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
