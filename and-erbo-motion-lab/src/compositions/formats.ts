/** Export / aspect presets. */
export const FPS = 30;
export const FORMATS = {
  landscape: { width: 1920, height: 1080 },
  vertical: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
  portrait45: { width: 1080, height: 1350 },
} as const;

/** Instagram / TikTok UI safe area for 1080×1920 (conservative union of both apps). */
export const SAFE_VERTICAL = { top: 250, bottom: 420, left: 90, right: 150 } as const;
