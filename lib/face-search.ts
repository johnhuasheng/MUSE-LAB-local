import type { FaceRegion } from "./face-region";
type Point = { x: number; y: number; z: number };

// Only for a failed whole-image pass on a sufficiently large source. Covers
// all pixels with overlap, bounded at 25 views; never magnifies source pixels.
export function faceSearchRegions(width: number, height: number): FaceRegion[] {
  if (![width, height].every(Number.isFinite) || width <= 0 || height <= 0 || Math.max(width, height) < 960) return [];
  const columns = width >= 2000 ? 3 : 2, rows = height >= 2000 ? 3 : 2;
  const tileWidth = Math.ceil(width / columns), tileHeight = Math.ceil(height / rows);
  const xs = Array.from({ length: columns * 2 - 1 }, (_, i) => Math.round((width - tileWidth) * i / (columns * 2 - 2)));
  const ys = Array.from({ length: rows * 2 - 1 }, (_, i) => Math.round((height - tileHeight) * i / (rows * 2 - 2)));
  return ys.flatMap(y => xs.map(x => ({ x, y, width: tileWidth, height: tileHeight })));
}

// Bound transient canvas memory for very large camera files. Downsampling a
// search view is allowed; source dimensions/measurements stay original, and a
// small image is never upscaled to pass the effective-pixel gate.
export function searchViewSize(region: FaceRegion): { width: number; height: number } {
  const scale = Math.min(1, 2048 / Math.max(region.width, region.height));
  return { width: Math.max(1, Math.round(region.width * scale)), height: Math.max(1, Math.round(region.height * scale)) };
}

export function completeRegionFace(points: Point[]): boolean {
  return points.length >= 468 && points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) && [10, 152, 234, 454].every(index => points[index].x >= .025 && points[index].x <= .975 && points[index].y >= .025 && points[index].y <= .975);
}

function box(points: Point[]) {
  const core = [10, 152, 234, 454].map(index => points[index]);
  const x = Math.min(...core.map(p => p.x)), y = Math.min(...core.map(p => p.y));
  const width = Math.max(...core.map(p => p.x)) - x, height = Math.max(...core.map(p => p.y)) - y;
  return { x, y, width, height };
}

// Spatial duplicate suppression, NOT identity recognition. Two separate face
// regions must remain distinct even if their looks/recipes happen to be alike.
export function mergeFaceCandidate<T extends Point>(existing: T[][], candidate: T[]): T[][] {
  if (candidate.length < 468 || candidate.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return existing;
  const b = box(candidate);
  if (b.width <= 0 || b.height <= 0) return existing;
  for (const face of existing) {
    const a = box(face);
    const overlap = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
    const union = a.width * a.height + b.width * b.height - overlap;
    const closeCenter = Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < Math.min(a.width, b.width) * .25 && Math.abs(a.y + a.height / 2 - b.y - b.height / 2) < Math.min(a.height, b.height) * .25;
    if (union > 0 && overlap / union > .5 && closeCenter) return existing;
  }
  return [...existing, candidate];
}
