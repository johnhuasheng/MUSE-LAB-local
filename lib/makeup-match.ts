import type { FaceMetrics } from "./beauty-advice";
import type { MakeupStyle } from "./makeup-catalog";
import { makeupTutorialTargets } from "./makeup-tutorial-targets.ts";
import { complexionPlacementNotes, type ComplexionTarget, type SkinUndertone } from "./photo-complexion.ts";
import { personalEyeTechniqueFit, type EyeTechniqueFit } from "./eye-technique-fit.ts";
import { personalLipTechniqueFit } from "./lip-technique-fit.ts";
import { personalCheekTechniqueFit } from "./cheek-technique-fit.ts";

export type MakeupFocus = "auto" | "eyes" | "lips" | "cheeks" | "balanced";
export type EyelidSpace = "unknown" | "limited" | "open";
export type MatchContext = { focus?: MakeupFocus; eyelid?: EyelidSpace; geometryReliable?: boolean; contourReliable?: boolean; complexion?: ComplexionTarget | null; undertone?: SkinUndertone };
export const MAKEUP_FOCUS_OPTIONS: Array<{ id: MakeupFocus; label: string }> = [
  { id: "auto", label: "先综合比较" }, { id: "eyes", label: "突出眼妆" },
  { id: "lips", label: "突出唇妆" }, { id: "cheeks", label: "突出气色" }, { id: "balanced", label: "低对比均衡" },
];
export const EYELID_SPACE_OPTIONS: Array<{ id: EyelidSpace; label: string }> = [
  { id: "unknown", label: "不确定 / 暂不补充" }, { id: "limited", label: "睁眼时眼皮露出较少" }, { id: "open", label: "睁眼时眼皮露出较多" },
];

// Styling heuristics, not a trained or calibrated suitability model. Never infer
// eyelid fold type, skin undertone, body weight or personal taste from landmarks.
export function styleEmphasis(style: MakeupStyle) {
  const eye = style.visualTargets?.[0] || style.steps.join(" ");
  const lip = style.visualTargets?.[3] || style.tags.join(" ");
  const signature = `${style.name} ${style.tags.join(" ")}`;
  const brief = makeupTutorialTargets(style.id);
  const technique = brief?.eyeTechniqueId || "";
  const lipFocus = style.primaryFocus ? style.primaryFocus === "lips" : ["centerOmbre", "glossyContour"].includes(brief?.lipFinishId || "") || /红唇|棕唇|棕色唇|莓果|牛血|唇色主|裸睫/.test(signature);
  // Use the explicit regional recipe for named techniques. A new cut-crease
  // or coloured-mascara look must not disappear from eye-focus suggestions
  // merely because its display name lacks the old keyword spelling.
  const eyeFocus = style.primaryFocus ? style.primaryFocus === "eyes" : (["split", "stacked", "forked", "lowerInner", "lowerMascara", "upperMascara", "smoky", "glossySmoky", "dotted", "graphic", "lashes", "mascara", "coloredMascara", "halo", "halfCut", "crease", "lowerSmudge", "innerCorner"].includes(technique)
    || /烟|眼线|微翼|折线|簇睫|睫光|金属|鎏金|蓝|紫|孔雀|柠檬/.test(signature)) && !/裸睫/.test(signature);
  const cheekFocus = style.primaryFocus ? style.primaryFocus === "cheeks" : /气色|腮红|颊影|颊光|日晒|蜜桃|暖杏|冻粉|芭蕾|珊瑚/.test(signature);
  const precisionEye = ["stacked", "forked", "puppyLiner", "graphic", "halfCut", "crease", "lashes"].includes(technique) || /折线|负空间|浮空|六零|几何|金属|猫系|细翼|簇睫|双翼/.test(signature);
  return { eye, lip, lipFocus, eyeFocus, cheekFocus, precisionEye };
}

export function additionalMatchEvidence(style: MakeupStyle, metrics: FaceMetrics, context: MatchContext) {
  const focus = context.focus || "auto";
  const emphasis = styleEmphasis(style);
  let score = 0;
  const reasons: string[] = [], cautions: string[] = [];
  if (focus !== "auto") {
    const supported = focus === "eyes" ? emphasis.eyeFocus : focus === "lips" ? emphasis.lipFocus : focus === "cheeks" ? emphasis.cheekFocus : !emphasis.eyeFocus && !emphasis.lipFocus && style.intensity <= 2;
    score += supported ? 4 : -1;
    if (supported) reasons.push(`符合你确认的「${MAKEUP_FOCUS_OPTIONS.find((item) => item.id === focus)?.label}」重点`);
  }
  const eyeFit = personalEyeTechniqueFit(style, metrics, context);
  const lipFit = personalLipTechniqueFit(style, metrics, context);
  score += eyeFit.ruleBonus;
  score += lipFit.ruleBonus;
  const cheekFit = personalCheekTechniqueFit(style, metrics, context);
  score += cheekFit.ruleBonus;
  if (cheekFit.ruleBonus < 0) cautions.push(...cheekFit.notes);
  if (lipFit.ruleBonus < 0 || lipFit.area !== "single-surface" && ["expression-limited", "narrow", "unknown"].includes(lipFit.workspace)) cautions.push(...lipFit.notes);
  if (context.eyelid && context.eyelid !== "unknown") reasons.push(`${eyeFit.source}：本款按「${eyeFit.label}」核对，眼皮空间执行权重${eyeFit.ruleBonus > 0 ? "+" : ""}${eyeFit.ruleBonus}，不是适配概率`);
  // Keep exact constraints identical to the card and edit instruction.
  if (eyeFit.ruleBonus < 0) cautions.push(...eyeFit.notes);
  else if (["lower", "inner", "lashes"].includes(eyeFit.area) && context.eyelid && context.eyelid !== "unknown") reasons.push(eyeFit.notes[0]);
  // Width metrics only change the suggested placement, not the chosen colours.
  if (context.geometryReliable !== false && Number.isFinite(metrics.eyeSpan) && metrics.eyeSpan > .12 && metrics.eyeSpan < .32) {
    if (metrics.eyeSpan < .185 && emphasis.precisionEye) cautions.push("本次眼部横向占比较小：眼线宜从窄线试起，避免照搬参考人物粗线宽度");
    if (metrics.eyeSpan < .185 && emphasis.lipFocus) { score += .6; reasons.push("本次眼部横向占比可先比较唇部重点与轻眼妆，不以放大眼睛实现"); }
  }
  if (context.geometryReliable !== false && (metrics.mouthOpenRatio === undefined || Number.isFinite(metrics.mouthOpenRatio) && metrics.mouthOpenRatio <= .12) && Number.isFinite(metrics.mouthWidth) && metrics.mouthWidth > .18 && metrics.mouthWidth < .6 && metrics.mouthWidth >= .38 && emphasis.lipFocus) {
    score += .5; reasons.push("本次唇部横向占比可比较清晰唇色，沿原唇缘而非扩唇");
  }
  if (context.geometryReliable !== false && Number.isFinite(metrics.mouthOpenRatio) && metrics.mouthOpenRatio! > .12 && emphasis.lipFocus) cautions.push("照片有可测张口：不把此时嘴宽当静态唇形参与唇妆加分；保留原表情和唇缘，仍可按本人偏好选择唇妆");
  if (context.geometryReliable === false) cautions.push("照片角度或细节受限，暂不使用自动比例加分；按偏好与手动轮廓比较，建议补拍清晰正脸");
  else if (context.contourReliable === false) cautions.push("自动轮廓尚未确定，暂停轮廓与下半脸布局加分；可测眼部比例和你确认的偏好仍参与比较，不必先选脸型；需要采用专属布局时再校正");
  return { score, reasons, cautions };
}

export function matchPlacementNotes(context: MatchContext, eyeFit?: EyeTechniqueFit) {
  const notes: string[] = context.complexion || context.undertone ? complexionPlacementNotes(context.complexion, context.undertone) : [];
  if (context.geometryReliable !== false && context.contourReliable === false) notes.push("自动轮廓尚未确定：不要根据脸长、下颌宽或相邻候选套用圆形、长形、方形等专属腮红、修容和发型模板。保留本款配色与本人轮廓，按实际颧骨定位；本人手动确认的面颊、眼皮和自选发型仍优先。");
  if (context.focus && context.focus !== "auto") notes.push(`我确认的妆面重点为「${MAKEUP_FOCUS_OPTIONS.find((option) => option.id === context.focus)?.label}」，在保留所选风格配色与质地的前提下分配眼颊唇的视觉重心，不换成另一款妆容。`);
  const localArea = eyeFit && ["lower", "inner", "lashes"].includes(eyeFit.area);
  if (localArea && context.eyelid && context.eyelid !== "unknown") notes.push(`${eyeFit.source}；本款重点在「${eyeFit.label}」，不按上眼皮面积加减空间分，不把局部色搬到上眼皮或自动添加眼窝分层。仍按本款范围及本人实际位置执行，原眼裂与眼睛大小保持。`);
  else if (eyeFit && ["minimal", "upper-detail"].includes(eyeFit.area) && context.eyelid && context.eyelid !== "unknown") notes.push(`${eyeFit.source}；本款按「${eyeFit.label}」保留已声明的线条、分区与裸肤留白，不因露出较多自动添加满眼影或眼窝分层；只缩放本款实际范围，不改变原眼裂或褶皱。`);
  else {
    if (context.eyelid === "limited") notes.push("我手动确认睁眼时眼皮露出较少：眼影和眼线按本人睁眼可见的眼皮安排，根线从窄线开始，不把粗线盖满活动眼皮，不改变眼裂、双眼皮结构或眼睛大小。创意折线仍须保留其色相与可见负空间。");
    if (context.eyelid === "open") notes.push("我手动确认睁眼时眼皮露出较多：分层眼影沿本人实际眼窝定位，不复制参考模特的眼窝坐标或扩大眼睛。");
  }
  return notes;
}

// Compare recipes, not the reference person's identity. Re-coloured versions
// have some visual variety, but should not crowd out a nearby candidate with a
// genuinely different eye/lip technique or hair construction.
function recipeDistance(left: MakeupStyle, right: MakeupStyle) {
  const a = makeupTutorialTargets(left.id), b = makeupTutorialTargets(right.id);
  if (!a || !b) return Number(left.group !== right.group) * 2 + Number(left.palette !== right.palette) + Number(left.hairPreset !== right.hairPreset);
  return Number(a.eyeTechniqueId !== b.eyeTechniqueId) * 3
    + Number(a.lipFinishId !== b.lipFinishId) * 2
    + Number(left.hairPreset !== right.hairPreset)
    + Number(left.primaryFocus !== right.primaryFocus) * .5
    + Number(left.palette !== right.palette) * .4
    + Number(a.eyeColor.query !== b.eyeColor.query) * .2
    + Number(a.lipColor.query !== b.lipColor.query) * .2;
}

// Keep the first comparable candidate; diversify only nearby rule candidates.
// Input may already be re-ordered by reference photo depth, so a low score in
// the middle must NOT end the search. Same-recipe portrait variants never fill
// the shortlist; users can still choose every portrait in the full gallery.
export function diverseRecommendations<T extends MakeupStyle & { ruleScore: number }>(ranked: T[], count = 3): T[] {
  if (!ranked.length || count <= 0) return [];
  const chosen: T[] = [ranked[0]];
  if (count <= 1) return chosen;
  const family = (style: T) => {
    const target = makeupTutorialTargets(style.id);
    return target ? `${target.eyeColor.query}:${target.eyeTechniqueId}:${target.lipColor.query}:${target.lipFinishId}:${target.secondaryEyeColor?.query || ''}:${target.secondaryLipColor?.query || ''}:${style.primaryFocus || ''}`
      : `${style.group || (styleEmphasis(style).lipFocus ? "lip" : "eye")}:${style.palette}:${style.intensity}`;
  };
  let pool = ranked.slice(1).filter(style => style.ruleScore >= ranked[0].ruleScore - 3);
  while (chosen.length < Math.min(count, 3) && pool.length) {
    pool = pool.filter(style => chosen.every(item => item.id !== style.id && family(item) !== family(style)));
    if (!pool.length) break;
    let candidate = pool[0];
    const difference = (style: T) => Math.min(...chosen.map(item => recipeDistance(item, style)));
    for (const style of pool.slice(1)) {
      // Stable tie-breaking retains the upstream preference/complexion order.
      if (difference(style) > difference(candidate)) candidate = style;
    }
    chosen.push(candidate);
  }
  // Expanding the list is an explicit request for more eligible references.
  // Keep the first shortlist fixed, then show remaining exact versions in the
  // upstream order instead of concealing them with the three-card dedup rule.
  if (count > 3) for (const style of ranked) {
    if (chosen.length >= count) break;
    if (!chosen.some(item => item.id === style.id)) chosen.push(style);
  }
  return chosen;
}
