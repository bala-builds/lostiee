/** Distance in metres between two points on the earth. */
export function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** How much a distance still supports a match, from 0 to 1. */
export function distanceScore(meters: number): number {
  return Math.exp(-meters / 260);
}

/** How much the gap between two reports still supports a match. */
export function timeScore(hoursApart: number): number {
  return Math.exp(-Math.abs(hoursApart) / 30);
}

/** A distance written the way a person would say it. */
export function humanDistance(meters: number): string {
  if (meters < 60) return "same spot";
  if (meters < 950) return `${Math.round(meters / 10) * 10} m apart`;
  return `${(meters / 1000).toFixed(1)} km apart`;
}

/** A time gap written the way a person would say it. */
export function humanGap(hours: number): string {
  const h = Math.abs(hours);
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 24) return `${Math.round(h)} h`;
  return `${Math.round(h / 24)} d`;
}
