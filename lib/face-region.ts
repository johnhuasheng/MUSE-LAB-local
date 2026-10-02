import type { FaceMetrics } from "./beauty-advice";

export type RegionCheck = "consistent" | "unstable" | "unavailable";
export type FaceRegion = { x: number; y: number; width: number; height: number };
type Point = { x: number; y: number; z: number };

// A second local view of the SAME source pixels, not an upscaled/enhanced photo.
// Include forehead, chin and cheek margins; preserve the original aspect ratio.
export function faceRegion(points: Point[], width: number, height: number): FaceRegion | null {
  if (points.length < 468 || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const xs = points.map(p => p.x * width), ys = points.map(p => p.y * height);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  if (right <= left || bottom <= top) return null;
  const x = Math.max(0, Math.floor(left - (right - left) * .22));
  const y = Math.max(0, Math.floor(top - (bottom - top) * .22));
  const endX = Math.min(width, Math.ceil(right + (right - left) * .22));
  const endY = Math.min(height, Math.ceil(bottom + (bottom - top) * .22));
  return endX > x && endY > y ? { x, y, width: endX - x, height: endY - y } : null;
}

export function projectRegionPoints<T extends Point>(points: T[], region: FaceRegion, width: number, height: number): T[] {
  return points.map(p => ({ ...p, x: (region.x + p.x * region.width) / width, y: (region.y + p.y * region.height) / height, z: p.z * region.width / width }));
}

// Agreement is an engineering sanity check, NOT statistical confidence or
// classification accuracy. Different crops can still share systematic errors.
const LIMITS = { faceRatio: .08, jawRatio: .06, templeRatio: .06, eyeSpacing: .04, eyeSpan: .04 } as const;
export function compareRegionMetrics(first: FaceMetrics, second: FaceMetrics): { status: RegionCheck; maxDelta: number } {
  let maxDelta = 0, consistent = true;
  for (const [key, tolerance] of Object.entries(LIMITS)) {
    const a = first[key as keyof typeof LIMITS], b = second[key as keyof typeof LIMITS];
    if (typeof a !== "number" || typeof b !== "number" || !Number.isFinite(a) || !Number.isFinite(b)) return { status: "unavailable", maxDelta: 0 };
    const delta = Math.abs(a - b);
    maxDelta = Math.max(maxDelta, delta);
    if (delta > tolerance) consistent = false;
  }
  return { status: consistent ? "consistent" : "unstable", maxDelta: Number(maxDelta.toFixed(4)) };
}
