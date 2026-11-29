export interface CityCare {
  key: string;
  typeSlug: string;
  title: string;
  careLabel: string;
  nationalUrl?: string;
  serviceRe: RegExp;
  typeRe: RegExp;
}
export const MIN_PROGRAMS: number;
export const MAX_SHARE: number;
export const CITY_CARE: readonly CityCare[];
export function careNationalUrl(care: CityCare): string;
export function careByTypeSlug(typeSlug: string): CityCare | null;
export function offersCityCare(care: CityCare, services: readonly string[] | null | undefined, facilityType: string | null | undefined): boolean;
export function isDistinct(count: number, total: number): boolean;
export function treatmentCityPath(typeSlug: string, stateSlug: string, citySlug: string): string;
