import type { Place } from "./types";

export const PLACES: Place[] = [
  { id: "library", label: "Library", lat: 17.4456, lng: 78.3497 },
  { id: "canteen", label: "Canteen", lat: 17.4468, lng: 78.3483 },
  { id: "lh3", label: "Lecture Hall 3", lat: 17.4472, lng: 78.3502 },
  { id: "sports", label: "Sports complex", lat: 17.4441, lng: 78.3511 },
  { id: "busbay", label: "Bus bay", lat: 17.4432, lng: 78.3478 },
  { id: "hostel", label: "Hostel gate", lat: 17.4490, lng: 78.3462 },
  { id: "parking", label: "Two-wheeler parking", lat: 17.4439, lng: 78.3489 },
  { id: "workshop", label: "Workshop block", lat: 17.4483, lng: 78.3515 },
];

export function placeById(id: string): Place {
  return PLACES.find((p) => p.id === id) ?? PLACES[0];
}
