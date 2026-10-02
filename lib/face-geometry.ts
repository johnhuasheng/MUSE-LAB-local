import type { FaceMetrics } from "./beauty-advice.ts";

type Point = { x: number; y: number };
const LEFT = [10, 109, 67, 103, 54, 21, 162, 127, 234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152];
const RIGHT = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152];
const round = (value: number) => Number(value.toFixed(4));

// Original pixels only. Distances remain roll/scale/mirror invariant; transverse
// outline widths interpolate left/right at the SAME eye-aligned height rather
// than equating differently placed landmark pairs to a silhouette width.
export function extractFaceMetrics(points: Point[], width: number, height: number): FaceMetrics {
  if (points.length < 468 || width <= 0 || height <= 0 || !Number.isFinite(width + height) || points.some(p => !Number.isFinite(p.x + p.y))) throw new Error("面部关键点或原图尺寸不完整，不能计算比例。");
  const pixel = (i: number) => ({ x: points[i].x * width, y: points[i].y * height });
  const distance = (a: number, b: number) => { const p = pixel(a), q = pixel(b); return Math.hypot(p.x - q.x, p.y - q.y); };
  const faceWidth = distance(234, 454), faceHeight = distance(10, 152);
  const eyeGap = distance(133, 362), leftEye = distance(33, 133), rightEye = distance(362, 263);
  const eyeWidth = (leftEye + rightEye) / 2, mouthWidth = distance(61, 291);
  if (Math.min(faceWidth, faceHeight, eyeWidth, mouthWidth) <= 0) throw new Error("面部关键点重叠，不能计算有效比例。");
  const leftCenter = { x: (pixel(33).x + pixel(133).x) / 2, y: (pixel(33).y + pixel(133).y) / 2 };
  const rightCenter = { x: (pixel(362).x + pixel(263).x) / 2, y: (pixel(362).y + pixel(263).y) / 2 };
  const axisLength = Math.hypot(rightCenter.x - leftCenter.x, rightCenter.y - leftCenter.y);
  if (!Number.isFinite(axisLength) || axisLength <= 0) throw new Error("双眼定位重叠，不能建立本人位置坐标。");
  const ux = (rightCenter.x - leftCenter.x) / axisLength, uy = (rightCenter.y - leftCenter.y) / axisLength;
  const verticalSign = -((pixel(152).x - pixel(10).x) * uy) + ((pixel(152).y - pixel(10).y) * ux) >= 0 ? 1 : -1;
  const aligned = (i: number) => { const p = pixel(i); return { x: p.x * ux + p.y * uy, y: (-p.x * uy + p.y * ux) * verticalSign }; };
  const top = aligned(10), bottom = aligned(152);
  const section = (chain: number[], y: number) => {
    const intersections: number[] = [];
    for (let i = 1; i < chain.length; i++) {
      const a = aligned(chain[i - 1]), b = aligned(chain[i]);
      if (y >= Math.min(a.y, b.y) && y <= Math.max(a.y, b.y) && Math.abs(b.y - a.y) > 1e-6) intersections.push(a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y));
    }
    return intersections.length === 1 ? intersections[0] : null;
  };
  const chinY = top.y + (bottom.y - top.y) * .9;
  const l = section(LEFT, chinY), r = section(RIGHT, chinY);
  const chin = axisLength > 0 && bottom.y > top.y && l !== null && r !== null ? Math.abs(r - l) / faceWidth : NaN;
  const midface = (aligned(2).y - (aligned(145).y + aligned(374).y) / 2) / faceHeight;
  return {
    faceRatio: round(faceHeight / faceWidth), lowerFace: round(distance(2, 152) / faceHeight),
    eyeSpacing: round(eyeGap / faceWidth), eyeSpan: round(eyeWidth / faceWidth),
    noseWidth: round(distance(98, 327) / faceWidth), mouthWidth: round(mouthWidth / faceWidth),
    lipFullness: round(distance(0, 17) / mouthWidth), jawRatio: round(distance(172, 397) / faceWidth),
    templeRatio: round(distance(54, 284) / faceWidth), eyeGapToEyeWidth: round(eyeGap / eyeWidth),
    chinWidthRatio: Number.isFinite(chin) && chin > 0 && chin < 1 ? round(chin) : undefined,
    mouthOpenRatio: round(distance(13, 14) / mouthWidth),
    lowerLipSurfaceRatio: round(distance(14, 17) / mouthWidth),
    midfaceSpaceRatio: Number.isFinite(midface) && midface >= .03 && midface <= .4 ? round(midface) : undefined,
  };
}

export function eyeSpacingEvidence(metrics: FaceMetrics, geometryReliable = true) {
  if (!geometryReliable) return { direction: "unknown" as const, basis: "照片比例受限，不使用眼间距判断。" };
  const ratio = metrics.eyeGapToEyeWidth;
  if (ratio === undefined) return { direction: Number.isFinite(metrics.eyeSpacing) && metrics.eyeSpacing > 0 && metrics.eyeSpacing < .6 ? metrics.eyeSpacing >= .24 ? "wide" as const : "narrow" as const : "unknown" as const, basis: "仅有眼间距占脸宽的旧测量；不据此改变五官。" };
  if (!Number.isFinite(ratio) || ratio < .2 || ratio > 3) return { direction: "unknown" as const, basis: "眼宽归一化比例无效，暂停此项位置建议。" };
  const direction = ratio < .8 ? "narrow" as const : ratio > 1.2 ? "wide" as const : "balanced" as const;
  return { direction, basis: `眼间距约为本人平均眼宽的 ${ratio.toFixed(2)} 倍（工程比较，不是审美标准）` };
}

export function featurePlacementNotes(metrics: FaceMetrics, geometryReliable = true): string[] {
  if (!geometryReliable) return [];
  const eye = eyeSpacingEvidence(metrics);
  const notes: string[] = [];
  if (metrics.eyeGapToEyeWidth !== undefined && eye.direction !== "unknown") notes.push(`${eye.basis}：${eye.direction === "wide" ? "眼尾保持短而受控，内眼角只执行本款已有配色，不凭空加白色高光" : eye.direction === "narrow" ? "内眼角保留透气边界，不堆大面积深色或亮白色；外段仍按本款技法柔化，不强加长翼" : "不因旧的脸宽阈值强加眼头提亮或拉长眼尾，按本款原有眼部重心执行"}；不移动眼角、不改变眼距或眼睛大小。`);
  if (Number.isFinite(metrics.mouthOpenRatio) && metrics.mouthOpenRatio! > .12) notes.push("本次有可测张口／微笑开口：不把张口时的唇厚与嘴宽当静态唇形，不据此扩唇、缩嘴或改变表情；沿原图真实唇缘和可见唇面上色。");
  return notes;
}
