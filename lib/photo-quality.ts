import type { RegionCheck } from "./face-region";

export type PhotoQualityEvidence = {
  width: number; height: number; brightness: number; contrast: number;
  faceArea: number; facePixelWidth: number; tilt: number; perspectiveRatio: number;
  eyeWidthBalance?: number;
  regionCheck?: RegionCheck;
  regionDelta?: number;
  detectionRoute?: "whole" | "search";
  searchRegionCount?: number;
};
export type QualityReport = { score: number; label: string; notes: string[]; geometryReliable: boolean; geometryTier: "standard" | "preliminary" | "blocked"; recoveryHint?: string; blockers?: string[]; evidence?: PhotoQualityEvidence };

// Conservative UI gates, not a calibrated confidence or accuracy score.
// Image/landmark sampling stays in the browser; only local measurements enter.
export function assessPhotoQuality(evidence: PhotoQualityEvidence): QualityReport {
  const { width, height, brightness, contrast, faceArea, facePixelWidth, tilt, perspectiveRatio, eyeWidthBalance = 1 } = evidence;
  const numbers = [width, height, brightness, contrast, faceArea, facePixelWidth, tilt, perspectiveRatio, eyeWidthBalance, evidence.regionDelta ?? 0, evidence.searchRegionCount ?? 0];
  if (numbers.some(value => !Number.isFinite(value)) || width <= 0 || height <= 0 || facePixelWidth <= 0 || faceArea <= 0 || faceArea > 1 || tilt < 0 || perspectiveRatio < 0 || perspectiveRatio > 1 || eyeWidthBalance < 0 || eyeWidthBalance > 1 || contrast < 0 || brightness < 0 || brightness > 255) return {
    score: 45, label: "比例证据受限，请更换照片", geometryReliable: false, geometryTier: "blocked",
    recoveryHint: "请上传原始单人照片，或手动确认轮廓后继续选妆。",
    notes: ["无法稳定取得本次照片的质量数据，暂停自动轮廓与比例加分。请上传清晰、单人、正脸照片。"],
  };
  let score = 100;
  const notes: string[] = [];
  if (Math.min(width, height) < 640) { score -= 12; notes.push("分辨率偏低，细节可能略有误差"); }
  if (brightness < 58 || brightness > 220) { score -= 18; notes.push("光线偏暗或偏亮，建议使用均匀自然光"); }
  if (contrast < 6) { score -= 12; notes.push("照片细节偏软，建议使用更清晰的照片"); }
  if (faceArea < .14) { score -= 18; notes.push("脸部在画面中偏小，建议靠近一些拍摄"); }
  if (facePixelWidth < 420) {
    score -= 14;
    notes.push("脸部实际像素偏少，AI 妆后图可能缺少细节；建议使用原始照片，不要上传网页截图");
  }
  if (tilt > 9) { score -= 12; notes.push(tilt > 12 ? "头部倾斜影响比例，建议摆正后重新拍摄" : "头部略有倾斜，比例数据仅作参考"); }
  // Nose-tip asymmetry alone is not reliable yaw evidence. Natural asymmetry,
  // lens perspective and slightly turned heads can change this one ratio.
  // Require corroboration from projected eye widths, unless very asymmetric.
  const sideEvidence = perspectiveRatio < .4 || (perspectiveRatio < .65 && eyeWidthBalance < .72);
  if (sideEvidence) { score -= 18; notes.push("鼻部横向位置与两眼可见宽度共同提示偏侧，或左右投影差非常大；当前暂停自动比例，请正对镜头复拍"); }
  else if (perspectiveRatio < .65) notes.push("鼻部左右位置略不均衡，但眼宽未同时提示明显偏侧；不据此强判侧脸，是否采用比例还需结合倾斜、有效像素与曝光条件");
  if (evidence.detectionRoute === "search") notes.push(`整图初次未找到人脸，已在本地 ${evidence.searchRegionCount || 0} 个重叠取景中重新定位；不改变原图尺寸或像素。`);
  const hasWarning = notes.length > 0;
  const safeScore = Math.max(45, Math.min(99, score));
  // Detail warnings are independent of geometric usability: a clear compressed
  // portrait must not be blocked by several overlapping cosmetic warnings.
  const blockers: string[] = [];
  if (sideEvidence) blockers.push("左右投影提示明显偏侧");
  if (tilt > 12) blockers.push("头部明显倾斜");
  // 220px is a detail-warning boundary, not a universal failure threshold.
  // Moderate small faces may supply coarse ratios after a same-pixel regional
  // cross-check; extremely small faces still cannot support this conclusion.
  if (facePixelWidth < 96) blockers.push(`脸部横向仅约 ${Math.round(facePixelWidth)} px，低于初步比例所用的 96 px 工程下限`);
  else if (facePixelWidth < 220 && evidence.regionCheck !== "consistent") blockers.push("脸部像素有限，局部二次定位尚未取得一致的比例证据");
  if (evidence.regionCheck === "unstable") blockers.push(evidence.detectionRoute === "search" ? "分区定位与二次人脸局部的比例测量差异较大" : "整图与人脸局部的比例测量差异较大");
  if (evidence.detectionRoute === "search" && evidence.regionCheck !== "consistent") blockers.push("分区找回的人脸尚未取得局部二次比例一致证据");
  if (brightness < 30 || brightness > 242) blockers.push("脸部严重欠曝或过曝");
  const geometryReliable = blockers.length === 0;
  const geometryTier = !geometryReliable ? "blocked" : facePixelWidth < 220 || evidence.detectionRoute === "search" ? "preliminary" : "standard";
  const recoveryHint = sideEvidence || tilt > 12 ? "请正对镜头并摆正头部，或手动确认轮廓后继续选妆。" : brightness < 30 || brightness > 242 ? "请换用均匀光线的原始照片，或手动确认轮廓后继续选妆。" : evidence.regionCheck === "unstable" ? "整图与局部的关键点落位不稳定；请换用无遮挡的原始照片，或手动确认轮廓后继续选妆。" : "请上传尺寸更大的原始照片；脸在画面中较小时可先裁掉多余背景，但裁剪和放大不会增加真实细节。也可手动确认轮廓后继续选妆。";
  if (!geometryReliable) notes.push("本次暂停自动轮廓与比例加分；只用本人确认的轮廓、面颊状态与妆容偏好继续比较。");
  else if (geometryTier === "preliminary") notes.push("已用原始像素的人脸局部二次定位核对，允许初步比例参考；这不是精确脸型识别，轮廓候选仍需你核对。放大图片不会补出真实细节。");
  else if (!hasWarning) notes.push("正脸清晰，光线与脸部占比适合分析");
  return { score: safeScore, geometryReliable, geometryTier, recoveryHint: geometryReliable ? undefined : recoveryHint, notes, blockers, evidence: { ...evidence, eyeWidthBalance },
    label: !geometryReliable ? sideEvidence || tilt > 12 ? "比例证据受限，请补拍正脸" : "已识别人脸，比例证据仍受限" : geometryTier === "preliminary" ? "已识别人脸，可作初步轮廓参考" : !hasWarning && safeScore >= 86 ? "照片质量良好" : "照片可以使用，细节可能受限",
  };
}
