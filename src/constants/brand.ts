/** Rename the app here. Everything visible reads from this file. */
export const BRAND = {
  name: 'Picora',
  /** localStorage / IndexedDB key prefix (change only if you want a fresh data store). */
  storageKey: 'picora',
  tagline: 'Sign up to see photos and videos from your friends.',
  /** Logo gradient: teal → indigo → violet. */
  gradient: ['#14b8a6', '#6366f1', '#a855f7'] as const,
} as const
