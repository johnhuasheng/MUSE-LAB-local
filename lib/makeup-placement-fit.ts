import type { FaceShapeId } from "./face-shape-fit.ts";
import { faceShapeProfile } from "./face-shape-fit.ts";
import { combineFaceFit, type FaceFullnessChoice } from "./face-fullness-fit.ts";
import { getMakeupVisualTargets, type MakeupVisualRecipe } from "./makeup-visual-targets.ts";

export type BlushDirection = "lift" | "horizontal" | "center" | "soft" | "unspecified";
export type PlacementFit = {
  status: "aligned" | "adjustable" | "reposition" | "unconfirmed";
  label: string; source: string; reference: string; personal: string;
  reason: string; changes: string[]; ruleBonus: number;
};
const directionLabels: Record<BlushDirection, string> = {
  lift: "斜上或外侧收束", horizontal: "横向展开", center: "中内侧集中",
  soft: "短弧柔和过渡", unspecified: "没有明确的固定走向",
};
const shapeDirections: Record<FaceShapeId, BlushDirection> = {
  round: "lift", square: "soft", oval: "unspecified", long: "horizontal",
  heart: "center", diamond: "center", pear: "lift",
};

// Read only the positive cheek recipe, not eye placement tags or a prohibited
// example after "不/避免". This is execution effort, not measured suitability.
export function referenceBlushDirection(target: string): BlushDirection {
  const positive = target.split(/不|避免|不能|而非/)[0];
  if (/斜上|斜向|向耳|外上|外高|上扬/.test(positive)) return "lift";
  if (/横向|横扫|横铺|跨颧/.test(positive)) return "horizontal";
  if (/中内|内侧|中段集中|面中集中|小范围集中/.test(positive)) return "center";
  if (/短弧|柔散|柔化|柔雾|融肤|淡晕/.test(positive)) return "soft";
  return "unspecified";
}

export function makeupPlacementFit(
  style: MakeupVisualRecipe, shapeId?: FaceShapeId | null,
  fullness: FaceFullnessChoice = "unspecified",
): PlacementFit {
  const reference = getMakeupVisualTargets(style)[2].target;
  const fit = combineFaceFit(shapeId, fullness);
  const native = referenceBlushDirection(reference);
  const expected = shapeId ? shapeDirections[shapeId] : "unspecified";
  const source = shapeId ? `${faceShapeProfile(shapeId).label}布局${fit?.volume ? `＋你确认的${fit.volume.label}面颊` : ""}`
    : fit?.volume ? `你确认的${fit.volume.label}面颊；轮廓尚未确定` : "轮廓与面颊尚未确认";
  const personal = fit?.blush || "先核对正脸轮廓；保留本款配色与质地，按本人颧骨定位";
  if (style.id === "apricot-under-eye-blush") return {
    status: "adjustable", label: "高颧横短色区 · 仅调整边界", source, reference,
    personal: "本人高颧横短杏粉色区，眼睑和鼻侧留白；脸型与面颊只收束边缘，不转成太阳穴斜拉",
    reason: `${source}只用于微调本款眼下高颧边缘，不能用通用脸型腮红走向替代；先保持特色范围，再按本人空间核对边界。`,
    changes: ["仅缩放高颧色区宽度及纵向高度，不改变脸型、面颊体积或妆色；身份保持", "眼睑下缘、鼻侧与鼻翼线以下保留皮肤间隙", ...(fullness === "lean" ? ["清瘦面颊不叠深修容，不填充面颊"] : [])], ruleBonus: 0,
  };
  const changes = [
    ...(fullness === "full" ? ["控制腮红色块宽度；高光不铺满面颊，不缩小真实体积"] : []),
    ...(fullness === "lean" ? ["颧骨中内侧柔和铺色；凹陷处不叠深修容，不填充面颊"] : []),
    ...(fullness === "balanced" ? ["服从本次轮廓走向；不额外叠加瘦脸式阴影"] : []),
    "眼眉唇沿本人实际位置执行；妆色、质地和身份保持",
  ];
  if (!shapeId) return { status: fit ? "adjustable" : "unconfirmed", label: fit ? "按面颊调整，轮廓待确认" : "先确认轮廓再比较位置", source, reference, personal, changes, ruleBonus: 0,
    reason: "没有确定轮廓时不增加脸型布局分；所有妆容仍可自选，不凭模特长相判断。" };
  if (native === "unspecified") return { status: "adjustable", label: "参考走向未定，按本人定位", source, reference, personal, changes, ruleBonus: 0,
    reason: `本款颊部配方没有明确固定走向，不能因为${source}就说原位置已经匹配；按本人颧骨定位，并保留该款配色与质地。` };
  const conflict = expected === "horizontal" && native === "lift"
    || expected === "lift" && (native === "horizontal" || native === "center")
    || expected === "center" && native === "lift";
  const aligned = expected === "unspecified" || native === expected
    || expected === "center" && native === "horizontal"
    || expected === "soft" && (native === "soft" || native === "center");
  const status = conflict ? "reposition" : aligned ? "aligned" : "adjustable";
  const reason = conflict
    ? `参考原走向偏${directionLabels[native]}；本次${source}先比较${directionLabels[expected]}，需要重排腮红位置，不能仅复制参考人物。`
    : aligned ? `参考原走向可作为${source}的起点；仍须按本人颧骨定位，不证明该妆容最好。`
      : `本款未固定为${directionLabels[expected]}；按${source}调整边界后比较，不必换色或改脸。`;
  if (conflict) changes.unshift(`把本款腮红从${directionLabels[native]}改为${directionLabels[expected]}；保留色相、饱和度和质地`);
  return { status, label: status === "aligned" ? "原走向可借鉴，按本人定位" : status === "reposition" ? "需要重排腮红走向" : "需要局部摆放调整",
    source, reference, personal, reason, changes, ruleBonus: aligned ? 1.4 : conflict ? -.8 : 0 };
}
