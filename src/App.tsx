import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ROUTES as DEFAULT_ROUTES,
  TRIPS as DEFAULT_TRIPS,
  STOPS as DEFAULT_STOPS,
  TransitRoute,
  TripSchedule,
  Stop,
  AggregatedTripLocation,
} from './data/transitData.ts';
import { Language, TRANSLATIONS } from './data/translations.ts';
import { Navbar } from './components/Navbar.tsx';
import { BusMap } from './components/BusMap.tsx';
import { TripSelector } from './components/TripSelector.tsx';
import { ScheduleList } from './components/ScheduleList.tsx';
import { TicketBooking } from './components/TicketBooking.tsx';
import { TransitChatbot } from './components/TransitChatbot.tsx';
import { ShareRideModal } from './components/ShareRideModal.tsx';
import {
  Radio,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  Bus,
  Sparkles,
  Ticket,
} from 'lucide-react';

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const [activeTab, setActiveTab] = useState<'map' | 'schedule' | 'tickets'>('map');
  const [routes, setRoutes] = useState<TransitRoute[]>(DEFAULT_ROUTES);
  const [trips, setTrips] = useState<TripSchedule[]>(DEFAULT_TRIPS);
  const [stops, setStops] = useState<Record<string, Stop>>(DEFAULT_STOPS);

  const [selectedTripId, setSelectedTripId] = useState<string>('trip-77-0830');
  const [liveLocation, setLiveLocation] = useState<AggregatedTripLocation | null>(null);
  const [isPolling, setIsPolling] = useState<boolean>(false);

  // Preselected ticket booking state
  const [bookingPreselect, setBookingPreselect] = useState<{
    tripId?: string;
    originId?: string;
    destId?: string;
  } | null>(null);

  // Passenger ride sharing state
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [activeSharingId, setActiveSharingId] = useState<string | null>(null);
  const [sharingConfig, setSharingConfig] = useState<{
    tripId: string;
    routeId: string;
    fromStopId: string;
    toStopId: string;
    useSimulation?: boolean;
  } | null>(null);

  const [sharingStats, setSharingStats] = useState<{
    pingsSent: number;
    lastPingTime: Date | null;
    currentCoords: { lat: number; lng: number; accuracyM: number } | null;
    error: string | null;
    isSimulating: boolean;
  }>({
    pingsSent: 0,
    lastPingTime: null,
    currentCoords: null,
    error: null,
    isSimulating: false,
  });

  // Watcher ID & interval references for clean teardown
  const watchIdRef = useRef<number | null>(null);
  const reportIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const latestPositionRef = useRef<{ lat: number; lng: number; accuracyM: number } | null>(null);

  // 1. Fetch initial transit metadata from backend (or fallback to local definitions)
  useEffect(() => {
    async function loadData() {
      try {
        const [rRes, tRes, sRes] = await Promise.all([
          fetch('/api/routes'),
          fetch('/api/trips'),
          fetch('/api/stops'),
        ]);

        if (rRes.ok) {
          const rData = await rRes.json();
          if (rData.routes) setRoutes(rData.routes);
        }
        if (tRes.ok) {
          const tData = await tRes.json();
          if (tData.trips) setTrips(tData.trips);
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          if (sData.stops) setStops(sData.stops);
        }
      } catch (err) {
        console.warn('Using local transit dataset as fallback:', err);
      }
    }
    loadData();
  }, []);

  // 2. Poll GET /api/trips/{tripId}/live-location every 10 seconds (Requirement 5)
  const fetchLiveLocation = useCallback(async (tripId: string) => {
    if (!tripId) return;
    setIsPolling(true);
    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}/live-location`);
      if (res.ok) {
        const data: AggregatedTripLocation = await res.json();
        setLiveLocation(data);
      }
    } catch (err) {
      console.warn('Error fetching live location:', err);
    } finally {
      setIsPolling(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveLocation(selectedTripId);

    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    pollIntervalRef.current = setInterval(() => {
      fetchLiveLocation(selectedTripId);
    }, 10000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [selectedTripId, fetchLiveLocation]);

  // 3. Passenger Location Sharing Implementation (Requirements 1, 2, 3, 6)
  const transmitReport = useCallback(
    async (
      sharingId: string,
      config: { tripId: string; routeId: string; fromStopId: string; toStopId: string },
      coords: { lat: number; lng: number; accuracyM: number }
    ) => {
      try {
        const payload = {
          consent: true,
          sharingId,
          routeId: config.routeId,
          fromStopId: config.fromStopId,
          toStopId: config.toStopId,
          tripId: config.tripId,
          lat: coords.lat,
          lng: coords.lng,
          accuracyM: coords.accuracyM,
        };

        const res = await fetch('/api/live-location/reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          setSharingStats((prev) => ({
            ...prev,
            pingsSent: prev.pingsSent + 1,
            lastPingTime: new Date(),
            currentCoords: coords,
            error: null,
          }));
          if (config.tripId === selectedTripId) {
            fetchLiveLocation(selectedTripId);
          }
        }
      } catch (err) {
        console.error('Failed to transmit location report:', err);
        setSharingStats((prev) => ({
          ...prev,
          error: 'Connection dropped. Retrying next cycle...',
        }));
      }
    },
    [selectedTripId, fetchLiveLocation]
  );

  const startSharing = (config: {
    tripId: string;
    routeId: string;
    fromStopId: string;
    toStopId: string;
    useSimulation?: boolean;
  }) => {
    const newSharingId = `share-${Math.random().toString(36).substring(2, 9)}`;
    setActiveSharingId(newSharingId);
    setSharingConfig(config);
    setIsSharing(true);
    setSharingStats({
      pingsSent: 0,
      lastPingTime: null,
      currentCoords: null,
      error: null,
      isSimulating: !!config.useSimulation,
    });

    setSelectedTripId(config.tripId);

    if (config.useSimulation) {
      const route = routes.find((r) => r.id === config.routeId) || routes[0];
      const stopList = route.stopIds.map((id) => stops[id]).filter(Boolean);
      let step = 0;

      const simTick = () => {
        if (stopList.length === 0) return;
        const currentStop = stopList[step % stopList.length];
        const nextStop = stopList[(step + 1) % stopList.length];
        const progress = (step % 4) / 4;
        const lat = currentStop.lat + (nextStop.lat - currentStop.lat) * progress;
        const lng = currentStop.lng + (nextStop.lng - currentStop.lng) * progress;
        const coords = { lat, lng, accuracyM: 10 + Math.random() * 5 };

        latestPositionRef.current = coords;
        transmitReport(newSharingId, config, coords);
        step++;
      };

      simTick();
      reportIntervalRef.current = setInterval(simTick, 10000);
    } else {
      if (!('geolocation' in navigator)) {
        setSharingStats((prev) => ({
          ...prev,
          error: 'Geolocation is not supported by this browser. Try simulation mode.',
        }));
        return;
      }

      const geoOptions: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 5000,
      };

      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const coords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyM: pos.coords.accuracy || 15,
          };
          latestPositionRef.current = coords;
          setSharingStats((prev) => ({ ...prev, currentCoords: coords, error: null }));
        },
        (err) => {
          console.warn('Geolocation watch error:', err);
          setSharingStats((prev) => ({
            ...prev,
            error: `${err.message}. Switch to simulation mode if on desktop.`,
          }));
        },
        geoOptions
      );

      reportIntervalRef.current = setInterval(() => {
        if (latestPositionRef.current) {
          transmitReport(newSharingId, config, latestPositionRef.current);
        }
      }, 12000);
    }
  };

  const stopSharing = async () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    if (reportIntervalRef.current) {
      clearInterval(reportIntervalRef.current);
      reportIntervalRef.current = null;
    }

    const idToDelete = activeSharingId;

    setIsSharing(false);
    setActiveSharingId(null);
    setSharingConfig(null);
    latestPositionRef.current = null;

    if (idToDelete) {
      try {
        await fetch(`/api/live-location/reports/${encodeURIComponent(idToDelete)}`, {
          method: 'DELETE',
        });
      } catch (err) {
        console.error('Error stopping broadcast on server:', err);
      }
    }

    fetchLiveLocation(selectedTripId);
  };

  const handleTrackTripFromSchedule = (tripId: string) => {
    setSelectedTripId(tripId);
    setActiveTab('map');
  };

  const handleShareForTripFromSchedule = (tripId: string) => {
    setSelectedTripId(tripId);
    setIsShareModalOpen(true);
  };

  const handleBookForTrip = (tripId: string) => {
    setSelectedTripId(tripId);
    setBookingPreselect({ tripId });
    setActiveTab('tickets');
  };

  const handleBookTicketForTrip = (tripId: string, originId?: string, destId?: string) => {
    setSelectedTripId(tripId);
    setBookingPreselect({ tripId, originId, destId });
    setActiveTab('tickets');
  };

  const currentTrip = trips.find((tr) => tr.tripId === selectedTripId) || trips[0];
  const currentRoute = routes.find((r) => r.id === currentTrip?.routeId);

  const getRouteName = (route: TransitRoute | undefined) => {
    if (!route) return '';
    return route.names?.[language] || route.name;
  };

  const getStopName = (stopId: string) => {
    const s = stops[stopId];
    if (!s) return stopId;
    return s.names?.[language] || s.name;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Top Navigation */}
      <Navbar
        language={language}
        setLanguage={setLanguage}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isSharing={isSharing}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        activeRidersCount={liveLocation?.activeRiderReports || (isSharing ? 1 : 0)}
      />

      {/* Sharing Banner when active in background - strictly display location without measurements */}
      {isSharing && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-medium flex items-center justify-between border-b border-amber-600">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-slate-950 animate-ping"></span>
              <span>
                <strong>Sharing ride location:</strong> {getStopName(sharingConfig?.fromStopId || '')} ➔ {getStopName(sharingConfig?.toStopId || '')} (Trip {sharingConfig?.tripId})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsShareModalOpen(true)}
                className="underline hover:no-underline font-semibold text-slate-950"
              >
                View Location
              </button>
              <span aria-hidden="true">·</span>
              <button
                onClick={stopSharing}
                className="bg-slate-950 text-white px-2.5 py-0.5 rounded text-[11px] hover:bg-slate-800 transition-colors"
              >
                {t.stopSharingBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* TAB 1: LIVE MAP (Dedicated tracking experience) */}
        {activeTab === 'map' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Map Column (8 cols on desktop) */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              {/* Active Trip Header Bar */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
                    <Bus className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <span>Route {currentRoute?.number}: {getRouteName(currentRoute)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span>{t.departure}: {currentTrip?.departureTime}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-600">{currentTrip?.tripId}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setBookingPreselect({ tripId: currentTrip?.tripId });
                      setActiveTab('tickets');
                    }}
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-lg border border-emerald-200 transition-colors flex items-center gap-1.5"
                  >
                    <Ticket className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t.bookTicket}</span>
                  </button>

                  <button
                    onClick={() => setIsShareModalOpen(true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>{t.shareMyRide}</span>
                  </button>
                </div>
              </div>

              {/* Leaflet Live Bus Map */}
              <div className="h-[520px]">
                <BusMap
                  language={language}
                  route={currentRoute}
                  trip={currentTrip}
                  stops={stops}
                  liveLocation={liveLocation}
                  isRiderSharing={isSharing}
                  riderCurrentLocation={sharingStats.currentCoords}
                  isPolling={isPolling}
                  onRefreshLive={() => fetchLiveLocation(selectedTripId)}
                />
              </div>

              {/* Crowdsourcing Transparency Card */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    {t.rule6Title}
                  </span>
                  <span className="text-[10px] text-slate-400">Rule 6 Compliant</span>
                </div>
                <p className="leading-relaxed">
                  {t.rule6Desc}
                </p>
              </div>
            </div>

            {/* Sidebar Column (4 cols on desktop) */}
            <div className="lg:col-span-4 space-y-6">
              <TripSelector
                language={language}
                routes={routes}
                trips={trips}
                stops={stops}
                selectedTripId={selectedTripId}
                onSelectTrip={(id) => setSelectedTripId(id)}
                liveLocation={liveLocation}
                onOpenShareModal={() => setIsShareModalOpen(true)}
              />
            </div>
          </div>
        )}

        {/* TAB 2: UNIFIED JOURNEY & TIMETABLE PLANNER */}
        {activeTab === 'schedule' && (
          <ScheduleList
            language={language}
            routes={routes}
            trips={trips}
            stops={stops}
            selectedTripId={selectedTripId}
            liveLocation={liveLocation}
            onSelectTrip={(id) => setSelectedTripId(id)}
            onTrackTrip={handleTrackTripFromSchedule}
            onShareForTrip={handleShareForTripFromSchedule}
            onBookForTrip={handleBookTicketForTrip}
          />
        )}

        {/* TAB 4: TICKET BOOKING */}
        {activeTab === 'tickets' && (
          <TicketBooking
            language={language}
            routes={routes}
            trips={trips}
            stops={stops}
            selectedTripId={selectedTripId}
            initialOriginStopId={bookingPreselect?.originId}
            initialDestStopId={bookingPreselect?.destId}
            initialTripId={bookingPreselect?.tripId}
            onSelectTrip={(id) => setSelectedTripId(id)}
            onNavigateToMap={handleTrackTripFromSchedule}
          />
        )}

      </main>

      {/* Share Ride Location Modal Drawer */}
      <ShareRideModal
        language={language}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        routes={routes}
        trips={trips}
        stops={stops}
        selectedTripId={selectedTripId}
        onTripSelect={(id) => setSelectedTripId(id)}
        isSharing={isSharing}
        activeSharingId={activeSharingId}
        onStartSharing={startSharing}
        onStopSharing={stopSharing}
        sharingStats={sharingStats}
      />

      {/* Floating Transit Chatbot (Route helper accessible anywhere) */}
      <TransitChatbot
        language={language}
        onNavigateTab={(tab, tripId) => {
          setActiveTab(tab);
          if (tripId) setSelectedTripId(tripId);
        }}
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">{t.appName}</span>
            <span aria-hidden="true">·</span>
            <span>{t.footerTagline}</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>{t.footerSecurity}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
