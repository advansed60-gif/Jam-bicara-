import { ClockDesign } from '../data/clocks';

const cleanedCache = new Map<string, string>();

function degToRad(deg: number): number {
  return ((deg - 90) * Math.PI) / 180;
}

function getBilinearPixel(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  fx: number,
  fy: number
): [number, number, number, number] {
  const x0 = Math.max(0, Math.min(w - 1, Math.floor(fx)));
  const y0 = Math.max(0, Math.min(h - 1, Math.floor(fy)));
  const x1 = Math.max(0, Math.min(w - 1, x0 + 1));
  const y1 = Math.max(0, Math.min(h - 1, y0 + 1));
  const tx = fx - x0;
  const ty = fy - y0;

  const i00 = (y0 * w + x0) * 4;
  const i10 = (y0 * w + x1) * 4;
  const i01 = (y1 * w + x0) * 4;
  const i11 = (y1 * w + x1) * 4;

  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (let c = 0; c < 4; c++) {
    const top = data[i00 + c] * (1 - tx) + data[i10 + c] * tx;
    const bot = data[i01 + c] * (1 - tx) + data[i11 + c] * tx;
    out[c] = Math.round(top * (1 - ty) + bot * ty);
  }
  return out;
}

/**
 * Membersihkan jarum jam statis bawaan gambar asli pada elemen canvas lokal
 * sambil mempertahankan bingkai, angka, marmer, ukiran, dan permata 100% utuh.
 */
export async function getCleanedClockImage(clock: ClockDesign): Promise<string> {
  const cached = cleanedCache.get(clock.id);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || clock.width;
        const h = img.naturalHeight || clock.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(clock.image);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const srcData = ctx.getImageData(0, 0, w, h);
        const dstData = ctx.createImageData(srcData);
        dstData.data.set(srcData.data);

        const cx = (clock.cxPct / 100) * w;
        const cy = (clock.cyPct / 100) * h;
        const dialR = (clock.dialRadiusPctOfWidth / 100) * w;

        const src = srcData.data;
        const dst = dstData.data;

        if (clock.healMode === 'solid-disc') {
          // Untuk jam rangka berlian pelangi: bagian dalam adalah cakram emas satin murni
          const cleanR = dialR * 0.85;
          const sampleR = dialR * 0.72;
          // Ambil profil radial rata-rata dari sudut bersih (menghindari 58 deg dan 302 deg)
          const minX = Math.max(0, Math.floor(cx - cleanR));
          const maxX = Math.min(w - 1, Math.ceil(cx + cleanR));
          const minY = Math.max(0, Math.floor(cy - cleanR));
          const maxY = Math.min(h - 1, Math.ceil(cy + cleanR));

          for (let y = minY; y <= maxY; y++) {
            for (let x = minX; x <= maxX; x++) {
              const dx = x - cx;
              const dy = y - cy;
              const dist = Math.hypot(dx, dy);
              if (dist <= cleanR) {
                // Gunakan piksel dari sudut yang bersih (+120 deg dari sudut sekarang jika berada dekat 58 atau 302)
                let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
                if (angle < 0) angle += 360;

                const nearStaticHand =
                  Math.abs(((angle - 58 + 540) % 360) - 180) < 16 ||
                  Math.abs(((angle - 302 + 540) % 360) - 180) < 18 ||
                  Math.abs(((angle - 238 + 540) % 360) - 180) < 12 ||
                  Math.abs(((angle - 122 + 540) % 360) - 180) < 12 ||
                  dist < dialR * 0.16;

                if (nearStaticHand) {
                  // Sample clean radial match at 180° (or 150° if near center)
                  const safeAngle = dist < dialR * 0.22 ? 150 : (angle + 90) % 360;
                  const safeRad = degToRad(safeAngle);
                  const rSample = Math.min(sampleR, Math.max(dist, dialR * 0.28));
                  const sx = cx + rSample * Math.cos(safeRad);
                  const sy = cy + rSample * Math.sin(safeRad);
                  const px = getBilinearPixel(src, w, h, sx, sy);
                  const idx = (y * w + x) * 4;
                  dst[idx] = px[0];
                  dst[idx + 1] = px[1];
                  dst[idx + 2] = px[2];
                }
              }
            }
          }
        } else {
          // Corridor & Symmetrical Inner healing
          for (const ray of clock.staticHands) {
            const rad = degToRad(ray.angleDeg);
            const ux = Math.cos(rad);
            const uy = Math.sin(rad);
            const nx = -uy;
            const ny = ux;

            const minT = -(ray.tailRadiusRatio ?? 0.16) * dialR;
            const maxT = ray.maxRadiusRatio * dialR;
            const hw = ray.halfWidthPx;

            const xStart = Math.max(0, Math.floor(cx - dialR));
            const xEnd = Math.min(w - 1, Math.ceil(cx + dialR));
            const yStart = Math.max(0, Math.floor(cy - dialR));
            const yEnd = Math.min(h - 1, Math.ceil(cy + dialR));

            for (let y = yStart; y <= yEnd; y++) {
              for (let x = xStart; x <= xEnd; x++) {
                const dx = x - cx;
                const dy = y - cy;
                const t = dx * ux + dy * uy; // projection along hand ray
                if (t < minT || t > maxT) continue;

                const d = dx * nx + dy * ny; // perpendicular distance from hand centerline
                // Taper half-width smoothly near the tip
                const tipFactor = t > maxT * 0.85 ? 0.65 : 1;
                const localHw = hw * tipFactor;
                if (Math.abs(d) > localHw) continue;

                const rDist = Math.hypot(dx, dy);
                const idx = (y * w + x) * 4;

                if (
                  clock.healMode === 'symmetrical-inner' &&
                  clock.symmetricalRadiusRatio &&
                  rDist < clock.symmetricalRadiusRatio * dialR
                ) {
                  // Clone from a clean rotated quadrant (+90 deg or +180 deg)
                  const step = clock.symmetricalStepDeg ?? 90;
                  let bestPixel: [number, number, number, number] | null = null;
                  for (const offsetDeg of [step, -step, 180]) {
                    const oRad = (offsetDeg * Math.PI) / 180;
                    const rx = cx + dx * Math.cos(oRad) - dy * Math.sin(oRad);
                    const ry = cy + dx * Math.sin(oRad) + dy * Math.cos(oRad);
                    // Verify rotated angle isn't on another static hand
                    let rotAngle = (Math.atan2(ry - cy, rx - cx) * 180) / Math.PI + 90;
                    if (rotAngle < 0) rotAngle += 360;
                    const hitsHand = clock.staticHands.some((hRay) => {
                      const diff = Math.abs(((rotAngle - hRay.angleDeg + 540) % 360) - 180);
                      return diff < 12;
                    });
                    if (!hitsHand) {
                      bestPixel = getBilinearPixel(src, w, h, rx, ry);
                      break;
                    }
                  }
                  if (bestPixel) {
                    const edgeBlend = Math.min(1, (localHw - Math.abs(d)) / 3.5);
                    dst[idx] = Math.round(dst[idx] * (1 - edgeBlend) + bestPixel[0] * edgeBlend);
                    dst[idx + 1] = Math.round(dst[idx + 1] * (1 - edgeBlend) + bestPixel[1] * edgeBlend);
                    dst[idx + 2] = Math.round(dst[idx + 2] * (1 - edgeBlend) + bestPixel[2] * edgeBlend);
                    continue;
                  }
                }

                // Perpendicular clean edge interpolation
                const sampleOffset = localHw + 3;
                const pxPos = getBilinearPixel(
                  src,
                  w,
                  h,
                  cx + t * ux + sampleOffset * nx,
                  cy + t * uy + sampleOffset * ny
                );
                const pxNeg = getBilinearPixel(
                  src,
                  w,
                  h,
                  cx + t * ux - sampleOffset * nx,
                  cy + t * uy - sampleOffset * ny
                );
                const alpha = (d + localHw) / (2 * localHw); // 0 at -hw, 1 at +hw
                const interpR = pxNeg[0] * (1 - alpha) + pxPos[0] * alpha;
                const interpG = pxNeg[1] * (1 - alpha) + pxPos[1] * alpha;
                const interpB = pxNeg[2] * (1 - alpha) + pxPos[2] * alpha;

                // Soft feather at edges of corridor
                const feather = Math.min(1, (localHw - Math.abs(d)) / 2.5);
                dst[idx] = Math.round(dst[idx] * (1 - feather) + interpR * feather);
                dst[idx + 1] = Math.round(dst[idx + 1] * (1 - feather) + interpG * feather);
                dst[idx + 2] = Math.round(dst[idx + 2] * (1 - feather) + interpB * feather);
              }
            }
          }
        }

        ctx.putImageData(dstData, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        cleanedCache.set(clock.id, dataUrl);
        resolve(dataUrl);
      } catch {
        resolve(clock.image);
      }
    };
    img.onerror = () => resolve(clock.image);
    img.src = clock.image;
  });
}
