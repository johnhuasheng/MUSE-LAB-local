// Visible colour in this photograph, never race, ethnicity, nationality, true
// undertone or a foundation shade. Lighting/makeup/camera processing can shift it.
export const COMPLEXION_DEPTHS = [
  { id: "very-light", label: "很浅", lightness: 85 }, { id: "light", label: "偏浅", lightness: 75 },
  { id: "light-medium", label: "中浅", lightness: 65 }, { id: "medium", label: "中等", lightness: 54 },
  { id: "deep", label: "偏深", lightness: 42 }, { id: "very-deep", label: "很深", lightness: 27 },
] as const;
export type ComplexionDepth = (typeof COMPLEXION_DEPTHS)[number]["id"];
export type ComplexionChoice = "auto" | "off" | ComplexionDepth;
export type SkinUndertone = "unknown" | "warm" | "cool" | "neutral" | "olive";
export const UNDERTONES: Array<{ id: SkinUndertone; label: string }> = [
  { id: "unknown", label: "不确定" }, { id: "warm", label: "自己确认偏暖" }, { id: "cool", label: "自己确认偏冷" },
  { id: "neutral", label: "自己确认中性" }, { id: "olive", label: "自己确认橄榄调" },
];
export type RGB = [number, number, number];
export type PhotoComplexion = { usable: boolean; lightness: number | null; depth: ComplexionDepth | null; rgb: RGB | null; patches: number; spread: number; reason: string };
export type ComplexionTarget = { lightness: number; depth: ComplexionDepth; source: "photo" | "manual" };
const median = (values: number[]) => { const sorted = [...values].sort((a, b) => a - b); return sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2; };
export function photoLightness([r, g, b]: RGB) {
  const linear = (v: number) => v / 255 <= .04045 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4;
  const y = .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
  return 116 * (y > 216 / 24389 ? Math.cbrt(y) : (24389 / 27 * y + 16) / 116) - 16;
}
export function depthFromLightness(lightness: number): ComplexionDepth {
  return lightness >= 80 ? "very-light" : lightness >= 70 ? "light" : lightness >= 60 ? "light-medium" : lightness >= 48 ? "medium" : lightness >= 35 ? "deep" : "very-deep";
}
export function assessComplexionPatches(patches: RGB[][], geometryUsable = true): PhotoComplexion {
  const blocked = (reason: string, count = 0, spread = 0): PhotoComplexion => ({ usable: false, lightness: null, depth: null, rgb: null, patches: count, spread, reason });
  if (!geometryUsable) return blocked("人脸定位或角度受限，未自动采用照片肤色深浅；可自行校正，不影响自由选妆。");
  const summaries = patches.map(pixels => {
    const valid = pixels.filter(pixel => pixel.length === 3 && pixel.every(v => Number.isFinite(v) && v >= 0 && v <= 255));
    // Clipped highlights/deep shadows and strongly green/blue casts provide no
    // reliable comparison. There is no skin-colour threshold tied to ancestry.
    const kept = valid.filter(([r, g, b]) => Math.min(r, g, b) > 3 && Math.max(r, g, b) < 250 && g < r * 1.18 + 4 && b < r * 1.22 + 4);
    if (kept.length < 16 || kept.length < valid.length * .6) return null;
    const rgb = [0, 1, 2].map(i => median(kept.map(pixel => pixel[i]))) as RGB;
    return { rgb, l: photoLightness(rgb) };
  }).filter((item): item is { rgb: RGB; l: number } => item !== null);
  if (summaries.length < 3) return blocked("三处皮肤采样不足，或明显偏色/过曝；未自动采用肤色，建议自然光原照或手动校正。", summaries.length);
  const spread = Math.max(...summaries.map(item => item.l)) - Math.min(...summaries.map(item => item.l));
  if (spread > 18) return blocked("额部与两侧面颊明暗差异较大，可能有阴影、妆色或头发遮挡；请手动校正。", summaries.length, spread);
  const lightness = median(summaries.map(item => item.l));
  if (lightness < 12 || lightness > 94) return blocked("皮肤采样接近极暗/极亮，当前光线不足以比较；请手动校正。", summaries.length, spread);
  return { usable: true, lightness, depth: depthFromLightness(lightness), rgb: [0, 1, 2].map(i => median(summaries.map(item => item.rgb[i]))) as RGB, patches: summaries.length, spread,
    reason: "额部与两侧面颊本地采样的照片表观深浅；受妆色、光线、白平衡和滤镜影响，不是真实底调、种族或粉底色号。" };
}
export function resolveComplexion(choice: ComplexionChoice, photo: PhotoComplexion | null): ComplexionTarget | null {
  if (choice === "off") return null;
  if (choice === "auto") return photo?.usable && photo.lightness !== null && photo.depth ? { lightness: photo.lightness, depth: photo.depth, source: "photo" } : null;
  const manual = COMPLEXION_DEPTHS.find(item => item.id === choice);
  return manual ? { lightness: manual.lightness, depth: manual.id, source: "manual" } : null;
}
export function samplePhotoComplexion(image: HTMLImageElement, points: Array<{ x: number; y: number }>, geometryUsable = true): PhotoComplexion {
  const needed = [10, 151, 50, 205, 280, 425, 234, 454];
  if (needed.some(i => !points[i] || !Number.isFinite(points[i].x) || !Number.isFinite(points[i].y))) return assessComplexionPatches([], false);
  const width = image.naturalWidth, height = image.naturalHeight;
  const centres = [[10, 151], [50, 205], [280, 425]].map(([a, b]) => ({ x: (points[a].x + points[b].x) / 2, y: (points[a].y + points[b].y) / 2 }));
  const radius = Math.max(3, Math.min(24, Math.abs(points[234].x - points[454].x) * width * .025));
  const canvas = document.createElement("canvas"); canvas.width = 16; canvas.height = 16;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context || !width || !height) return assessComplexionPatches([], false);
  const patches = centres.map(centre => {
    const x = centre.x * width, y = centre.y * height;
    if (x - radius < 0 || y - radius < 0 || x + radius > width || y + radius > height) return [];
    context.clearRect(0, 0, 16, 16); context.drawImage(image, x - radius, y - radius, radius * 2, radius * 2, 0, 0, 16, 16);
    const rgba = context.getImageData(0, 0, 16, 16).data; const pixels: RGB[] = [];
    for (let i = 0; i < rgba.length; i += 4) if (rgba[i + 3] === 255) pixels.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
    return pixels;
  });
  return assessComplexionPatches(patches, geometryUsable);
}
export function complexionPlacementNotes(target?: ComplexionTarget | null, undertone: SkinUndertone = "unknown") {
  const depth = target && COMPLEXION_DEPTHS.find(item => item.id === target.depth)?.label;
  return ["保留图1原肤色、面颈色差和真实皮肤纹理；图2只供妆色与发型参考，不迁移参考人物的肤色或光照，不漂白、晒黑或用全图调色冒充上妆。",
    ...(target ? [`${target.source === "manual" ? "本人手动确认" : "当前照片估计"}肤色深浅为「${depth}」，只作为妆色对比起点，不是身份或粉底色号。${target.lightness < 48 ? "低饱和裸唇、浅粉与浅灰不能涂成发白灰膜；先保留本款色相，使用更显色但透明的薄层叠加，眉眼边缘按原肤色检查清楚。" : target.lightness >= 70 ? "深色眼影与唇线要保留本款层次，但边界从窄范围充分过渡，不用整脸加深或缩小轮廓替代妆效。" : "按原肤色保持本款色相、明暗层次和局部质地，不能只加一个全脸滤镜。"}`] : []),
    ...(undertone !== "unknown" ? [`本人自己确认的底调为「${UNDERTONES.find(item => item.id === undertone)?.label}」；保持所选妆容的指定色相，不自动换款。底妆沿图1面颈原色，局部眼颊唇可调整显色层数与透明度；照片采样不能证明该底调。`] : ["真实冷暖底调未确认，不从照片猜测；不自动改变已选妆容配色。"]),
  ];
}
