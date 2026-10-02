import { faceShapeProfile, type FaceShapeId } from "./face-shape-fit.ts";
import type { ContourPresetId, HairPresetId } from "./look-details.ts";

// User-selected visible cheek volume, never inferred body weight, BMI or health.
export type FaceFullnessId = "full" | "balanced" | "lean";
export type FaceFullnessChoice = "unspecified" | FaceFullnessId;
export const FACE_FULLNESS_PROFILES: Array<{
  id: FaceFullnessId; label: string; description: string; image: string;
  styleId: string; hairPreset: HairPresetId; placements: string[]; searchTerm: string; internationalTerm: string;
}> = [
  { id: "full", label: "偏饱满", description: "面颊体积较充盈、过渡较柔和；不等同于体重偏胖，也不等同于圆脸", image: "/references/face-fullness/full.webp", styleId: "milk-tea-rose", hairPreset: "crown-layers", placements: ["lift", "outerBlend", "softContour"], searchTerm: "饱满面颊 腮红位置", internationalTerm: "full cheeks blush placement" },
  { id: "balanced", label: "适中", description: "面颊充盈与轮廓转折居中；不是系统判定的标准脸或最佳状态", image: "/references/face-fullness/balanced.webp", styleId: "milk-tea-rose", hairPreset: "low-pony", placements: [], searchTerm: "自然面颊 妆色布局", internationalTerm: "natural cheeks makeup placement" },
  { id: "lean", label: "偏清瘦", description: "面颊体积较少、轮廓转折更明显；不等同于体重偏瘦或健康结论", image: "/references/face-fullness/lean.webp", styleId: "milk-tea-rose", hairPreset: "soft-waves", placements: ["centerFocus", "horizontal", "softContour"], searchTerm: "清瘦面颊 柔和腮红 避免深修容", internationalTerm: "lean cheeks soft blush no dark hollow contour" },
];

export function faceFullnessProfile(choice: FaceFullnessChoice = "unspecified") {
  return FACE_FULLNESS_PROFILES.find((profile) => profile.id === choice) ?? null;
}

export function combineFaceFit(shapeId?: FaceShapeId | null, fullness: FaceFullnessChoice = "unspecified") {
  const shape = shapeId ? faceShapeProfile(shapeId) : null;
  const volume = faceFullnessProfile(fullness);
  if (!shape && !volume) return null;
  const label = [shape?.label || "未确定轮廓", volume?.label].filter(Boolean).join(" · ");
  let blush = shape?.blush || "腮红沿本人颧骨自然展开，不复制模特的五官坐标";
  let contour = shape?.contour || "保留本人自然明暗，不用硬线重塑脸型";
  let hair = shape?.hair || "自然分缝与开放的脸周层次，不遮住五官";
  let hairPreset: HairPresetId = shape?.hairPreset || "natural-layers";
  let contourPreset: ContourPresetId = shape?.contourPreset || "soft";
  if (fullness === "full") {
    blush += "；在上述方向内控制色块宽度，颜色最清楚处放在上缘与中段，往外柔化，不把高光铺满充盈的面颊";
    contour += "；饱满面颊不画大面积深阴影，不以收窄真实软组织或下颌代替妆色变化";
    hair += shapeId === "long" ? "；仍保留耳侧侧向弧度，颅顶不堆高，面中两侧不堆厚重卷束" : "；发根适度支撑，脸周发束落到颧骨以下，不在面颊最充盈处堆厚重卷束";
    if (!shape || shapeId === "oval") hairPreset = "crown-layers";
    contourPreset = "soft";
  } else if (fullness === "lean") {
    blush += "；色块在颧骨中内侧柔和铺开，外侧凹陷处不叠深色，以渐淡边缘过渡，不以填充或膨胀面颊来实现";
    // Deliberately replace, not append to, a jaw-contour template for lean cheeks.
    contour = "面颊凹陷处、颧骨下缘与已明显的下颌转折不再叠深修容；只在凸起的颧骨中内侧局部提亮，保留清瘦轮廓和真实面颊体积";
    hair += "；颞侧和耳侧用轻柔波纹保留空气感，不把两侧拉直贴平，不用头发遮住五官或伪造填充效果";
    hairPreset = shapeId === "long" ? "side-volume" : "soft-waves";
    contourPreset = "none";
  } else if (fullness === "balanced") {
    blush += "；按这次轮廓的横向或斜上方向保持自然渐变，不额外套用瘦脸或填充式布局";
    contour += "；明暗保持低对比，不因为选择适中而增加修容浓度";
    hair += "；发量重心服从本次轮廓，不额外堆高或遮脸";
  }
  return { label, blush, contour, hair, hairPreset, contourPreset, shape, volume,
    boundary: "面部饱满度由本人手动选择，只用于妆色位置和头发外轮廓建议；不判断体重、BMI或健康。保留本人原有面颊体积，不瘦脸、填脸或改变骨相。" };
}
