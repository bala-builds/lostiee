import type { Place } from "@/lib/models";

/**
 * Campus places. The names are the facilities NIAT actually lists for its
 * Hyderabad campus (library, cafeteria, auditorium, computer centre, sports
 * complex, hostels, shuttle), not invented block numbers.
 */
export const PLACES: Place[] = [
  { id: "library", label: "Central Library", lat: 17.4456, lng: 78.3497 },
  { id: "cafeteria", label: "Cafeteria", lat: 17.4468, lng: 78.3483 },
  { id: "academic", label: "Academic Block", lat: 17.4472, lng: 78.3502 },
  { id: "computer", label: "Computer Centre", lat: 17.4464, lng: 78.3509 },
  { id: "auditorium", label: "Auditorium", lat: 17.4479, lng: 78.3475 },
  { id: "sports", label: "Sports Complex", lat: 17.4441, lng: 78.3511 },
  { id: "shuttle", label: "Shuttle bay", lat: 17.4432, lng: 78.3478 },
  { id: "parking", label: "Two-wheeler parking", lat: 17.4439, lng: 78.3489 },
  { id: "boys-hostel", label: "Boys Hostel gate", lat: 17.449, lng: 78.3462 },
  { id: "girls-hostel", label: "Girls Hostel gate", lat: 17.4487, lng: 78.3451 },
  { id: "labs", label: "Labs block", lat: 17.4483, lng: 78.3515 },
  { id: "exam-hall", label: "Exam hall", lat: 17.4475, lng: 78.3491 },
];

/** Look a place up by id, falling back to the first campus place. */
export function placeById(id: string): Place {
  return PLACES.find((p) => p.id === id) ?? PLACES[0];
}
