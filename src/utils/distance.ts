import { STOPS, ROUTES, TRIPS, Stop, TransitRoute, TripSchedule } from '../data/transitData.ts';

// Earth radius in kilometers
const EARTH_RADIUS_KM = 6371;

/**
 * Calculates straight-line distance in kilometers between two coordinates using the Haversine formula.
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Calculates road transit distance in km between two stops along the transit network.
 * Applies a 1.25x road curvature factor to straight-line distance.
 */
export function calculateTransitDistanceKm(originStop: Stop, destStop: Stop): number {
  if (originStop.id === destStop.id) return 0;
  const straight = calculateHaversineDistanceKm(
    originStop.lat,
    originStop.lng,
    destStop.lat,
    destStop.lng
  );
  // Realistic urban road factor
  const roadKm = straight * 1.25;
  return Math.round(roadKm * 10) / 10;
}

/**
 * Estimates journey travel time in minutes based on transit distance and intermediate stop count.
 */
export function estimateTravelTimeMinutes(distanceKm: number, intermediateStopsCount: number): number {
  if (distanceKm <= 0) return 0;
  // Average city bus road speed ~22 km/h
  const drivingMinutes = (distanceKm / 22) * 60;
  // ~1.5 - 2 minutes dwell time per intermediate bus stop
  const dwellMinutes = intermediateStopsCount * 1.75;
  return Math.max(5, Math.round(drivingMinutes + dwellMinutes));
}

export interface AvailableBusOption {
  route: TransitRoute;
  trip: TripSchedule;
  departureTime: string;
  estimatedArrival: string;
  durationMinutes: number;
  stageCount: number;
  distanceKm: number;
  fareEstimate: number;
  isExpress: boolean;
  intermediateStops: Stop[];
}

export interface TransitSearchResult {
  originStop: Stop;
  destStop: Stop;
  distanceKm: number;
  estimatedTimeMin: number;
  directBuses: AvailableBusOption[];
  hasTransfer: boolean;
  transferDetails?: {
    firstLeg: AvailableBusOption;
    transferStop: Stop;
    secondLeg: AvailableBusOption;
    totalDistanceKm: number;
    totalDurationMin: number;
    totalFare: number;
  };
}

/**
 * Finds all available buses connecting origin and destination stops with exact timings,
 * distance calculation, and upcoming trip schedules.
 */
export function findAvailableBuses(
  originStopId: string,
  destStopId: string,
  stops: Record<string, Stop> = STOPS,
  routes: TransitRoute[] = ROUTES,
  trips: TripSchedule[] = TRIPS
): TransitSearchResult | null {
  const originStop = stops[originStopId];
  const destStop = stops[destStopId];

  if (!originStop || !destStop) return null;

  const totalDistance = calculateTransitDistanceKm(originStop, destStop);

  const directBuses: AvailableBusOption[] = [];

  // Check each route
  for (const route of routes) {
    const oIdx = route.stopIds.indexOf(originStopId);
    const dIdx = route.stopIds.indexOf(destStopId);

    // If both stops exist and origin is before destination in route direction
    if (oIdx !== -1 && dIdx !== -1 && oIdx < dIdx) {
      const stageCount = dIdx - oIdx;
      const intermediateIds = route.stopIds.slice(oIdx + 1, dIdx);
      const intermediateStops = intermediateIds.map((id) => stops[id]).filter(Boolean);
      const isExpress = route.id.includes('express') || route.number === '3';
      const durationMin = isExpress
        ? Math.max(15, Math.round(estimateTravelTimeMinutes(totalDistance, intermediateStops.length) * 0.75))
        : estimateTravelTimeMinutes(totalDistance, intermediateStops.length);

      // Single adult fare: ₹8 base + ₹3 per stage
      const fare = Math.min(25, Math.max(8, 8 + stageCount * 3));

      // Get scheduled trips for this route
      const routeTrips = trips.filter((t) => t.routeId === route.id);

      for (const trip of routeTrips) {
        directBuses.push({
          route,
          trip,
          departureTime: trip.departureTime,
          estimatedArrival: trip.estimatedArrival,
          durationMinutes: durationMin,
          stageCount,
          distanceKm: totalDistance,
          fareEstimate: fare,
          isExpress,
          intermediateStops,
        });
      }
    }
  }

  // Sort buses by departure time
  directBuses.sort((a, b) => a.departureTime.localeCompare(b.departureTime));

  const averageTime = directBuses.length > 0 ? directBuses[0].durationMinutes : estimateTravelTimeMinutes(totalDistance, 2);

  // If no direct bus exists, calculate 1-stop transfer (usually via Periyar or Simmakkal hub)
  let transferDetails: TransitSearchResult['transferDetails'] = undefined;
  if (directBuses.length === 0 && originStopId !== destStopId) {
    const hubStopId = 'periyar'; // Madurai's central transit hub
    if (originStopId !== hubStopId && destStopId !== hubStopId) {
      const leg1 = findAvailableBuses(originStopId, hubStopId, stops, routes, trips);
      const leg2 = findAvailableBuses(hubStopId, destStopId, stops, routes, trips);

      if (leg1 && leg1.directBuses.length > 0 && leg2 && leg2.directBuses.length > 0) {
        const first = leg1.directBuses[0];
        const second = leg2.directBuses[0];
        transferDetails = {
          firstLeg: first,
          transferStop: stops[hubStopId],
          secondLeg: second,
          totalDistanceKm: Math.round((first.distanceKm + second.distanceKm) * 10) / 10,
          totalDurationMin: first.durationMinutes + second.durationMinutes + 8, // +8 mins interchange wait
          totalFare: first.fareEstimate + second.fareEstimate,
        };
      }
    }
  }

  return {
    originStop,
    destStop,
    distanceKm: totalDistance,
    estimatedTimeMin: averageTime,
    directBuses,
    hasTransfer: directBuses.length === 0 && !!transferDetails,
    transferDetails,
  };
}
