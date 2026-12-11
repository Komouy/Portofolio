export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  byteSize: number;
  format: 'webp' | 'jpeg';
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_DIMENSION = 800;

/**
 * Compress an uploaded image using URL.createObjectURL (zero base64 heap spike),
 * high-quality canvas downscaling, and WebP encoding with JPEG fallback.
 */
export async function compressImageFile(file: File): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (PNG, JPG, WebP, atau GIF).');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Ukuran file maksimal 10 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);

    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
      if (w > h) {
        h = Math.max(1, Math.round((h * MAX_DIMENSION) / w));
        w = MAX_DIMENSION;
      } else {
        w = Math.max(1, Math.round((w * MAX_DIMENSION) / h));
        h = MAX_DIMENSION;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, w);
    canvas.height = Math.max(1, h);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser gagal menginisialisasi kanvas gambar.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Prefer WebP for ~30% smaller localStorage footprint; fall back to JPEG if unsupported
    let format: 'webp' | 'jpeg' = 'webp';
    let dataUrl = canvas.toDataURL('image/webp', 0.82);

    if (!dataUrl.startsWith('data:image/webp')) {
      format = 'jpeg';
      // Re-composite onto dark surface so transparent PNGs don't get harsh black artifacts
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#1c1914';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    }

    const base64Part = dataUrl.split(',')[1] || '';
    const byteSize = Math.ceil((base64Part.length * 3) / 4);

    return {
      dataUrl,
      width: canvas.width,
      height: canvas.height,
      byteSize,
      format
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Format gambar rusak atau tidak didukung browser.'));
    img.src = src;
  });
}
