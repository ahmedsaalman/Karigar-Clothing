// Shown when a product image fails to load. Inline, so it cannot fail itself:
// a remote placeholder that is also down would retry forever.
export const FALLBACK_IMAGE =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#f1f1f1"/><path d="M150 180l-45 30 20 40 20-10v90h110v-90l20 10 20-40-45-30c-10 20-90 20-100 0z" fill="#cfcfcf"/></svg>'
  );

export function showFallbackImage(event) {
  if (event.target.src !== FALLBACK_IMAGE) event.target.src = FALLBACK_IMAGE;
}
