/**
 * The shared vocabulary of the app, re-exported from `lib/domain`.
 *
 * Each shape lives in its own small module so a screen can import only the
 * types it actually reads, instead of one wide file every feature depends on.
 */
export type { Category } from "@/lib/models/category";
export { CATEGORIES, CATEGORY_IDS, asCategory, isCategory } from "@/lib/models/category";
export type { Place } from "@/lib/models/place";
export type { Role, Palette, ImageSignature, ItemAttrs, PrivateFact, Item } from "@/lib/models/item";
export type { MatchScore, Match } from "@/lib/models/match";
export type { ClaimAnswer, Claim } from "@/lib/models/claim";
export type { Attempt } from "@/lib/models/attempt";
export type { WatchNotice } from "@/lib/models/notice";
