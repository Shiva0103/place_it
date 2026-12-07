/**
 * Calculates straight line distance using Haversine formula
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return Math.round(d * 10) / 10;
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function estimateTravelTimeMinutes(distanceKm: number): number {
  // Average urban delivery vehicle speed ~22 km/h + 5 mins buffer
  const minutes = Math.round((distanceKm / 22) * 60) + 5;
  return Math.max(8, minutes);
}

/**
 * Generates smooth intermediate waypoints following typical road turns
 * between Shop (origin) and Customer (destination) for map polyline rendering.
 */
export function generateRoutePoints(
  start: [number, number],
  end: [number, number],
  steps: number = 8
): [number, number][] {
  const points: [number, number][] = [start];
  const [lat1, lng1] = start;
  const [lat2, lng2] = end;

  // Midpoints with slight realistic urban jog
  const mid1Lat = lat1 + (lat2 - lat1) * 0.35 + (lng2 - lng1) * 0.08;
  const mid1Lng = lng1 + (lng2 - lng1) * 0.35 - (lat2 - lat1) * 0.08;

  const mid2Lat = lat1 + (lat2 - lat1) * 0.7 - (lng2 - lng1) * 0.05;
  const mid2Lng = lng1 + (lng2 - lng1) * 0.7 + (lat2 - lat1) * 0.05;

  points.push([mid1Lat, mid1Lng]);
  points.push([mid2Lat, mid2Lng]);
  points.push(end);

  return points;
}

