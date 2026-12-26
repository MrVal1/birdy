/**
 * Compression côté navigateur en WebP léger et envoi vers /api/photos
 * (avec fallback transparent en dataUrl compressé en mode hors-ligne).
 */

export async function compressImageToWebP(
  file: File,
  maxDim = 960,
  quality = 0.78
): Promise<{ dataUrl: string; sizeKb: number }> {
  const bitmap = await loadImageFromFile(file);
  const ratio = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * ratio));
  const height = Math.max(1, Math.round(bitmap.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible');
  ctx.drawImage(bitmap, 0, 0, width, height);

  let dataUrl = canvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  const approxBytes = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
  return { dataUrl, sizeKb: Math.max(1, Math.round(approxBytes / 1024)) };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Format image non supporté'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

async function downscaleDataUrlForLocal(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, 560 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compact = canvas.toDataURL('image/webp', 0.62);
      resolve(compact.startsWith('data:image/webp') ? compact : canvas.toDataURL('image/jpeg', 0.62));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function uploadSightingPhoto(
  profile: string,
  dataUrl: string,
  pin?: string
): Promise<{ photoUrl: string; photoId: string | null; storedOnServer: boolean }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (pin) headers['X-Profile-Pin'] = pin;
    const resp = await fetch(`/api/photos?profile=${encodeURIComponent(profile)}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ dataUrl }),
    });
    if (resp.ok) {
      const json = await resp.json();
      if (json?.url && json?.id) {
        return {
          photoUrl: String(json.url),
          photoId: String(json.id),
          storedOnServer: true,
        };
      }
    }
  } catch {
    // Fallback local hors-ligne
  }

  // En localStorage, garder une version très compacte si > ~240 Ko base64
  const localUrl = dataUrl.length > 240_000 ? await downscaleDataUrlForLocal(dataUrl) : dataUrl;
  return { photoUrl: localUrl, photoId: null, storedOnServer: false };
}

export async function deleteRemotePhoto(
  photoId: string,
  profile: string,
  pin?: string
): Promise<void> {
  try {
    const headers: Record<string, string> = {};
    if (pin) headers['X-Profile-Pin'] = pin;
    await fetch(`/api/photos/${encodeURIComponent(photoId)}?profile=${encodeURIComponent(profile)}`, {
      method: 'DELETE',
      headers,
    });
  } catch {
    // Ignore si hors-ligne
  }
}
