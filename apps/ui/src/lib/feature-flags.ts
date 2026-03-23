const FLAGS = {
  chat: import.meta.env.VITE_FF_CHAT === 'true',
} as const;

export type FeatureFlag = keyof typeof FLAGS;

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return FLAGS[flag];
}
