// Shared breakpoint: phones and coarse pointers get the head-only build.
export const MOBILE_QUERY = '(max-width: 900px), (pointer: coarse)';
export const mobileQuery = window.matchMedia(MOBILE_QUERY);
