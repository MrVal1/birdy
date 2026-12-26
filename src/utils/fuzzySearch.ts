/**
 * Recherche tolérante aux fautes de frappe (Damerau-Levenshtein bornée).
 * Permet de retrouver par ex. "gipaete" -> "Gypaète barbu", "chamoix" -> "Chamois",
 * "bouketin" -> "Bouquetin des Alpes", "apolon" -> "Apollon".
 */

export function damerauLevenshtein(a: string, b: string, maxDist: number): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > maxDist) return maxDist + 1;
  if (m === 0) return n;
  if (n === 0) return m;

  // Matrice compacte pour mots courts
  const d: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;

  for (let i = 1; i <= m; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        d[i - 1][j] + 1,      // suppression
        d[i][j - 1] + 1,      // insertion
        d[i - 1][j - 1] + cost // substitution
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, d[i - 2][j - 2] + 1); // transposition
      }
      d[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return d[m][n];
}

function tokenMatchesFuzzy(qToken: string, targetTokens: string[]): { matched: boolean; penalty: number } {
  const maxDist = qToken.length <= 3 ? 0 : qToken.length <= 5 ? 1 : 2;
  let best = maxDist + 1;

  for (const t of targetTokens) {
    if (t === qToken) return { matched: true, penalty: 0 };
    if (t.startsWith(qToken)) return { matched: true, penalty: 0.1 };
    if (qToken.length >= 4 && t.includes(qToken)) return { matched: true, penalty: 0.25 };
    if (maxDist > 0) {
      // Compare au mot complet et au préfixe de même longueur
      const dFull = damerauLevenshtein(qToken, t, maxDist);
      if (dFull < best) best = dFull;
      if (t.length > qToken.length + 1) {
        const dPrefix = damerauLevenshtein(qToken, t.slice(0, qToken.length), maxDist);
        if (dPrefix < best) best = dPrefix;
      }
    }
  }

  return best <= maxDist ? { matched: true, penalty: best } : { matched: false, penalty: 99 };
}

/**
 * Retourne un score >= 0 si l'espèce correspond (0 = correspondance exacte, plus petit = meilleur),
 * ou -1 si aucune correspondance.
 */
export function scoreFuzzyMatch(
  qNorm: string,
  nameNorm: string,
  sciNorm: string,
  searchBlob: string
): number {
  if (!qNorm) return 0;

  // 1. Correspondance exacte sous-chaîne prioritaire
  if (nameNorm === qNorm) return 0;
  if (nameNorm.startsWith(qNorm)) return 0.1;
  if (nameNorm.includes(qNorm)) return 0.3;
  if (sciNorm.includes(qNorm)) return 0.5;
  if (searchBlob.includes(qNorm)) return 1.0;

  // 2. Tolérance aux fautes de frappe sur les noms français et scientifiques
  const qTokens = qNorm.split(/\s+/).filter(Boolean);
  if (qTokens.length === 0) return 0;

  const nameTokens = `${nameNorm} ${sciNorm}`.split(/\s+/).filter(Boolean);
  const blobTokens = searchBlob.split(/[\s,.;:()/'’"-]+/).filter(Boolean);
  let totalPenalty = 2.0;

  for (const qt of qTokens) {
    const res = tokenMatchesFuzzy(qt, nameTokens);
    if (!res.matched) {
      // Second essai sur le texte complet (ex. "truite fario" -> "Truite brune" dont le texte mentionne "fario")
      if (qt.length >= 2 && searchBlob.includes(qt)) {
        totalPenalty += 1.2;
      } else if (qt.length >= 4 && tokenMatchesFuzzy(qt, blobTokens).matched) {
        totalPenalty += 1.8;
      } else {
        return -1;
      }
    } else {
      totalPenalty += res.penalty;
    }
  }

  return totalPenalty;
}
