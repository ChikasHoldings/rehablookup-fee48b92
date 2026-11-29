export const LEGACY_STATE_SUFFIX_REDIRECTS: ReadonlyArray<{ prefix: string; canonical: string; stateBase?: string }>;
/** The canonical state page for a legacy /{type}-{state} path, else null. */
export function legacyTreatmentStateTarget(path: string): string | null;
