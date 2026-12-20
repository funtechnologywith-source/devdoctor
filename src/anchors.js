export function matchAnchor(anchors, anchor) {
  try {
    anchor = decodeURIComponent(anchor);
  } catch {
    /* literal percent */
  }
  const a = anchor.toLowerCase();
  if (anchors.has(anchor) || anchors.has(a)) return true;
  // tolerate "-1"-style dedupe suffixes users hand-wrote and stray trailing dashes
  return anchors.has(a.replace(/-+$/, ''));
}

export function nearestAnchor(anchors, anchor) {
  if (!anchors || anchors.size === 0) return null;
  try {
    anchor = decodeURIComponent(anchor);
  } catch {
    /* literal percent */
  }
  const a = anchor.toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const candidate of anchors) {
    const score = similarity(a, candidate);
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return bestScore >= 0.6 ? `did you mean "#${best}"?` : null;
}

/** cheap trigram-ish similarity, good enough for a hint */
function similarity(a, b) {
  if (a === b) return 1;
  const grams = (s) => {
    const g = new Set();
    for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2));
    return g;
  };
  const ga = grams(a);
  const gb = grams(b);
  if (ga.size === 0 || gb.size === 0) return 0;
  let hit = 0;
  for (const g of ga) if (gb.has(g)) hit++;
  return (2 * hit) / (ga.size + gb.size);
}
