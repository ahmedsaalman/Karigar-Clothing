// src/hooks/useCatalogueLoader.js
// Keeps the catalogue loader on screen until the red dot has finished its turn.

import { useEffect, useState } from 'react';

export const TURN = 1300; // one trip around the logo, in ms
export const GLIDE = 320; // the dot leaving or returning to its place in the logo
const WAIT = 150;         // loads quicker than this never show a loader

// All loaders share one clock. When one takes over from another (page code, then
// products) the dot carries on from where it was instead of starting again.
let startsAt = 0;
let lastSeen = -Infinity;
let introEndsAt = 0;

export function introRunsFor(ms) {
  introEndsAt = performance.now() + ms;
}

export function joinLoader() {
  const now = performance.now();
  if (now - lastSeen > 100) startsAt = Math.max(now + WAIT, introEndsAt);
  lastSeen = now;
  return startsAt;
}

export function leaveLoader() {
  lastSeen = performance.now();
}

function timeLeftInTurn() {
  const elapsed = performance.now() - startsAt;
  return elapsed < 0 ? 0 : TURN - (elapsed % TURN);
}

// Returns null when the products can be shown, otherwise the props for LogoLoader
function useCatalogueLoader(isLoading) {
  const [isTurning, setIsTurning] = useState(isLoading);
  const [end, setEnd] = useState(null);

  useEffect(() => {
    if (isLoading) {
      setIsTurning(true);
      setEnd(null);
      return;
    }
    const left = timeLeftInTurn();
    setEnd({ at: performance.now() + left, glide: Math.min(GLIDE, left) });
    const timer = setTimeout(() => setIsTurning(false), left);
    return () => clearTimeout(timer);
  }, [isLoading]);

  if (!isLoading && !isTurning) return null;
  return { type: 'catalogue', end: isLoading ? null : end };
}

export default useCatalogueLoader;
