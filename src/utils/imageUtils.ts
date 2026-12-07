/**
 * Compresses any File or existing data:image/* Data URL on an HTML5 canvas
 * so it stays well within Firestore's 1 MiB document size limit.
 */
export async function compressImageDataUrl(
  dataUrl: string,
  options: { maxDim?: number; initialQuality?: number; maxLengthChars?: number } = {}
): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/') || typeof document === 'undefined') {
    return dataUrl;
  }

  const maxLengthChars = options.maxLengthChars ?? 160_000;
  if (dataUrl.length <= maxLengthChars) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      const attempts: Array<{ dim: number; quality: number }> = [
        { dim: options.maxDim ?? 850, quality: options.initialQuality ?? 0.78 },
        { dim: 720, quality: 0.7 },
        { dim: 600, quality: 0.6 },
        { dim: 480, quality: 0.5 },
        { dim: 360, quality: 0.4 }
      ];

      let best = dataUrl;
      for (const attempt of attempts) {
        let { width, height } = img;
        if (width > attempt.dim || height > attempt.dim) {
          if (width > height) {
            height = Math.max(1, Math.round((height * attempt.dim) / width));
            width = attempt.dim;
          } else {
            width = Math.max(1, Math.round((width * attempt.dim) / height));
            height = attempt.dim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) break;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const encoded = canvas.toDataURL('image/jpeg', attempt.quality);
        if (encoded.length < best.length) {
          best = encoded;
        }
        if (encoded.length <= maxLengthChars) {
          resolve(encoded);
          return;
        }
      }

      resolve(best);
    };
    img.src = dataUrl;
  });
}

export function compressImageFileToDataUrl(
  file: File,
  options: { maxDim?: number; initialQuality?: number; maxLengthChars?: number } = {}
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = async (e) => {
      const raw = e.target?.result;
      if (typeof raw !== 'string') {
        reject(new Error('Invalid image format'));
        return;
      }
      const compressed = await compressImageDataUrl(raw, options);
      resolve(compressed);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Checks whether a gallery entry is valid (not a comma-split base64 fragment).
 */
export function isValidImageEntry(entry: string): boolean {
  const trimmed = (entry || '').trim();
  if (!trimmed) return false;
  // Reject broken prefixes left over from comma-splitting a data URL
  if (/^data:image\/[a-zA-Z0-9+.-]+;base64$/i.test(trimmed)) return false;
  if (trimmed.startsWith('/9j/') || trimmed.startsWith('iVBORw0KGgo')) return false;
  return true;
}

export function getUtf8ByteLength(obj: unknown): number {
  const json = JSON.stringify(obj);
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(json).length;
  }
  return json.length * 2;
}
