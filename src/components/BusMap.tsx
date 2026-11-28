import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { AggregatedTripLocation, TransitRoute, Stop, TripSchedule } from '../data/transitData.ts';
import { Radio, Users, Clock, Navigation, CheckCircle2 } from 'lucide-react';

import { Language, TRANSLATIONS } from '../data/translations.ts';

interface BusMapProps {
  language: Language;
  route: TransitRoute | undefined;
  trip: TripSchedule | undefined;
  stops: Record<string, Stop>;
  liveLocation: AggregatedTripLocation | null;
  isRiderSharing: boolean;
  riderCurrentLocation: { lat: number; lng: number } | null;
  isPolling: boolean;
  onRefreshLive: () => void;
}

export const BusMap: React.FC<BusMapProps> = ({
  language,
  route,
  trip,
  stops,
  liveLocation,
  isRiderSharing,
  riderCurrentLocation,
  isPolling,
  onRefreshLive,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const routeLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const busMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Default center Madurai City (Periyar to Mattuthavani corridor)
    const map = L.map(mapContainerRef.current, {
      center: [9.9328, 78.1305],
      zoom: 13,
      zoomControl: false,
    });

    // OpenStreetMap tiles do not require an API key.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    routeLayerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Leaflet can leave blank tiles after the map container changes size.
    const resizeObserver = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resizeObserver.observe(mapContainerRef.current);
    const initialResize = window.setTimeout(() => map.invalidateSize(), 0);

    return () => {
      window.clearTimeout(initialResize);
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Route Polyline & Stop Markers whenever route changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = routeLayerGroupRef.current;
    if (!map || !layerGroup || !route) return;

    layerGroup.clearLayers();

    const stopCoordinates: [number, number][] = [];

    route.stopIds.forEach((stopId, index) => {
      const stop = stops[stopId];
      if (!stop) return;

      stopCoordinates.push([stop.lat, stop.lng]);

      const isTerminal = index === 0 || index === route.stopIds.length - 1;

      const stopIcon = L.divIcon({
        className: 'custom-stop-icon',
        html: `
          <div style="
            width: ${isTerminal ? '18px' : '12px'};
            height: ${isTerminal ? '18px' : '12px'};
            background-color: ${isTerminal ? route.color : '#ffffff'};
            border: 2.5px solid ${route.color};
            border-radius: 9999px;
            box-shadow: 0 1px 4px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            ${isTerminal ? '<div style="width: 5px; height: 5px; background: white; border-radius: 50%;"></div>' : ''}
          </div>
        `,
        iconSize: [isTerminal ? 18 : 12, isTerminal ? 18 : 12],
        iconAnchor: [isTerminal ? 9 : 6, isTerminal ? 9 : 6],
      });

      const marker = L.marker([stop.lat, stop.lng], { icon: stopIcon });
      marker.bindPopup(`
        <div style="font-family: inherit; padding: 2px;">
          <div style="font-size: 10px; color: #64748b; font-weight: 600; text-transform: uppercase;">Stop #${index + 1}</div>
          <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 1px;">${stop.name}</div>
          ${stop.tamilName ? `<div style="font-size: 11px; color: #475569;">${stop.tamilName}</div>` : ''}
          <div style="font-size: 11px; color: #64748b; margin-top: 4px;">📍 ${stop.landmark}</div>
        </div>
      `);
      layerGroup.addLayer(marker);
    });

    if (stopCoordinates.length > 1) {
      // Polyline for bus route
      const polyline = L.polyline(stopCoordinates, {
        color: route.color,
        weight: 4.5,
        opacity: 0.85,
        lineCap: 'round',
        lineJoin: 'round',
      });
      layerGroup.addLayer(polyline);

      // Fit map to route bounds initially
      map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
    }
  }, [route, stops]);

  // Update Bus Live Location Marker (Crowdsourced estimate)
  // Requirement 6: "If a location is older than 30 seconds, show unavailable instead of leaving a live-looking marker."
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clean previous bus marker & circle
    if (busMarkerRef.current) {
      busMarkerRef.current.remove();
      busMarkerRef.current = null;
    }
    if (accuracyCircleRef.current) {
      accuracyCircleRef.current.remove();
      accuracyCircleRef.current = null;
    }

    const isLive =
      liveLocation &&
      liveLocation.status === 'live' &&
      liveLocation.position &&
      (liveLocation.ageSeconds === undefined || liveLocation.ageSeconds <= 30);

    if (isLive && liveLocation?.position) {
      const { lat, lng } = liveLocation.position;
      const isSingleRider = liveLocation.crowdsourceConfidence === 'single_rider';
      const markerColor = isSingleRider ? '#f59e0b' : '#059669'; // Amber if 1 rider, Emerald if multiple

      const busHtml = `
        <div class="bus-marker-pulse ${isSingleRider ? 'bus-marker-single-pulse' : ''}" style="
          width: 38px;
          height: 38px;
          background: ${markerColor};
          border: 3px solid #ffffff;
          border-radius: 9999px;
          box-shadow: 0 4px 14px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          cursor: pointer;
        ">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 6v6"></path>
            <path d="M15 6v6"></path>
            <path d="M2 12h19.6"></path>
            <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5c-.3-1-1.1-1.8-2.2-1.8H5.8C4.7 6 3.9 6.8 3.6 7.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2.3 1.1.8 2.8.8 2.8h3"></path>
            <circle cx="7" cy="18" r="2"></circle>
            <circle cx="17" cy="18" r="2"></circle>
          </svg>
        </div>
      `;

      const busIcon = L.divIcon({
        className: 'custom-bus-live-icon',
        html: busHtml,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      });

      const marker = L.marker([lat, lng], { icon: busIcon, zIndexOffset: 1000 }).addTo(map);

      // Accuracy radius circle
      if (liveLocation.accuracyM) {
        const circle = L.circle([lat, lng], {
          radius: Math.max(liveLocation.accuracyM, 15),
          color: markerColor,
          weight: 1.5,
          opacity: 0.5,
          fillColor: markerColor,
          fillOpacity: 0.12,
        }).addTo(map);
        accuracyCircleRef.current = circle;
      }

      // Popup with required crowdsourced labeling
      marker.bindPopup(`
        <div style="font-family: inherit; min-width: 200px; padding: 2px;">
          <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
            <span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: ${markerColor};"></span>
            <span style="font-size: 11px; font-weight: 700; color: ${markerColor}; text-transform: uppercase; letter-spacing: 0.5px;">
              ${isSingleRider ? 'Crowdsourced Estimate (Single Rider)' : 'Crowdsourced Estimate (Verified)'}
            </span>
          </div>
          <div style="font-size: 14px; font-weight: 700; color: #0f172a;">
            Bus ${trip?.busRegNo || route?.number}
          </div>
          <div style="font-size: 11px; color: #475569; margin-top: 2px;">
            ${route?.name || ''}
          </div>
          <div style="margin-top: 8px; padding-top: 6px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; display: flex; flex-direction: column; gap: 3px;">
            <div>👥 <strong>${liveLocation.activeRiderReports}</strong> rider${liveLocation.activeRiderReports === 1 ? '' : 's'} sharing GPS</div>
            <div>⏱ Updated: <strong>${liveLocation.ageSeconds ?? 0}s ago</strong></div>
            <div>🎯 GPS Accuracy: <strong>±${liveLocation.accuracyM || 10}m</strong></div>
          </div>
          ${
            isSingleRider
              ? `<div style="margin-top: 6px; font-size: 10px; color: #b45309; background: #fef3c7; padding: 3px 6px; border-radius: 4px;">
                  ⚠️ Single passenger broadcast. Accuracy may vary.
                </div>`
              : `<div style="margin-top: 6px; font-size: 10px; color: #065f46; background: #d1fae5; padding: 3px 6px; border-radius: 4px;">
                  ✓ Consensus verified across multiple riders.
                </div>`
          }
        </div>
      `);

      busMarkerRef.current = marker;
    }
  }, [liveLocation, route, trip]);

  // Update Rider's own live broadcast location pin if actively sharing
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (riderMarkerRef.current) {
      riderMarkerRef.current.remove();
      riderMarkerRef.current = null;
    }

    if (isRiderSharing && riderCurrentLocation) {
      const riderHtml = `
        <div style="
          width: 24px;
          height: 24px;
          background: #3b82f6;
          border: 2px solid #ffffff;
          border-radius: 9999px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        ">
          <div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
        </div>
      `;

      const riderIcon = L.divIcon({
        className: 'custom-rider-location-icon',
        html: riderHtml,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([riderCurrentLocation.lat, riderCurrentLocation.lng], {
        icon: riderIcon,
        zIndexOffset: 1100,
      }).addTo(map);

      marker.bindPopup(`
        <div style="font-family: inherit; padding: 2px;">
          <div style="font-size: 10px; color: #2563eb; font-weight: 700;">YOUR ACTIVE BROADCAST</div>
          <div style="font-size: 12px; font-weight: 600; color: #0f172a;">You are transmitting GPS</div>
          <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Contributing to crowdsourced bus position</div>
        </div>
      `);

      riderMarkerRef.current = marker;
    }
  }, [isRiderSharing, riderCurrentLocation]);

  // Helper function to focus map on bus
  const handleCenterOnBus = () => {
    const map = mapInstanceRef.current;
    if (map && liveLocation?.position) {
      map.setView([liveLocation.position.lat, liveLocation.position.lng], 15, { animate: true });
    }
  };

  // Helper function to fit all stops
  const handleFitRoute = () => {
    const map = mapInstanceRef.current;
    if (map && route) {
      const coords: [number, number][] = route.stopIds
        .map((id) => stops[id])
        .filter(Boolean)
        .map((s) => [s.lat, s.lng]);
      if (coords.length > 0) {
        map.fitBounds(L.latLngBounds(coords), { padding: [50, 50] });
      }
    }
  };

  const isLive =
    liveLocation?.status === 'live' &&
    liveLocation.position &&
    (liveLocation.ageSeconds === undefined || liveLocation.ageSeconds <= 30);

  return (
    <div className="relative w-full h-full min-h-[480px] bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-sm flex flex-col">
      {/* Map Header Status Bar */}
      <div className="bg-white/95 backdrop-blur-md px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isLive
                  ? liveLocation?.crowdsourceConfidence === 'single_rider'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-emerald-500 animate-pulse'
                  : 'bg-slate-400'
              }`}
            ></span>
            <span className="text-xs font-semibold text-slate-800">
              {isLive ? t.liveEstimate : t.liveUnavailable}
            </span>
          </div>

          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>

          {/* Crowdsourced Estimate Label */}
          {isLive ? (
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <Users className="w-3.5 h-3.5 text-slate-500" />
              <span>
                {liveLocation?.activeRiderReports}{' '}
                {liveLocation?.activeRiderReports === 1
                  ? t.singleRiderReport
                  : t.ridersReporting}
              </span>
              <span aria-hidden="true">·</span>
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>{t.updatedSecondsAgo.replace('{s}', String(liveLocation?.ageSeconds ?? 0))}</span>
            </div>
          ) : (
            <span className="text-xs text-slate-500">
              {t.noReports30s}
            </span>
          )}
        </div>

        {/* Quick Map Actions */}
        <div className="flex items-center gap-2">
          {isLive && (
            <button
              onClick={handleCenterOnBus}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors flex items-center gap-1.5"
            >
              <Navigation className="w-3 h-3 text-slate-600" />
              <span>{t.centerBus}</span>
            </button>
          )}

          <button
            onClick={handleFitRoute}
            className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
          >
            {t.fitRoute}
          </button>

          <button
            onClick={onRefreshLive}
            title={t.pollLiveNow}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors"
          >
            <Radio className={`w-3.5 h-3.5 ${isPolling ? 'animate-pulse text-emerald-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative flex-1 w-full h-full min-h-[400px]">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Single Rider Disclaimer Banner if only 1 report */}
        {isLive && liveLocation?.crowdsourceConfidence === 'single_rider' && (
          <div className="absolute bottom-4 left-4 sm:max-w-md bg-white/95 backdrop-blur-md border border-amber-300 p-2.5 rounded-lg shadow-sm z-20 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
              <p className="text-[11px] leading-snug">
                {t.singleRiderWarning}
              </p>
            </div>
          </div>
        )}

        {/* Multiple Riders Verified Banner */}
        {isLive && liveLocation?.crowdsourceConfidence === 'multiple_verified' && (
          <div className="absolute bottom-4 left-4 sm:max-w-md bg-white/95 backdrop-blur-md border border-emerald-300 p-2.5 rounded-lg shadow-sm z-20 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <p className="text-[11px] leading-snug">
                {t.verifiedBanner.replace('{count}', String(liveLocation.activeRiderReports))}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
