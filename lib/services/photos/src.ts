/**
 * Where a screen should load one report's photo from.
 *
 * A report filed after the bucket existed carries a key, and the photo is
 * served from there. Anything older, or filed while the bucket was down, still
 * carries the image inside the row, so both keep working.
 */
export function photoSrc(item: { photoKey?: string; photo: string }): string {
  return item.photoKey ? `/api/photos/${item.photoKey}` : item.photo;
}
