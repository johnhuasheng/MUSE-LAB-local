import type { FaceMetrics } from "./beauty-advice.ts";
import type { HairPresetId, ContourPresetId } from "./look-details.ts";
import { eyeSpacingEvidence, featurePlacementNotes } from "./face-geometry.ts";

export type FaceShapeId = "round" | "square" | "oval" | "long" | "heart" | "diamond" | "pear";
export type FaceShapeChoice = "auto" | FaceShapeId;
export type FaceShapeProfile = {
  id: FaceShapeId; label: string; english: string; outline: string;
  image: string; styleId: string; hairPreset: HairPresetId; contourPreset: ContourPresetId;
  blush: string; contour: string; hair: string; avoid: string;
  placements: string[]; preferredStyles: string[];
};

// Styling hypotheses for comparison, NOT clinical categories or validated fit scores.
export const FACE_SHAPE_PROFILES: FaceShapeProfile[] = [
  { id: "round", label: "圆形", english: "ROUND", outline: "纵向较紧凑，脸颊与下颌边界较圆润", image: "/references/face-shapes/round.webp", styleId: "cat-eye", hairPreset: "crown-layers", contourPreset: "lift", blush: "腮红从颧骨中段向耳前斜上收束，眼下保留空白，不把同一色块铺满整个圆形面中", contour: "颧骨下缘和下颌外缘只做柔和渐变，保留本人圆润轮廓，不画出虚假的尖下巴", hair: "颅顶轻蓬松，脸周层次落在颧骨以下，长 S 弯向下延伸，不遮眼眉", avoid: "不靠瘦脸或加高头骨制造变化；不要求每个圆形轮廓都画浓妆", placements: ["lift", "outerBlend"], preferredStyles: ["cat-eye", "latte-cocoa", "milk-tea-rose"] },
  { id: "square", label: "方形", english: "SQUARE", outline: "下颌较宽，转角比圆形轮廓更明显", image: "/references/face-shapes/square.webp", styleId: "milk-tea-rose", hairPreset: "jaw-layers", contourPreset: "jaw", blush: "腮红放在颧骨上缘，以短弧向外过渡，边缘柔和，不在下颌角画硬斜线", contour: "下颌角外侧少量低对比妆影，晕开边界，保留真实方形下颌，不把骨相抹成鹅蛋脸", hair: "轻侧分配柔软 S 弯，脸周层次延伸到下颌以下，避免厚重发尾齐切在下颌最宽处", avoid: "不把方形轮廓当缺点；不用大面积深修容遮掉两侧脸", placements: ["softContour", "lift"], preferredStyles: ["milk-tea-rose", "soft-korean", "latte-cocoa"] },
  { id: "oval", label: "鹅蛋形", english: "OVAL", outline: "纵横较均衡，下颌平缓收窄", image: "/references/face-shapes/oval.webp", styleId: "rosy-clean", hairPreset: "natural-layers", contourPreset: "soft", blush: "腮红在颧骨上缘自然展开，可比较横向与斜上两种重心；不为套模板强行改脸", contour: "保留自然立体感，高光集中颧骨上缘，不额外制造强下颌阴影", hair: "自然分缝与轻层次，发根适度支撑，依据喜好比较披发和收发", avoid: "不假设鹅蛋形适合所有风格；仍按眼部比例、场合与浓淡筛选", placements: ["innerLight", "centerFocus"], preferredStyles: ["rosy-clean", "clean-skin", "milk-tea-rose"] },
  { id: "long", label: "长形", english: "OBLONG", outline: "纵向较修长，面中或下半脸较长", image: "/references/face-shapes/long.webp", styleId: "japanese-apricot", hairPreset: "side-volume", contourPreset: "horizontal", blush: "腮红在面中横向展开，集中颧骨中段，避免全部斜拉到太阳穴而进一步强调纵向", contour: "鼻梁高光不过长，下巴使用低对比过渡；只调整妆色布局，不缩短真实脸长", hair: "耳侧到下颌有侧向蓬松，锁骨长度柔卷，颅顶适度而非堆高；如试刘海不要遮眼眉", avoid: "不要只把颅顶抬高并把两侧拉直贴脸；不要缩短头骨", placements: ["horizontal", "centerFocus"], preferredStyles: ["japanese-apricot", "rose-date", "sunset-peach"] },
  { id: "heart", label: "心形", english: "HEART", outline: "上部较宽，下颌收窄，下巴较小", image: "/references/face-shapes/heart.webp", styleId: "peach-glow", hairPreset: "curtain-layers", contourPreset: "soft", blush: "腮红集中颧骨中内侧，向外柔化但不大幅铺到本来较宽的太阳穴", contour: "额侧只做低对比渐变，下巴不再加深收窄；原下颌和小下巴完整保留", hair: "上部不堆高，颧骨下方到下颌有柔弯与轻盈发量，侧分或较长八字发束不遮五官", avoid: "不要把下巴修得更尖，不复制参考人物的额头宽度或发际线", placements: ["centerFocus", "horizontal"], preferredStyles: ["peach-glow", "rosy-clean", "rose-date"] },
  { id: "diamond", label: "菱形", english: "DIAMOND", outline: "颧骨相对最宽，颞侧与下颌较窄", image: "/references/face-shapes/diamond.webp", styleId: "soft-korean", hairPreset: "soft-waves", contourPreset: "soft", blush: "腮红靠颧骨中内侧柔和展开，最外侧颧骨峰不叠高饱和硬色块", contour: "颧骨下缘充分晕开，颞侧保留自然亮度，不画深硬线突出本来明显的颧骨", hair: "颞侧与下颌附近保留柔软波纹和轻发量，不把两侧头发完全贴平", avoid: "不磨平颧骨，不改变本人骨相；不要靠侧面全黑阴影制造窄脸", placements: ["softContour", "centerFocus"], preferredStyles: ["soft-korean", "milk-tea-rose", "clean-skin"] },
  { id: "pear", label: "梨形／三角形", english: "PEAR", outline: "上部较窄，下颌与下半脸较宽", image: "/references/face-shapes/pear.webp", styleId: "champagne-party", hairPreset: "crown-layers", contourPreset: "jaw", blush: "腮红重心放在颧骨上缘，不把腮红大片下拉到宽下颌；眼部可作主重点", contour: "下颌外缘柔和低对比妆影，保留真实宽下颌，额侧不过度加深", hair: "颞侧和上部适度空气感，层次发尾低于下颌，不在最宽处堆厚重齐切发尾", avoid: "不把梨形误当心形；不靠缩窄下颌或复制模特头骨实现效果", placements: ["innerLight", "softContour", "lift"], preferredStyles: ["champagne-party", "cat-eye", "latte-cocoa"] },
];

export function faceShapeProfile(id: FaceShapeId): FaceShapeProfile {
  return FACE_SHAPE_PROFILES.find((profile) => profile.id === id)!;
}

export type FaceShapeSuggestion = { primary: FaceShapeId | null; alternatives: FaceShapeId[]; nearby: FaceShapeId[]; boundary: boolean; viewConflict?: boolean; note: string };

// A deterministic engineering guard around the existing rule thresholds. The
// +/- .01 neighbourhood is NOT a measured error range or confidence interval.
// Agreement here does not validate a face-shape category or makeup suitability.
export const FACE_SHAPE_RULE_NEIGHBOURHOOD = .01;

function classifyOutline(metrics: FaceMetrics): FaceShapeId {
  const temple = metrics.templeRatio;
  const jaw = metrics.jawRatio;
  let primary: FaceShapeId;
  if (metrics.faceRatio > 1.27) primary = "long";
  else if (Number.isFinite(temple) && temple! < .83 && jaw >= .79) primary = "pear";
  else if (jaw >= .79) primary = "square";
  else if (metrics.faceRatio < 1.16) primary = "round";
  // A narrow upper outline and jaw can also have a large width difference;
  // require a relatively wide upper outline before suggesting heart-shaped.
  else if (Number.isFinite(temple) && temple! >= .85 && temple! - jaw > .10 && jaw < .78) primary = "heart";
  else if (Number.isFinite(temple) && temple! < .845 && jaw < .78) primary = "diamond";
  else primary = "oval";
  return primary;
}

export function suggestFaceShape(metrics: FaceMetrics): FaceShapeSuggestion {
  if (!Number.isFinite(metrics.faceRatio) || !Number.isFinite(metrics.jawRatio) || metrics.faceRatio < .85 || metrics.faceRatio > 1.8 || metrics.jawRatio < .45 || metrics.jawRatio > 1.02) return { primary: null, alternatives: [], nearby: [], boundary: false, note: "没有足够的有效测量，不能自动推测轮廓；仍可按偏好试妆，手动校正是可选补充。" };
  const primary = classifyOutline(metrics);
  const nearby = new Set<FaceShapeId>();
  const offsets = [-FACE_SHAPE_RULE_NEIGHBOURHOOD, 0, FACE_SHAPE_RULE_NEIGHBOURHOOD];
  for (const faceOffset of offsets) for (const jawOffset of offsets) for (const templeOffset of Number.isFinite(metrics.templeRatio) ? offsets : [0]) {
    const candidate = classifyOutline({ ...metrics, faceRatio: metrics.faceRatio + faceOffset, jawRatio: metrics.jawRatio + jawOffset, templeRatio: Number.isFinite(metrics.templeRatio) ? metrics.templeRatio! + templeOffset : metrics.templeRatio });
    if (candidate !== primary) nearby.add(candidate);
  }
  // Agreement within a numeric tolerance does NOT imply classification agrees:
  // .78 and .80 jaw ratios can pass a crop check while crossing a rule boundary.
  const cross = metrics.outlineCrossCheck;
  let viewConflict = false;
  if (cross && Number.isFinite(cross.faceRatio) && Number.isFinite(cross.jawRatio) && cross.faceRatio >= .85 && cross.faceRatio <= 1.8 && cross.jawRatio >= .45 && cross.jawRatio <= 1.02) {
    const checked = { ...metrics, ...cross, outlineCrossCheck: undefined };
    const checkedSuggestion = suggestFaceShape(checked);
    viewConflict = checkedSuggestion.primary !== primary || checkedSuggestion.boundary;
    for (const id of [checkedSuggestion.primary, ...checkedSuggestion.nearby]) if (id && id !== primary) nearby.add(id);
  }
  const alternatives: Record<FaceShapeId, FaceShapeId[]> = { round: ["oval", "square"], square: ["round", "pear"], oval: ["long", "heart"], long: ["oval", "square"], heart: ["oval", "diamond"], diamond: ["heart", "oval"], pear: ["square", "round"] };
  const boundary = nearby.size > 0;
  return { primary, alternatives: alternatives[primary], nearby: [...nearby], boundary, viewConflict, note: `${viewConflict ? "同图原始取景与人脸局部核对的分类未完全一致，不能因数值差异较小就当作稳定单一脸型。" : ""}${boundary ? "接近规则分界：系统保留主要与相邻候选，已暂停自动轮廓加分与专属布局；无需先选脸型，也能继续按本人位置和偏好试妆。分界检查只是工程保护，不是误差估计或置信度。" : ""}仅为二维关键点的试用规则，未做脸型分类准确率校准。颞侧宽不等于真实额头或发际线宽；角度、遮挡与镜头会影响结果，判断不对时可手动校正，不明确时比较相邻轮廓。` };
}

// Describe what the automatic rule actually used, without converting these
// ratios into a probability or claiming they measure the hairline/cheek volume.
export function automaticOutlineEvidence(metrics: FaceMetrics, geometryReliable = true) {
  const suggestion = geometryReliable ? suggestFaceShape(metrics) : null;
  if (!suggestion?.primary) return { candidates: [] as FaceShapeId[], title: "暂时不能自动区分轮廓", basis: ["本次照片缺少可用的比例证据；仍可按妆容偏好浏览，不要求必须手动选脸型。"], stable: false };
  const candidates = [suggestion.primary, ...(suggestion.boundary ? suggestion.nearby : [])];
  const primary = faceShapeProfile(suggestion.primary);
  return {
    candidates, stable: !suggestion.boundary,
    title: suggestion.boundary ? `更接近${candidates.map(id => faceShapeProfile(id).label).join("／")}之间` : `系统倾向：${primary.label}`,
    basis: [
      `纵横比例 ${metrics.faceRatio.toFixed(2)}；下颌横向约为脸宽的 ${(metrics.jawRatio * 100).toFixed(1)}%${Number.isFinite(metrics.templeRatio) ? `；颞侧约 ${(metrics.templeRatio! * 100).toFixed(1)}%` : "（颞侧未测得）"}。`,
      `主候选的规则特征：${primary.outline}。${suggestion.viewConflict ? "两次本地取景未稳定落到同一规则区间，因此不强行选定其中一类；直接使用保守的本人位置方案。" : suggestion.boundary ? "小幅改变比例会切换到相邻候选，因此不强行选定其中一类；直接使用保守的本人位置方案。" : "目前小幅规则邻域检查未切换分类，可先自动采用此布局；不满意再校正。"}`,
      ...(metrics.outlineCrossCheck ? [suggestion.viewConflict ? "同一原图的两次本地取景检测没有稳定落到同一规则区间；比例仍能用于局部定位，但不强选单一轮廓。" : "同一原图与人脸局部的两次检测给出一致规则候选；这种复核不是分类准确率证明。"] : []),
      ...(Number.isFinite(metrics.chinWidthRatio) ? [`下部轮廓同高度截面宽约占脸宽 ${(metrics.chinWidthRatio! * 100).toFixed(1)}%；用于核对收窄走向，不代表下巴骨相或饱满度分类。`] : []),
    ],
  };
}

export function resolveFaceShape(metrics: FaceMetrics, choice: FaceShapeChoice = "auto") {
  if (choice !== "auto") return choice;
  const suggestion = suggestFaceShape(metrics);
  return suggestion.boundary ? null : suggestion.primary;
}

export function faceShapePlacementNotes(metrics: FaceMetrics, id: FaceShapeId): string[] {
  const profile = faceShapeProfile(id);
  return [
    `本次选择${profile.label}轮廓布局，作为妆色位置参考，不把它当固定身份或改变脸型的目标。`,
    `腮红位置：${profile.blush}。保留所选妆容的腮红色相与质地，只改变摆放位置和边缘。`,
    `脸周修饰：${profile.contour}。`,
    eyeSpacingEvidence(metrics).direction === "wide" ? "本次眼间距相对本人眼宽留白较多，眼尾不无限外拉，眼头只执行本款局部配色，不自动加白色高光，不移动眼睛或改变眉间距。" : "眼部按本人活动眼皮与眼窝放置所选眼影，眼线沿真实睫毛根；不因为脸型模板而放大或拉长眼睛。",
    ...featurePlacementNotes(metrics),
  ];
}
