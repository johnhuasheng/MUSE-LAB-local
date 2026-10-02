import type { FaceMetrics } from "./beauty-advice.ts";
import type { MatchContext } from "./makeup-match.ts";
import type { FaceShapeId } from "./face-shape-fit.ts";
import type { FaceFullnessChoice } from "./face-fullness-fit.ts";

// A bounded recipe footprint, not a cheekbone detector or beauty probability.
export function personalCheekTechniqueFit(style: { id?: string }, metrics: FaceMetrics, context: MatchContext = {}, shape?: FaceShapeId | null, fullness: FaceFullnessChoice = "unspecified") {
  if (["grapefruit-fine-spark", "rose-lower-lip-glow", "brown-lower-lash-sketch", "pink-inner-corner-veil"].includes(style.id || "")) {
    const measurable = context.geometryReliable !== false && Number.isFinite(metrics.midfaceSpaceRatio) && metrics.midfaceSpaceRatio! >= .03 && metrics.midfaceSpaceRatio! <= .4;
    const expressive = Number.isFinite(metrics.mouthOpenRatio) && metrics.mouthOpenRatio! > .12;
    const compact = measurable && !expressive && metrics.midfaceSpaceRatio! < .13;
    const gap = compact ? "本次可测眼轴间隔较紧凑：缩小腮红纵向铺色范围，仍与眼部细绘／内角色块留皮肤间隙；不以改变脸长腾出空间。" : expressive ? "本次有张口／微笑，不用表情下间隔决定静态腮红空间，沿原表情核对色区留白。" : "没有可靠紧凑间隔证据，不放大色区；先在本人高颧小范围试色，再镜子核对眼颊留白。";
    const volume = fullness === "lean" ? "你确认偏清瘦：高颧轻拍，不往原面颊凹陷加深色。" : fullness === "full" ? "你确认偏饱满：只收小色区边缘，不用大片暗色收窄面颊。" : "未补充饱满度时不据照片推断胖瘦。";
    const cheekTone = style.id === "grapefruit-fine-spark" ? "蜜桃柔缎" : style.id === "rose-lower-lip-glow" ? "玫米柔哑" : style.id === "brown-lower-lash-sketch" ? "杏玫柔缎" : "冷玫缎光";
    return { area: "outer-cheek" as const, ruleBonus: 0, notes: [gap, volume], placement: `只在本人外侧高颧小范围保留本款${cheekTone}腮红，与眼部重点之间留自然皮肤，不向内角、鼻梁或下眼皮连带。${gap}${volume}沿本人可见颧骨核对，不把间隔测量当颧骨识别或适配概率。` };
  }
  if (style.id !== "apricot-under-eye-blush") return { area: "original" as const, placement: null, notes: [] as string[], ruleBonus: 0 };
  const valid = context.geometryReliable !== false && Number.isFinite(metrics.midfaceSpaceRatio) && metrics.midfaceSpaceRatio! >= .03 && metrics.midfaceSpaceRatio! <= .4;
  const expressionLimited = Number.isFinite(metrics.mouthOpenRatio) && metrics.mouthOpenRatio! > .12;
  const compact = valid && !expressionLimited && metrics.midfaceSpaceRatio! < .13;
  const notes = [compact
    ? `本次下睑至鼻底的眼轴纵向间隔约为脸长的 ${(metrics.midfaceSpaceRatio! * 100).toFixed(1)}%：只把高颧腮红的纵向色带收窄，保持眼睑与鼻侧留白；这是工程范围提醒，不是审美标准或颧骨位置识别。`
    : expressionLimited ? "本次有张口／微笑，眼下皮肤会随表情变化：不据该间隔加减静态空间分，按原表情保留高颧色区与眼睑留白。"
      : valid ? "本次可测的下睑至鼻底间隔只辅助核对纵向留白，不用于放大色区、推断面颊体积或识别真实颧骨。"
        : "没有可靠的下睑至鼻底间隔：不补造测量或加减空间分；沿本人可见高颧皮肤小范围试画。"];
  const shapeNote = context.contourReliable === false || !shape ? "轮廓未确定，不套用某一脸型的斜拉模板。" : ["round", "pear", "square"].includes(shape) ? "本次轮廓只收束色区外边，不把横短眼下色带拉到太阳穴，也不靠遮掉面颊瘦脸。" : shape === "long" ? "本次修长布局保留横短色带，不向下加长腮红或改变真实脸长。" : "本次轮廓只微调高颧色区两侧边缘，主体位置不变。";
  const volumeNote = fullness === "lean" ? "你确认面颊偏清瘦：不往原凹陷加深色，色带保持高颧皮肤浅薄接边。" : fullness === "full" ? "你确认面颊饱满：缩小边缘的铺色面积，不压暗整个面颊或改变原体积。" : "面颊体积保留；未补充时不猜测饱满或清瘦。";
  notes.push(shapeNote, volumeNote);
  return { area: "high-cheek" as const, ruleBonus: compact ? -.4 : 0, notes,
    placement: `杏粉仅放在本人下眼睑下方的高颧皮肤，横向短铺，眼睑下缘、鼻侧与鼻翼线以下保持原皮肤留白；不连鼻梁、不向太阳穴斜拉。${compact ? "纵向色带收窄，不能以降低眼睑或增加脸长获得空间。" : "从小色区逐层接边，不用改变五官获得画布。"}${shapeNote}${volumeNote}` };
}
