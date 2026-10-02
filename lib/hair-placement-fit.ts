import { HAIR_PRESETS, STYLE_HAIR_PRESETS, type HairPresetId } from "./look-details.ts";
import { faceShapeProfile, type FaceShapeId } from "./face-shape-fit.ts";
import { faceFullnessProfile, type FaceFullnessChoice } from "./face-fullness-fit.ts";

type HairLayout = { crown: "raised" | "modest" | "controlled"; sides: "full" | "soft" | "controlled"; ends: "jaw" | "below" | "gathered"; keep: string };
// Authored properties of the pictured hairstyle, not detected hair texture or
// demographic traits. Every actual preset has an explicit structural contract.
export const HAIR_LAYOUTS: Record<HairPresetId, HairLayout> = {
  "defined-coils": { crown: "modest", sides: "full", ends: "below", keep: "保留根到梢的紧卷卷束和圆弧外轮廓，不默认拉直或换成大 S 卷" },
  "crown-layers": { crown: "raised", sides: "soft", ends: "below", keep: "保留披发长层次和 S 弯，不为了增加支撑而加高头骨" },
  "side-volume": { crown: "modest", sides: "full", ends: "below", keep: "保留侧向柔卷与原层次长度，不把侧向造型换成贴直长发" },
  "jaw-layers": { crown: "modest", sides: "soft", ends: "below", keep: "保留下颌以下的柔弯层次，不把发尾厚重齐切在下颌最宽处" },
  "natural-layers": { crown: "modest", sides: "soft", ends: "below", keep: "保留自然分缝与披发轻层次，不改成扎发或盘发" },
  "textured-bun": { crown: "raised", sides: "controlled", ends: "gathered", keep: "主体仍收束在后上方的纹理发髻，保留短弯碎发，不放下整头长发" },
  "soft-waves": { crown: "modest", sides: "full", ends: "below", keep: "保留披发宽 S 柔卷与原长度，不默认换成短发或紧卷" },
  "curtain-layers": { crown: "modest", sides: "soft", ends: "below", keep: "保留中分长八字发束和外翻层次，眼眉保持无遮挡" },
  "air-bob": { crown: "modest", sides: "soft", ends: "jaw", keep: "保留下颌到颈部之间的短发长度与轻内弯，不擅自延长成披肩长卷" },
  "low-pony": { crown: "modest", sides: "controlled", ends: "gathered", keep: "主体仍收束在后颈低马尾，尾部有弧度，不改成高马尾或披发" },
  "low-chignon": { crown: "modest", sides: "controlled", ends: "gathered", keep: "主体仍收束成后颈低发髻，保留原分缝和少量耳前弯发，不放下整头长发" },
  "high-pony": { crown: "raised", sides: "controlled", ends: "gathered", keep: "主体仍扎在后上方的高马尾，发尾弯曲，不因轮廓建议改成低马尾" },
  "half-up": { crown: "modest", sides: "soft", ends: "below", keep: "上半部仍扎起、下半部仍披下形成 S 弯，不改成全扎或全披" },
  "sleek-side": { crown: "controlled", sides: "controlled", ends: "below", keep: "保留明确侧分、顺滑发中、轻弯发尾与单侧露耳，不擅自换中分大卷" },
};

export function resolveStyleHairPreset(style: { id?: string; hairPreset?: string }): HairPresetId {
  const candidate = style.hairPreset || STYLE_HAIR_PRESETS[style.id || ""];
  return candidate && Object.hasOwn(HAIR_PRESETS, candidate) ? candidate as HairPresetId : "natural-layers";
}

// A photographed recipe may refine a general preset. Only apply the authored
// variant while that preset is still selected; a manual different hairstyle wins.
export const STYLE_HAIR_VARIANTS: Record<string, { presetId: HairPresetId; keep: string; details: string[]; actions: [string, string, string] }> = {
  "grapefruit-fine-spark": {
    presetId: "natural-layers",
    keep: "保留肩长顺披、中分轻薄分离细束刘海和轻内弯发尾；刘海微湿质感不等于全头湿发，不改成长S卷、厚齐刘海或扎发",
    details: ["主体顺披至肩，发尾轻内弯，原发际线保持", "额前只留少量分离细束，轻中分，眉眼无遮挡", "刘海只少量定型形成微湿束感，不把所有头发涂成油亮", "本人发长或前区剪裁不够时先说明临时模拟和剪裁差别"],
    actions: ["先确认已有肩长顺发和前区长度，按轻中分整理主体；无对应刘海剪裁时先临时模拟，不能宣称梳理即可永久生成刘海。", "额前分出少量细发束，用少量适用定型产品去余量后捏出分离束感；主体顺披至肩，只整理发尾轻内弯，不加满头长S卷。", "正面和侧面核对肩长、细束间隙与内弯发尾；眉眼无遮挡，头发主体仍披下，不变厚齐刘海或全头湿发。"],
  },
  "brown-lower-lash-sketch": {
    presetId: "half-up",
    keep: "保留下颌至颈部短发半扎，轻侧分、上半区脑后固定，下半短发披下且末端轻内弯；不因半扎通用预设变成长S卷",
    details: ["轻侧分，耳上上半区后收并固定，原发际线保持", "下半区仍是下颌至颈部的波波短发，末端轻内弯而非肩下长S卷", "耳侧少量松束但眼眉不遮挡，后收不拉扯眼角", "本人长发只能模拟短发效果，需剪裁时另说明，不伪称梳理即可变永久短发"],
    actions: ["先核对本人已有下颌至颈部的短发，长发仅先模拟或确认剪裁；轻侧分，耳上划出上半区，耳下短发保留。", "把上半区在脑后轻收固定，不强拉头皮；下半波波短发保持披下，沿原发质整理末端轻内弯，不加肩下长卷。", "正面和侧面核对上半后收、下半短披及末端内弯，眼眉无遮挡、原发际线与头部比例未改。"],
  },
  "soft-brown-open-gradient": {
    presetId: "curtain-layers",
    keep: "保留肩长披发、中分帘式脸周发束和轻内弯发尾，眼眉保持无遮挡；前区向两侧打开不等于所有发尾外翻",
    details: ["自然中分，前区帘式发束向两侧打开，眼眉无遮挡", "颅顶轻支撑，不堆高头骨或改变发际线", "主体肩长分层披发，末端自然轻内弯，不改成满头外翻、盘发或短波波头", "脸周较短束与后方肩长层次分开整理，真实发长不足时须说明模拟与剪裁差别"],
    actions: ["先确认已有肩长层次与帘式脸周发束，按自然中分夹开前区和后区；没有剪裁不能宣称只梳理就得到新层次。", "前区两侧长发束轻向外打开并露出眼眉；主体肩长披发顺层次整理，末端轻内弯，不把前区外开误写成全头发尾外翻。", "放下分区夹，核对肩长披发、前区开口与内弯发尾；先临时模拟再决定剪裁，原发际线、头部比例和自然发质保留。"],
  },
};

export function styleHairVariant(style: { id?: string; hairPreset?: string }, presetId = resolveStyleHairPreset(style)) {
  const variant = STYLE_HAIR_VARIANTS[style.id || ""];
  return variant?.presetId === presetId ? variant : undefined;
}

export function personalHairFit(style: { id?: string; hairPreset?: string }, shape?: FaceShapeId | null, fullness: FaceFullnessChoice = "unspecified") {
  const presetId = resolveStyleHairPreset(style), preset = HAIR_PRESETS[presetId], native = HAIR_LAYOUTS[presetId];
  const variant = styleHairVariant(style, presetId);
  const volume = faceFullnessProfile(fullness);
  const source = [shape ? `${faceShapeProfile(shape).label}已采用布局` : "未采用单一轮廓", volume ? `本人确认的${volume.label}面颊` : "面颊未补充"].join(" · ");
  const adjustments: string[] = [];
  const conflicts: string[] = [];
  let aligned = false;
  if (shape === "long") {
    adjustments.push("颅顶仅保留必要发根支撑，不额外堆高；耳侧到下颌用本款发束留轻柔横向弧度，不缩短真实脸长");
    if (native.crown === "raised") conflicts.push("本款原造型的上部支撑较明显，需要收敛额外蓬松，但收发高度不变");
    else if (native.sides === "full" || native.sides === "soft") aligned = true;
  } else if (shape === "round" || shape === "pear") {
    adjustments.push("发根适度支撑，脸周发束落在颧骨以下；下颌最宽处发尾保持轻盈，不用厚重卷束遮脸或收窄下颌");
    if (native.sides === "full") conflicts.push("本款两侧卷量较丰富，面颊与下颌附近需缩小单束体积，仍保留原卷曲类型");
    else if (native.crown !== "controlled" && native.ends !== "jaw") aligned = true;
    if (shape === "pear") adjustments.push("颞侧保留轻空气感，不把上部贴死；短发也只调整发尾轻重，不擅自延长发型");
  } else if (shape === "heart") {
    adjustments.push("上部和太阳穴不额外堆高加宽；颧骨下方到下颌以本款轻弯发束保留空气感，不改变发际线或头骨");
    if (native.crown === "raised") conflicts.push("本款颅顶支撑较明显，需克制额外体积，保留原高扎或盘发结构");
    else if (native.sides !== "controlled") aligned = true;
  } else if (shape === "diamond") {
    adjustments.push("颞侧与下颌附近保留轻柔弧度；颧骨最外缘不堆大束卷发，也不把两侧完全拉直贴平");
    if (native.sides === "controlled") conflicts.push("本款两侧较顺滑或收束，改用少量耳前弯发留空气感，不放下主体头发");
    else aligned = true;
  } else if (shape === "square") {
    adjustments.push("脸周发束用柔弯过渡，不用厚重齐切发尾压在下颌转角；保留真实方形下颌，不用头发遮掉骨相");
    if (native.ends === "jaw") conflicts.push("本款短发接近下颌，需让发尾轻内弯与疏松，保持原短发长度，不改成长卷");
    else if (native.sides !== "controlled") aligned = true;
  } else if (shape === "oval") {
    adjustments.push("先保留本款分缝、发根支撑和收发重心，不因为鹅蛋形就额外堆高或强制更换发型");
  }
  if (fullness === "full") adjustments.push("按本人确认的饱满面颊：面颊最充盈处不堆厚重卷束，控制单束宽度，不缩小真实面颊体积");
  if (fullness === "lean") adjustments.push("按本人确认的清瘦面颊：耳侧留轻弯空气感，不用贴直头发强调凹陷；扎发只增加少量碎发弧度，不改成全披大卷或填充面颊");
  if (!shape) adjustments.unshift("轮廓尚未采用：不套用圆形、长形或方形等专属发型模板；保留本款结构，按本人实际耳侧和脸周定位");
  const ruleBonus = !shape ? 0 : conflicts.length ? -.4 : aligned ? .6 : 0;
  const reason = !shape ? "轮廓不明确时不增加发型布局分，仍可自选本款。" : conflicts.length ? "本款原发型需要少量重心调整；这是执行量提醒，不表示不能选择。" : aligned ? "本款原发量走向可作为布局起点；仍需本人试验，不证明最适合。" : "保留本款结构并按本人位置试验，不因轮廓标签宣称发型都适合。";
  const notes = [
    `本款发型：${preset.label}；${variant?.keep || native.keep}。`,
    ...adjustments, ...conflicts,
    "只调整头发的摆放与造型，不修改五官、头部比例、发际线或面颊体积；真实发质、发长和可用发量须本人补充，图片模拟不是无剪烫或无接发保证。",
  ];
  return { presetId, label: preset.label, source, reason, notes, ruleBonus, needsAdjustment: conflicts.length > 0 };
}
