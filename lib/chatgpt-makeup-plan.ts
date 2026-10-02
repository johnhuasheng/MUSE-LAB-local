import type { FaceMetrics } from "./beauty-advice";
import type { MakeupStyle, StylePreferences } from "./makeup-catalog";
import { CONTOUR_PRESETS, HAIR_PRESETS, STYLE_HAIR_PRESETS, type ContourPresetId, type HairPresetId } from "./look-details";
import { faceShapePlacementNotes, faceShapeProfile, type FaceShapeId } from "./face-shape-fit.ts";
import { combineFaceFit, type FaceFullnessChoice } from "./face-fullness-fit.ts";
import { makeupExecutionDetails } from "./makeup-trends.ts";
import { getMakeupVisualTargets, type MakeupVisualTarget } from "./makeup-visual-targets.ts";
import { featurePlacementNotes } from "./face-geometry.ts";
import { personalHairFit, styleHairVariant } from "./hair-placement-fit.ts";
export { getMakeupVisualTargets } from "./makeup-visual-targets.ts";
export type { MakeupVisualTarget } from "./makeup-visual-targets.ts";

export const HAIR_DIRECTIONS = Object.fromEntries(Object.entries(HAIR_PRESETS).map(([id, preset]) => [id, preset.label])) as Record<HairPresetId, string>;

export type MakeupTransferMode = "reference" | "adapted";
export type PhotoMakeupState = "unknown" | "made-up" | "bare";
export type MakeupCorrectionIssue = "too-subtle" | "wrong-colors" | "hair-unchanged" | "identity-drift" | "lighting-drift" | "other";
export type MakeupResultFeedback = "expected" | MakeupCorrectionIssue;
export const MAKEUP_CORRECTION_ISSUES: Array<{ id: MakeupCorrectionIssue; label: string }> = [
  { id: "too-subtle", label: "妆感太弱" },
  { id: "wrong-colors", label: "配色不像参考" },
  { id: "hair-unchanged", label: "头发没有改变" },
  { id: "identity-drift", label: "人物不像本人" },
  { id: "lighting-drift", label: "背景或光线变了" },
  { id: "other", label: "其他问题" },
];
export function createFacePlacementNotes(metrics: FaceMetrics, faceShape?: FaceShapeId | null, styleId?: string): string[] {
  return [
    `本次照片关键点粗测脸长/宽约 ${metrics.faceRatio.toFixed(2)}、下颌宽/脸宽约 ${(metrics.jawRatio * 100).toFixed(1)}%。只据本人实际五官位置安排妆色边界，不把比例当作固定脸型或改脸依据。`,
    "眼影沿本人的活动眼皮与眼窝，腮红沿本人的颧骨，唇色沿原唇缘；不要照搬参考人物的五官坐标。颜色和质地按所选妆容执行，不用泛泛的‘少量’指令把该风格压成裸妆。",
    ...(faceShape && !["apricot-under-eye-blush", "brown-lower-lash-sketch", "pink-inner-corner-veil", "grapefruit-fine-spark", "rose-lower-lip-glow"].includes(styleId || "") ? faceShapePlacementNotes(metrics, faceShape) : []),
    ...(!faceShape ? featurePlacementNotes(metrics) : []),
  ];
}

export type MakeupImagePlan = {
  version: "3";
  title: string;
  hair: string;
  prompt: string;
  hairPrompt: string | null;
  visualTargets: MakeupVisualTarget[];
  transferMode: MakeupTransferMode;
  reference: { fileName: string; label: string; isCustom?: boolean } | null;
  correctionConstraints: string[];
  hairWorkflow: "none" | "combined" | "staged";
  editsHair: boolean;
  hairDetails: string[];
  contourDetails: string[];
  executionDetails: string[];
};

export function createChatGPTMakeupPlan(options: {
  style: MakeupStyle;
  preferences: StylePreferences;
  includeHair: boolean;
  hairDirection: string;
  hairPresetId?: HairPresetId;
  hairWorkflow?: "combined" | "staged";
  hairReference?: boolean;
  hairColor?: "keep" | "reference";
  hairExtra?: string;
  contourPresetId?: ContourPresetId;
  contourIsManual?: boolean;
  customName?: string;
  extraInstructions?: string;
  placementSteps?: string[];
  transferMode?: MakeupTransferMode;
  photoMakeupState?: PhotoMakeupState;
  faceShape?: FaceShapeId | null;
  fullness?: FaceFullnessChoice;
  hairIsFaceFit?: boolean;
  reference?: { fileName: string; label: string; isCustom?: boolean } | null;
}): MakeupImagePlan {
  const { style, preferences, includeHair } = options;
  const fit = combineFaceFit(options.faceShape, options.fullness);
  const customName = options.customName?.trim().slice(0, 60);
  const isCustom = Boolean(customName && customName !== style.name);
  const title = customName || style.name;
  const hairWorkflow = !includeHair ? "none" : options.hairWorkflow || "combined";
  const editsHair = hairWorkflow === "combined";
  const presetId = options.hairPresetId || (style.hairPreset && style.hairPreset in HAIR_PRESETS ? style.hairPreset as HairPresetId : STYLE_HAIR_PRESETS[style.id]) || "natural-layers";
  const preset = HAIR_PRESETS[presetId];
  const transferMode = options.transferMode || "reference";
  const reference = options.reference === undefined
    ? style.image ? { fileName: style.image.split("/").pop() || "makeup-reference.webp", label: `${style.name}原创妆容参考` } : null
    : options.reference;
  const followReferenceHair = includeHair && Boolean(options.hairReference && reference);
  const boundedCheek = ["apricot-under-eye-blush", "brown-lower-lash-sketch", "pink-inner-corner-veil", "grapefruit-fine-spark", "rose-lower-lip-glow"].includes(style.id) && !reference?.isCustom && !isCustom && !options.contourIsManual;
  const cheekLayout = boundedCheek ? options.placementSteps?.find(step => step.startsWith("腮红与修饰本人定位："))?.replace(/^腮红与修饰本人定位：/, "") || getMakeupVisualTargets(style)[2].target : fit?.blush;
  const hair = !includeHair ? "保持原发型、发色和发际线不变" : followReferenceHair ? `跟随图2发型结构${reference?.isCustom ? "" : ` · ${preset.label}`}` : options.hairDirection.slice(0, 180) || preset.label;
  const hairExtra = options.hairExtra?.trim().slice(0, 500);
  const hairStyle = { id: !reference?.isCustom ? style.id : undefined, hairPreset: presetId };
  const hairVariant = styleHairVariant(hairStyle, presetId);
  const hairDetails = !includeHair ? [] : followReferenceHair && reference?.isCustom ? [
    "按图2实际分缝位置、颅顶发根蓬松度和头发外轮廓编辑，不复制其头骨或脸型",
    "按图2实际发中卷曲、发尾纹理与长短关系完成，保留真实发丝",
    "按图2实际耳前碎发和脸周发束安排，眼眉鼻唇无遮挡",
    "图2若盘发或扎发，主体头发也必须收束；不能仍保持图1全部长直发披肩",
  ] : includeHair ? [...(hairVariant?.details || preset.details)] : [];
  if (includeHair) {
    if (!reference?.isCustom) hairDetails.push(...personalHairFit(hairStyle, options.faceShape, options.fullness).notes);
    hairDetails.push(options.hairColor === "reference" && reference ? "已明确选择参考发色：参考图2头发本身的色相与深浅，不把环境暖光当染发；不改变肤色。" : "发色与原发际线位置保留，只改变发型结构和头发纹理。");
    if (hairExtra) hairDetails.push(`我的发型补充要求优先：${hairExtra}`);
  }
  const contourDetails = boundedCheek ? ["高颧横短杏粉色区及眼睑、鼻侧留白优先；轮廓只微调边缘，不额外加深面颊凹陷，不向太阳穴斜拉"] : fit?.volume && !options.contourIsManual ? [fit.contour] : [...CONTOUR_PRESETS[options.contourPresetId || "soft"].details];
  const visualTargets = reference?.isCustom ? [
    { region: "眼妆", target: "以图2实际眼影色相、深浅层次、眼线范围和珠光位置为依据，按图1眼窝位置迁移，不照搬参考人物的眼形" },
    { region: "眉妆", target: "参考图2的眉妆颜色与毛流质地，保留图1眉形和眉骨" },
    { region: "腮红与修饰", target: "参考图2实际腮红色相、区域与边界，沿图1颧骨安排；不把参考肤色或环境暖光当作腮红" },
    { region: "唇妆", target: "参考图2实际唇色与质地，保持图1唇形，不复制参考人物的嘴唇大小" },
  ] : getMakeupVisualTargets(style);
  const intensity = { light: "轻透自然", balanced: "适中且清楚的眼、颊、唇妆面", bold: "鲜明而有层次的完整妆面" }[preferences.intensity];
  const occasion = { daily: "日常", work: "通勤", date: "约会", camera: "拍照", evening: "晚间" }[preferences.occasion];
  const palette = { any: "沿用所选风格配色", warm: "偏暖色调", cool: "偏冷色调", neutral: "中性色调" }[preferences.palette];
  const extra = options.extraInstructions?.trim().slice(0, 1000);
  const executionDetails = reference?.isCustom ? [
    "底妆：以图2妆面质地为参考，保持图1肤色、毛孔与原有标记，不照搬参考人物的皮肤",
    "眼线与睫毛：读图2真实方向、长短和密度，沿图1原睫毛根摆放，眼形与眼袋不改变",
    "局部光泽：只迁移图2眼皮、颧骨或唇部的化妆反射，不迁移参考摄影光",
    "质地验收：逐项核对图2可见的眼影、腮红、唇部质地，不强制套用项目配方",
    "避免偏离：通用棕妆、模特脸型与肤色迁移、全图滤镜、擅自新增首饰和衣服",
  ] : makeupExecutionDetails(style);
  const modeInstruction = transferMode === "reference"
    ? `${reference ? "以图2妆面的色相、眼妆层次、腮红区域和唇部质地作为主要视觉依据" : "以以下区域目标作为主要视觉依据"}，保留该风格可辨认的妆感。使用场合是${occasion}，但不要因‘日常’自动将参考妆面淡化为裸妆。参考肤色和环境光不迁移。`
    : `按我的偏好适配：场合${occasion}；妆感${intensity}；${palette}。可比参考更淡，但仍保留所选风格的核心眼妆与唇色；不是强制复刻参考的浓度。`;
  const sourceInstruction = options.photoMakeupState === "made-up"
    ? "图1已化妆。这是替换妆面，不是在现有粉色/橘粉妆上仅加透明唇油；重新呈现目标眼、颊、唇配色，直接输出最终妆后图，不生成假想素颜图。"
    : options.photoMakeupState === "bare"
    ? "图1为素颜或淡妆，在原五官位置直接呈现目标妆面，不改脸型。"
    : "图1可能已有妆容；如原妆与目标不同，应替换相应妆色而非只叠全图滤镜，不必先生成或展示假想素颜图。";
  const identity = "图1是唯一人物身份与构图依据。保持脸型、骨相、眼睛大小与间距、鼻形、唇形、自然肤色、表情、姿势、衣服、背景和原有标记。不要瘦脸、放大眼睛、换脸或改变年龄；不要用其他模特的脸替代。保留皮肤纹理。";
  const prompt = [
    `请像精细局部修图一样直接编辑图1，输出同一个人的写实‘${title}’${editsHair ? "完整妆发效果图。本轮同时完成妆容和发型，不能只 PS 妆面而保留未处理的原头发。" : "妆后图。本轮只改变妆面，不改变发型。"}不要只给建议。`,
    `【输入分工】图1＝本人原照片，唯一编辑目标。${reference ? `图2＝${reference.label}（${reference.fileName}），${followReferenceHair && editsHair ? "提供妆容与发型结构参考；允许迁移头发造型，但" : "只提供妆容风格；"}不得复制图2的脸型、五官、肤色、衣服、背景或摄影光。${!followReferenceHair ? "发型按下方方案执行，不照搬图2。" : ""}` : "这次没有图2，请根据下面区域目标编辑，不虚构另一位模特参考。"}`,
    `【视觉目标】${modeInstruction}`,
    `【冲突优先级】本人身份、原五官尺寸与摄影构图是不可覆盖的边界。其次遵守我确认的编辑范围、自选名称、补充要求、手动发型和脸周选择；然后执行${reference?.isCustom ? "我上传的参考图实际妆面" : "本款区域配色与质地"}；轮廓和面颊状态只调整摆放位置，不改配色、不变胖瘦。参考模特与本人脸型不同，迁移的是妆色与头发造型，不是另一张脸。${editsHair ? "本轮已授权妆容与发型，身份保留不等于保留原头发造型；必须同时完成下方头发结构。" : "本轮未授权换发型，任何参考或补充都不能自动扩大范围。"}`,
    isCustom ? `【自选优先】这是我的自选妆容“${title}”。基础风格“${style.name}”只是起点，以下区域描述和参考图中与自选要求冲突的内容不要照搬。` : reference?.isCustom ? "【风格】以我上传的图2妆面为准，不套用项目其他参考图的固定配色。" : `【风格】${style.description}`,
    `【要看见的区域变化】\n${visualTargets.map(({ region, target }) => `- ${region}：${target}`).join("\n")}`,
    `【详细施工清单】\n${executionDetails.map((detail) => `- ${detail}`).join("\n")}\n${isCustom || extra ? "这是基础配方的施工起点；我的自选名称、参考和补充要求覆盖冲突项，不能强行把自选妆退回基础配方。" : "每项按本款完成；原照片已有妆色与目标冲突时替换冲突区域，不仅覆盖一层透明颜色。"}`,
    `【编辑顺序】先保留图1的身份与自然肤色，再完成底妆质地；依次完成眼影深浅、根线与睫毛、眉毛、腮红与已确认修饰、唇色与质地；${editsHair ? "最后必须执行下方发型结构。" : "本轮不修改头发。"}按本人眼窝、颧骨和唇缘定位。照片比例只能用于摆放，不是把模特的五官和面颊体积换到本人。`,
    `【风格一致性】本次是“${title}”，不是通用美颜。眼影色相与深浅、眼线方向、腮红颜色与主要走向、唇色与质地都必须逐项符合上面的区域目标${reference ? "，并核对图2中实际可见的对应妆面" : ""}。不能只换唇色而保留不符合目标的原眼妆，也不能用另一款通用棕妆或全图滤镜代替。${reference?.isCustom || isCustom || extra ? "如我明确提出自选修改，按已经确认的自选要求覆盖冲突项，不混用两套配色。" : ""}`,
    options.faceShape ? `【轮廓适配】${faceShapeProfile(options.faceShape).label}是本次选择的布局参考，不是改变本人脸型的命令。${options.contourIsManual ? "我已手动选择脸周修饰，腮红与妆影布局以如下手动方案为准，不额外加入轮廓模板的修容。" : `腮红布局：${cheekLayout}；修饰：${boundedCheek ? contourDetails.join("；") : fit!.contour}。`}所选妆容的色相、眼影层次和唇部质地保持；只有腮红走向与脸周明暗位置按此方案调整，不能把妆面退回另一套通用配色。模特与本人轮廓不同也不能复制模特的脸。` : "",
    fit?.volume ? `【面部饱满度】由我手动选择“${fit.volume.label}”，不是系统从照片判断体重。${fit.boundary}${!options.faceShape && !options.contourIsManual ? `腮红布局：${cheekLayout}。` : ""}${options.contourIsManual ? "脸周妆色以我的手动方案为准，不额外叠加饱满度模板。" : "只调整腮红边界、高光和妆影位置，不改变所选妆容的配色与质地。"}不把参考人物的面颊体积迁移到本人，不通过变胖或变瘦模拟妆效。` : "",
    `【脸周修饰】${contourDetails.join("；")}。本款区域目标中的腮红色相、质地${fit ? "始终保留；摆放位置以本次轮廓适配为准，冲突的通用修饰只作起点" : "与主要走向优先"}；脸周建议只能在本人颧骨和下颌位置微调边界，不得覆盖或改成另一款妆容。这只是妆色与高光布局，不移动五官或重塑脸型。`,
    editsHair ? `【发型必须执行】${hair}\n${hairDetails.map((detail) => `- ${detail}`).join("\n")}\n最终检查分缝、颅顶蓬松、卷曲、脸周碎发和收发方式是否按目标完成。只给原头发加一点亮度、不改变造型结构，不算完成。` : "【本轮发型】保持原发型、发色和发际线不变，不要顺带修改头发。",
    `【原妆处理】${sourceInstruction}`,
    `【位置与肤色适配】${(options.placementSteps || []).slice(0, 16).join("；") || "按图1实际眼窝、颧骨和唇缘调整，不改骨相"}`,
    `【保留】${identity}${editsHair ? "头部骨骼比例与原发际线位置不变，变化只能来自已选头发造型；不要为了换发型修改脸。" : ""}不要改白平衡、曝光或背景来伪造妆容变化，也不要把整张脸或身体晒黑。`,
    preferences.level === "advanced" ? "【细节】眼影过渡、睫毛根线与唇缘着色要干净且有层次；进阶细节不能通过改变五官结构实现。" : "",
    extra ? `【我的补充偏好】${extra}。偏好优先于冲突的基础风格，编辑范围为${editsHair ? "妆容和发型" : "妆面"}；保留本人身份的要求不变。` : "",
    `【输出验收】只输出一张完整的${editsHair ? "妆发" : "妆后"}图片，不要拼贴、左右对比、文字标签或参考模特。逐项核对：①眼影色相、深浅与根线；②眉毛原形与毛流；③目标腮红色与本人颧骨上的边界；④目标唇色、质地与原唇缘${editsHair ? "；⑤分缝、发根蓬松、卷曲、脸周发束和收发结构" : "；⑤原发型完全保留"}。${reference?.isCustom || isCustom || extra ? "按已确认的自选目标验收，不套用冲突的基础标签。" : `本款识别词：${style.tags.join("、")}；质地验收：${style.detail?.finish || style.description}。不能遗漏这些识别点。`}不是‘变成参考人物’，也不是已经验证的‘最适合’结论。若无法保留身份，请说明，不要用另一张脸替代。`,
  ].filter(Boolean).join("\n\n");
  const hairPrompt = hairWorkflow === "staged" ? [
    `这次进行第二步发型编辑。图1是本人原照片，只用于身份与原头部比例；图2是我已确认的本人妆后图，是本次编辑目标。${reference ? "图3是原先的妆发参考，仅供已选头发造型或发色参考。" : "本次没有图3。"}`,
    `只编辑图2的头发造型为：${hair.replaceAll("图2", "图3")}。\n${hairDetails.map((detail) => detail.replaceAll("图2", "图3")).join("；")}。保持图2已确认的妆容、眼颊唇配色、脸型、五官、肤色、表情、衣服、背景和摄影光不变。只调整头发造型，不改变脸型、头部比例或身份；不要重画已经确认的妆面，也不要加刘海遮掉需要比较的五官。${fit?.volume ? "保留本人原有面颊体积，不瘦脸、填脸或改变骨相。" : ""}`,
    "输出一张完整图片。如果脸部身份漂移，请以图1恢复本人，不要继续沿错误的脸编辑。",
  ].join("\n\n") : null;
  const correctionConstraints = [
    transferMode === "adapted" ? `继续遵守已选浓淡：${intensity}、${palette}；不强制恢复参考图浓度。` : "保留所选参考妆感，但参考人物的肤色、脸型与摄影光仍不迁移。",
    isCustom ? `自选妆容“${title}”优先于冲突的基础风格“${style.name}”，区域目标只提供起点。` : "",
    extra ? `已确认的补充偏好：${extra}。有冲突的基础目标不要照搬，身份保留要求不变。` : "",
    options.faceShape ? `继续使用${faceShapeProfile(options.faceShape).label}轮廓布局：${options.contourIsManual ? `以手动脸周方案为准：${contourDetails.join("；")}` : cheekLayout}；保留所选妆色，不改变真实脸型。` : "",
    fit?.volume ? `保持我手动选择的面部状态“${fit.volume.label}”。${fit.boundary}${options.contourIsManual ? "妆色以手动脸周方案为准，不追加状态模板。" : boundedCheek ? contourDetails.join("；") : fit.contour}` : "",
  ].filter(Boolean);
  return { version: "3", title, hair, prompt, hairPrompt, visualTargets, transferMode, reference, correctionConstraints, hairWorkflow, editsHair, hairDetails, contourDetails, executionDetails };
}

export function createMakeupCorrectionPrompt(plan: MakeupImagePlan, issue: MakeupResultFeedback | null, otherDescription = ""): string {
  const description = otherDescription.trim().slice(0, 500);
  // Feedback is a user's choice, not an automatic assessment of the imported image.
  if (!issue || issue === "expected" || (issue === "other" && !description)) return "";
  const roles = `图1＝本人原照片；${plan.reference ? `图2＝${plan.reference.label}，只参考已确认的妆发元素；图3` : "图2"}＝上一张不满意的结果。`;
  const goals = plan.visualTargets.filter(({ region }) => region !== "眉妆").map(({ region, target }) => `${region}：${target}`).join("\n");
  const finish = plan.executionDetails[3] || "逐项核对所选妆容的眼、颊、唇质地";
  const change = {
    "too-subtle": `上一版妆面变化过弱。只加强‘${plan.title}’的关键妆色与质地，不改人物和场景：\n${goals}\n${finish}\n不要通过晒黑肤色、换脸或改变灯光制造差异。`,
    "wrong-colors": `上一版配色没有体现‘${plan.title}’。只纠正眼影、腮红和唇色；${plan.reference ? "以图2的妆面颜色与质地为依据，不复制其肤色或光线" : "以下列妆面目标为依据"}：\n${goals}\n${finish}`,
    "hair-unchanged": plan.hairWorkflow !== "none" ? `上一版头发没有按方案改变。以${plan.reference ? "图3" : "图2"}已经正确的妆面为基础，本轮只修改头发：${plan.hair}\n${plan.hairDetails.join("；")}。必须完成分缝、颅顶蓬松、卷曲、脸周发束和收发方式，不能只是原直发变亮。保留已正确的眼颊唇配色。` : "这套方案选择只换妆容，未授权修改头发。请先回网页选择完整妆发并重新确认方案，不擅自改发型。",
    "identity-drift": `上一版人物身份有变化。不要在漂移后的脸上继续加工；重新从图1编辑，只施加‘${plan.title}’妆面：\n${goals}\n${plan.editsHair ? `同时按已确认发型执行：${plan.hairDetails.join("；")}` : ""}\n图1是唯一身份依据，不沿用错误结果的脸型或五官。`,
    "lighting-drift": "上一版改变了背景或摄影光。只恢复图1的背景、构图、衣服、曝光与白平衡；保留已经正确的目标妆色。不要用全图暖色滤镜或整脸加深来模拟日晒妆。",
    "other": `【我描述的这一个问题】${description}\n只针对上述问题进行局部修正，不默认认为妆感太弱，不自动加浓眼影、腮红或唇色。保留已经满意的部分，不重新设计整套‘${plan.title}’造型。修正仍须符合已经确认的妆容与补充偏好；若描述与保留本人身份或本轮编辑范围冲突，先说明冲突，不擅自扩大修改范围。本轮允许的编辑范围是${plan.editsHair ? "妆容与已确认的发型；只有问题涉及头发时才修改头发" : "妆面，保持原发型不变"}。背景、衣服、构图与摄影光不得擅自改变；如问题是它们被改变，只恢复图1的原样。若人物已不像本人，请从图1重新编辑，不在错误的脸上继续加工。`,
  }[issue];
  return ["本次只修正一个问题，不重新设计整个造型。", roles, change,
    `【保留已确认要求】${plan.correctionConstraints.join("；")}`,
    `始终保持图1的人物身份、自然肤色、脸型、眼鼻唇形与头部骨骼比例，不瘦脸、不放大眼睛、不改变年龄。${plan.hairWorkflow === "none" ? "保留原发型。" : issue === "hair-unchanged" ? "发型按已确认目标改变，不改变脸部。" : issue === "other" ? "保留已经正确且不涉及本次问题的头发部分，不超出本轮已确认的编辑范围。" : "保留上一张已经正确的发型，若从原图重做则按已确认方案处理头发。"}输出一张写实的本人效果图，不拼贴。`].join("\n\n");
}
