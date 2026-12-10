// MONETAG_DIRECT_LINK_URL
export const MONETAG_DIRECT_LINK_URL = 'https://otieu.com/4/example-direct-link';

export function triggerMonetagDirectLink(): void {
  try {
    window.open(MONETAG_DIRECT_LINK_URL, '_blank', 'noopener,noreferrer');
  } catch {
    // Reward is still granted immediately even if popup is blocked by browser settings
  }
}
