import type { InatPhoto, InatSound, PhenologyData, WikiSection } from '../types/bird';

const wikiCache = new Map<string, WikiSection[]>();
const soundCache = new Map<number, InatSound[]>();
const photoCache = new Map<number, InatPhoto[]>();
const phenologyCache = new Map<number, PhenologyData>();

const IGNORED_SECTIONS = [
  'notes et references',
  'references',
  'voir aussi',
  'liens externes',
  'bibliographie',
  'annexes',
  'articles connexes',
  'sources',
  'notes',
];

function normTitle(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export async function fetchWikipediaMonograph(wikiTitle: string): Promise<WikiSection[]> {
  if (wikiCache.has(wikiTitle)) {
    return wikiCache.get(wikiTitle)!;
  }

  const params = new URLSearchParams({
    action: 'query',
    prop: 'extracts',
    explaintext: '1',
    redirects: '1',
    titles: wikiTitle,
    format: 'json',
    origin: '*',
  });

  const resp = await fetch(`https://fr.wikipedia.org/w/api.php?${params.toString()}`);
  if (!resp.ok) throw new Error(`Erreur Wikipédia (${resp.status})`);
  const data = await resp.json();
  const pages = data?.query?.pages || {};
  const page = Object.values(pages)[0] as { extract?: string } | undefined;
  const fullText = page?.extract || '';

  const sections: WikiSection[] = [];
  if (!fullText.trim()) {
    wikiCache.set(wikiTitle, []);
    return [];
  }

  const lines = fullText.split('\n');
  let currentTitle = 'Présentation générale';
  let currentParas: string[] = [];
  let skipSection = false;

  const flush = () => {
    const cleaned = currentParas.map((p) => p.trim()).filter((p) => p.length > 0);
    if (!skipSection && cleaned.length > 0) {
      sections.push({
        id: normTitle(currentTitle).replace(/[^a-z0-9]+/g, '-') || `sec-${sections.length}`,
        title: currentTitle,
        content: cleaned,
      });
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const match = line.match(/^(=+)\s*(.+?)\s*=+$/);
    if (match) {
      const level = match[1].length;
      const heading = match[2].trim();
      if (level <= 2) {
        flush();
        currentTitle = heading;
        currentParas = [];
        skipSection = IGNORED_SECTIONS.some((bad) => normTitle(heading).startsWith(bad));
      } else if (!skipSection) {
        currentParas.push(`### ${heading}`);
      }
      continue;
    }
    if (!skipSection && line) {
      currentParas.push(line);
    }
  }
  flush();

  wikiCache.set(wikiTitle, sections);
  return sections;
}

export async function fetchInatSounds(inatId: number): Promise<InatSound[]> {
  if (soundCache.has(inatId)) {
    return soundCache.get(inatId)!;
  }

  const url = `https://api.inaturalist.org/v1/observations?taxon_id=${inatId}&sounds=true&quality_grade=research&per_page=10&order_by=votes`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Erreur audio iNaturalist (${resp.status})`);
  const data = await resp.json();

  const sounds: InatSound[] = [];
  const seenUrls = new Set<string>();

  for (const obs of data?.results || []) {
    for (const s of obs?.sounds || []) {
      const fileUrl: string | undefined = s?.file_url;
      if (!fileUrl || seenUrls.has(fileUrl)) continue;
      seenUrls.add(fileUrl);
      sounds.push({
        id: `${obs.id}-${s.id}`,
        url: fileUrl,
        attribution: s.attribution || obs.user?.name || obs.user?.login || 'Contributeur iNaturalist',
        place: obs.place_guess || 'Localisation non précisée',
        date: obs.observed_on || '',
        license: s.license_code ? s.license_code.toUpperCase() : 'CC',
        obsUrl: obs.uri || `https://www.inaturalist.org/observations/${obs.id}`,
      });
      if (sounds.length >= 6) break;
    }
    if (sounds.length >= 6) break;
  }

  soundCache.set(inatId, sounds);
  return sounds;
}

export async function fetchInatPhotos(inatId: number): Promise<InatPhoto[]> {
  if (photoCache.has(inatId)) {
    return photoCache.get(inatId)!;
  }

  const [taxonResp, obsResp] = await Promise.all([
    fetch(`https://api.inaturalist.org/v1/taxa/${inatId}`),
    fetch(
      `https://api.inaturalist.org/v1/observations?taxon_id=${inatId}&photos=true&quality_grade=research&per_page=12&order_by=votes`
    ),
  ]);

  const photos: InatPhoto[] = [];
  const seen = new Set<string>();

  if (taxonResp.ok) {
    const td = await taxonResp.json();
    const tp = td?.results?.[0]?.taxon_photos || [];
    for (const entry of tp) {
      const p = entry?.photo;
      if (!p) continue;
      const large = p.large_url || p.medium_url || p.url?.replace('square', 'large');
      const thumb = p.medium_url || large;
      if (!large || seen.has(large)) continue;
      seen.add(large);
      photos.push({
        id: `t-${p.id}`,
        url: large,
        thumbUrl: thumb,
        attribution: p.attribution || 'iNaturalist',
        license: p.license_code ? p.license_code.toUpperCase() : '',
      });
      if (photos.length >= 6) break;
    }
  }

  if (obsResp.ok) {
    const od = await obsResp.json();
    for (const obs of od?.results || []) {
      const p = obs?.photos?.[0];
      if (!p?.url) continue;
      const large = p.url.replace('square', 'large');
      const thumb = p.url.replace('square', 'medium');
      if (seen.has(large)) continue;
      seen.add(large);
      photos.push({
        id: `o-${obs.id}-${p.id}`,
        url: large,
        thumbUrl: thumb,
        attribution: p.attribution || obs.user?.login || 'iNaturalist',
        license: p.license_code ? p.license_code.toUpperCase() : '',
        place: obs.place_guess || undefined,
      });
      if (photos.length >= 12) break;
    }
  }

  photoCache.set(inatId, photos);
  return photos;
}

export async function fetchInatPhenology(inatId: number): Promise<PhenologyData> {
  if (phenologyCache.has(inatId)) {
    return phenologyCache.get(inatId)!;
  }

  const base = `https://api.inaturalist.org/v1/observations/histogram?date_field=observed&interval=month_of_year&taxon_id=${inatId}`;
  const [frResp, alpsResp] = await Promise.all([
    fetch(`${base}&place_id=6753`),
    fetch(`${base}&place_id=30226,30230,30227,99560,30217,99561`),
  ]);

  const france = new Array(12).fill(0);
  const alps = new Array(12).fill(0);

  if (frResp.ok) {
    const fd = await frResp.json();
    const map = fd?.results?.month_of_year || {};
    for (let m = 1; m <= 12; m++) {
      france[m - 1] = Number(map[String(m)] || 0);
    }
  }
  if (alpsResp.ok) {
    const ad = await alpsResp.json();
    const map = ad?.results?.month_of_year || {};
    for (let m = 1; m <= 12; m++) {
      alps[m - 1] = Number(map[String(m)] || 0);
    }
  }

  const result: PhenologyData = {
    france,
    alps,
    maxFrance: Math.max(...france, 1),
    maxAlps: Math.max(...alps, 1),
  };

  phenologyCache.set(inatId, result);
  return result;
}
