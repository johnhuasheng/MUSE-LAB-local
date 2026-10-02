import type { FaceMetrics } from "./beauty-advice.ts";
import type { MatchContext } from "./makeup-match.ts";
import { makeupTutorialTargets } from "./makeup-tutorial-targets.ts";

export type LipTechniqueFit = { area: "two-zone" | "single-surface" | "local-finish"; workspace: "narrow" | "available" | "expression-limited" | "unknown"; notes: string[]; ruleBonus: number };

// Only a recipe's authored footprint + usable photo geometry. No race, natural
// lip-colour/undertone or anatomical "thin/thick" classification is inferred.
export function personalLipTechniqueFit(style: { id?: string }, metrics: FaceMetrics, context: MatchContext = {}): LipTechniqueFit {
  const finish = makeupTutorialTargets(style.id)?.lipFinishId;
  if (finish === "lowerCenterGloss") {
    const notes = ["本款暖玫底色保持完整，上唇和下唇外缘柔哑，透明薄光仅在本人下唇中央；不是浅色唇心、双色渐层或满唇漆光。"];
    let workspace: LipTechniqueFit["workspace"] = "unknown";
    const lower = metrics.lowerLipSurfaceRatio, open = metrics.mouthOpenRatio;
    if (context.geometryReliable === false) notes.push("照片比例证据受限：不使用下唇测量扩大光泽范围，先按可见下唇中心点涂，不为腾出面积改变嘴唇。");
    else if (Number.isFinite(open) && open! > .12) {
      workspace = "expression-limited";
      notes.push("本次张口或微笑影响可见唇面：不把此时测量当静态唇形，保持原表情，在可见下唇中心少量点光，不强制闭嘴、加厚或扩唇。");
    } else if (Number.isFinite(open) && open! >= 0 && Number.isFinite(lower) && lower! >= .015 && lower! <= .35) {
      // Engineering execution reminder only, never an anatomical lip label or match probability.
      workspace = lower! < .08 ? "narrow" : "available";
      notes.push(`本次闭口照片可见下唇中心高度约为唇宽的${(lower! * 100).toFixed(1)}%，只作点光范围参考，不是薄唇/厚唇分类或适配概率。`);
      notes.push(workspace === "narrow" ? "下唇可见纵向空间较紧：用去余量的小唇刷只试中央一点薄光，保留下唇外缘柔哑；不为反光加厚唇体或把光涂到皮肤。" : "下唇中心先试小范围透明薄光，核对主色仍完整、上唇和下唇外缘仍柔哑；空间较多也不自动涂满下唇。");
    } else notes.push("未取得可用闭口下唇测量：不借用上下唇总高度猜测下唇面积，先按本人可见下唇中心点涂，必要时补自然闭口照片。");
    return { area: "local-finish", workspace, notes, ruleBonus: 0 };
  }
  const twoZone = ["outerDarkOmbre", "centerOmbre", "glossyContour", "contoured"].includes(finish || "");
  const notes = twoZone ? [finish === "outerDarkOmbre"
    ? "本款上下唇外带深、中央浅，两区均在本人原唇缘内；只接窄缝，不反转为深唇心咬唇，不扩唇或用白遮瑕增加浅区。"
    : "本款外带与唇心按原配方分别落色，分区只在本人原唇缘内缩放；不把双调糊成单色，不扩唇增加画布。"]
    : ["本款沿本人可见唇面与原唇缘执行原有色相和质地，不因唇部比例自动添加深唇线、双色或扩唇。"];
  let workspace: LipTechniqueFit["workspace"] = "unknown", ruleBonus = 0;
  const open = metrics.mouthOpenRatio;
  if (context.geometryReliable === false) notes.push("照片比例证据受限：不使用唇厚/唇宽估计分区大小或加减执行权重；仍按可见唇缘和你选定的配方试色。");
  else if (Number.isFinite(open) && open! > .12) {
    workspace = "expression-limited";
    notes.push("本次张口或微笑使唇面拉伸：不把此时唇厚/宽当静态唇形，也不为双调空间加减分；保持原表情，在可见唇面内分别铺色，不为腾出浅色区闭嘴、加厚或扩唇。");
  } else if (Number.isFinite(open) && open! >= 0 && Number.isFinite(metrics.lipFullness) && metrics.lipFullness >= .04 && metrics.lipFullness <= .8) {
    // This .20 engineering boundary is a conservative execution warning,
    // NOT calibrated lip anatomy, attractiveness or a suitability probability.
    workspace = metrics.lipFullness < .20 ? "narrow" : "available";
    if (twoZone) {
      notes.push(`本次闭口照片的可见唇面纵横比约${metrics.lipFullness.toFixed(2)}，仅作两区摆放参考，不是固定唇型结论。`);
      if (workspace === "narrow") {
        ruleBonus = -.8;
        notes.push("两区需收窄：先用小唇刷试窄外带与中央色，保留可辨接缝；若现场两色仍无法同时看清，先降低外带宽度，不把唇缘画到皮肤上。执行提醒权重−0.8，不代表不适合或适配概率。");
      } else notes.push("可先在本人可见唇面内比较双区，外带和中央色分别缩放，不照搬参考人物的色带宽度；空间较多也不自动加深、加亮或加厚。");
    }
  } else if (twoZone) notes.push("未取得可用闭口唇面测量：不猜测静态唇厚、不为双调空间加减分；先在本人可见唇面内试窄色带，必要时补一张自然闭口正脸。");
  return { area: twoZone ? "two-zone" : "single-surface", workspace, notes, ruleBonus };
}
