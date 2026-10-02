import { createMakeupCorrectionPrompt, type MakeupImagePlan, type MakeupResultFeedback } from "./chatgpt-makeup-plan";

export type MakeupReturnStage = "makeup" | "hair";
export type MakeupReturnChecks = { identity: boolean; makeup: boolean; scene: boolean; hair: boolean };
type ReturnPlan = Pick<MakeupImagePlan, "editsHair" | "hairWorkflow" | "hairPrompt">;

export function makeupReturnRules(plan: ReturnPlan, stage: MakeupReturnStage, hasConfirmedMakeup: boolean) {
  const hairStage = stage === "hair";
  return {
    allowed: !hairStage || (plan.hairWorkflow === "staged" && Boolean(plan.hairPrompt) && hasConfirmedMakeup),
    requiresHair: hairStage || plan.editsHair,
    preservesMakeup: hairStage,
    label: hairStage ? "第二轮 · 发型图" : plan.hairWorkflow === "staged" ? "第一轮 · 妆后图" : "已确认妆发结果",
  };
}

export function makeupReturnChecksPassed(rules: ReturnType<typeof makeupReturnRules>, checks: MakeupReturnChecks) {
  return rules.allowed && checks.identity && checks.makeup && checks.scene && (!rules.requiresHair || checks.hair);
}

export function returnCorrectionPrompt(plan: MakeupImagePlan, stage: MakeupReturnStage, issue: MakeupResultFeedback | null, description = "") {
  if (stage === "makeup") {
    // The first round of a staged plan has not authorized hair edits yet.
    return createMakeupCorrectionPrompt(plan.hairWorkflow === "staged" ? { ...plan, hairWorkflow: "none", editsHair: false } : plan, issue, description);
  }
  if (plan.hairWorkflow !== "staged" || !plan.hairPrompt || !issue || issue === "expected" || issue === "too-subtle" || issue === "wrong-colors") return "";
  const trimmed = description.trim().slice(0, 500);
  if (issue === "other" && !trimmed) return "";
  const last = plan.reference ? "图4" : "图3";
  const change = {
    "hair-unchanged": `只纠正头发未按方案改变的问题：${plan.hair}。${plan.hairDetails.join("；")}。保持图2已经满意的眼、眉、颊、唇配色与质地，不重新化妆。`,
    "identity-drift": "不沿漂移后的脸继续加工。依据图1恢复本人五官、骨相和自然肤色，依据图2恢复已满意的妆面；只按已确认目标处理头发。不能用参考模特的脸替代。",
    "lighting-drift": "只恢复图1的背景、衣服、构图、摄影光和白平衡。保留图2已经满意的妆面和本轮已正确的发型，不以全图滤镜制造变化。",
    "other": `只修正我描述的这一个问题：${trimmed}。本轮授权改变头发，保留图2已满意的妆面。若问题涉及被擅自改变的身份、妆色或场景，只恢复图1身份/场景和图2妆色，不重新设计妆容或扩大编辑范围。`,
  }[issue];
  return [
    "本次修正第二轮发型结果，不重新设计已满意的妆面。",
    `【输入分工】图1＝本人原照片，只提供身份与原始场景；图2＝已经满意并确认的本人妆后图，提供必须保留的妆色和质地；${plan.reference ? `图3＝${plan.reference.label}，仅提供已确认的发型结构，不迁移人物身份或肤色；` : ""}${last}＝本次不满意的发型结果。请同时附上这些图片。`,
    `【只修这个问题】${change}`,
    `【继续遵守第二轮已确认要求】以下原指令保留发型、发色范围和本人填写的补充要求；本次另附${last}用于修正选中的问题，不把它当作身份或妆色依据：\n${plan.hairPrompt}`,
    "【保留】图1的本人身份、脸型、五官大小与位置、自然肤色、姿势、衣服、背景和摄影光；图2已经满意的眼、眉、颊、唇及皮肤纹理。不瘦脸、不放大眼睛、不换脸或改变年龄。输出一张完整写实图片，不拼贴。",
  ].join("\n\n");
}
