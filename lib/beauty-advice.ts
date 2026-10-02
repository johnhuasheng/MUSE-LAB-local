import { faceShapeProfile, type FaceShapeId } from "./face-shape-fit.ts";
import { combineFaceFit, type FaceFullnessChoice } from "./face-fullness-fit.ts";
import { createTutorialSearchPlans, type TutorialSearchPlan } from "./tutorial-plan.ts";
import { createPersonalizedMakeup } from "./personalized-makeup.ts";
import type { MatchContext } from "./makeup-match.ts";
import type { MakeupDetail } from "./makeup-trends.ts";
import { HAIR_PRESETS, STYLE_HAIR_PRESETS, type HairPresetId } from "./look-details.ts";
import { createDetailedPractice, type PracticeStep } from "./makeup-tutorial-depth.ts";

export type FaceMetrics = {
  faceRatio: number;
  lowerFace: number;
  eyeSpacing: number;
  eyeSpan: number;
  noseWidth: number;
  mouthWidth: number;
  lipFullness: number;
  jawRatio: number;
  // Optional additional local measurements; temple width is NOT a hairline measurement.
  templeRatio?: number;
  eyeGapToEyeWidth?: number;
  chinWidthRatio?: number;
  mouthOpenRatio?: number;
  // Visible lower lip centre height / mouth width. Not anatomical lip type.
  lowerLipSurfaceRatio?: number;
  // Eye-axis-aligned lower lid to nose base gap / face length; not cheek volume.
  midfaceSpaceRatio?: number;
  // Same uploaded pixels, second local detection. Not statistical confidence.
  outlineCrossCheck?: { faceRatio: number; jawRatio: number; templeRatio?: number };
};

export function describeFaceStructure(metrics: FaceMetrics) {
  const vertical = metrics.faceRatio < 1.16
    ? "纵向较紧凑"
    : metrics.faceRatio > 1.27
      ? "纵向较修长"
      : "纵横比例较均衡";
  const jaw = metrics.jawRatio >= 0.79
    ? "下颌相对较宽"
    : metrics.jawRatio < 0.70
      ? "下颌相对收窄"
      : "下颌宽度居中";
  return { vertical, jaw };
}

export type AdviceTopic = {
  id: "makeup" | "hair" | "contour";
  category: string;
  title: string;
  reason: string;
  steps: string[];
  practice: PracticeStep[];
  searchQuery: string;
  internationalQuery: string;
  tutorialSearch: TutorialSearchPlan;
};

export type BeautyAdvice = {
  outline: string;
  topics: AdviceTopic[];
};

export type ReferenceStyle = {
  name: string;
  steps: string[];
  advancedSteps?: string[];
  searchTerm: string;
  videoQuery?: string;
  internationalQuery?: string;
  id?: string; description?: string; detail?: MakeupDetail; tags?: string[]; visualTargets?: [string, string, string, string]; palette?: "warm" | "cool" | "neutral"; hairPreset?: string;
};

export function createBeautyAdvice(metrics: FaceMetrics, reference: ReferenceStyle, level: "starter" | "advanced" = "starter", faceShape?: FaceShapeId | null, fullness: FaceFullnessChoice = "unspecified", geometryReliable = true, context: MatchContext = {}): BeautyAdvice {
  const shape = faceShape ? faceShapeProfile(faceShape) : null;
  const fit = combineFaceFit(faceShape, fullness);
  const fullnessInternationalQuery = fit?.volume ? ` ${fit.volume.internationalTerm}` : "";
  const contourReliable = geometryReliable && context.contourReliable !== false;
  const compact = contourReliable && metrics.faceRatio < 1.16;
  const elongated = contourReliable && metrics.faceRatio > 1.27;
  const fullerJaw = contourReliable && metrics.jawRatio >= 0.79;
  const longerLowerFace = contourReliable && metrics.lowerFace >= 0.4;
  const limitedReason = "本次照片的角度或细节使比例证据受限，暂不据此决定妆色位置、发型重心或修容。按所选妆容与本人手动确认的布局比较，保留原五官与骨相。";
  const contourReason = "自动轮廓尚未确定，暂不根据相邻候选决定发型重心或修容。先比较本款妆色与自然脸周，或手动确认轮廓后再启用对应布局；不改变本人骨相。";

  const outline = !geometryReliable ? "照片比例证据受限，先按偏好与本人确认的布局比较" : !contourReliable ? "自动轮廓尚未确定，先比较妆色或手动确认布局" : compact
    ? "脸部长宽比相对偏紧凑"
    : elongated
      ? "脸部长宽比相对偏修长"
    : "脸部长宽比处于目前规则的中间区间";

  const makeupTechnique = compact ? "脸周提亮" : elongated ? "横向腮红" : "眼颊唇分区建议";

  const hairTitle = compact
    ? "顶部轻蓬的脸周层次"
    : elongated
      ? "侧向蓬松的锁骨层次"
      : fullerJaw
        ? "柔和包裹下颌的层次发"
        : "自然分缝的轻层次发";
  const hairSteps = compact
    ? ["发根轻微抬起，增加纵向空气感", "两侧留到颧骨以下的脸周发束", "先试虚拟效果或临时造型，再决定是否剪发"]
    : elongated
      ? ["重心放在耳侧到下颌的蓬松弧度", "刘海或侧分可试着打断过长的纵向线条", "避免只把头顶垫高、两侧紧贴"]
      : fullerJaw
        ? ["下颌旁保留柔软的弯曲层次", "分缝可从自然中分与轻侧分分别试起", "避免发尾刚好齐切在下颌最宽处"]
        : ["从自然中分或轻侧分试起", "脸周保留少量层次，不必遮住整张脸", "先用夹板或卷发棒尝试，再决定是否剪发"];
  const hairSearch = compact
    ? "圆脸 脸周层次 发根蓬松 发型教程"
    : elongated
      ? "长脸 侧分 锁骨发 蓬松 教程"
      : fullerJaw
        ? "方圆脸 层次发 脸周碎发 教程"
        : "自然分缝 轻层次发 打理教程";

  const contourTitle = fullerJaw
    ? "下颌与脸周的柔和过渡"
    : longerLowerFace
      ? "平衡下半脸视觉重心"
      : compact
        ? "轻量拉开脸周留白"
        : "保留轮廓的自然立体感";
  const contourSteps = fullerJaw
    ? ["修容只在下颌外缘少量晕开，不画明显硬线", "脸周碎发留出柔和弧度", "用镜子检查正面与侧面效果"]
    : longerLowerFace
      ? ["唇周和面中提亮保持轻薄", "腮红略横向展开，避免全部视觉重点落在下巴", "可尝试耳侧蓬松来平衡上下比例"]
      : compact
        ? ["额侧与下颌线只做极轻的明暗过渡", "面中提亮小范围集中，不扩大高光", "通过脸周发束调整视觉留白"]
        : ["先保留自然轮廓，不必追求明显修容", "在面中少量提亮并充分晕染边界", "调整分缝与耳侧蓬松度，先用临时造型试效果"];
  const makeupPlan = createPersonalizedMakeup(reference, metrics, faceShape, fullness, { ...context, geometryReliable }, level);
  const plans = createTutorialSearchPlans(reference, faceShape, hairSearch, fullness, level);
  const practice = createDetailedPractice(reference, makeupPlan);
  const presetId = reference.hairPreset || STYLE_HAIR_PRESETS[reference.id || ""];
  const styleHair = presetId && HAIR_PRESETS[presetId as HairPresetId];
  return {
    outline,
    topics: [
      {
        id: "makeup",
        category: "01 / 妆容",
        title: `${reference.name} · ${fit ? `${fit.label}布局` : makeupTechnique}`,
        reason: geometryReliable ? `${contourReliable ? `本次脸部长宽比约 ${metrics.faceRatio.toFixed(2)} 倍、` : "自动轮廓尚未确定；"}眼间距约占脸宽 ${(metrics.eyeSpacing * 100).toFixed(1)}%。以当前选择的风格灵感为色彩方向，再调整腮红与眼妆的摆放。${shape ? `当前比较${shape.label}布局，不要求改变本人骨相。` : ""}` : limitedReason,
        steps: makeupPlan.steps,
        practice: practice.makeup,
        tutorialSearch: plans[0],
        searchQuery: plans[0].scopes[0].query,
        internationalQuery: `${reference.internationalQuery ?? "makeup tutorial"}${shape ? ` ${shape.english.toLowerCase()} face blush placement` : ""}${fullnessInternationalQuery}${level === "advanced" ? " advanced" : " beginner"}`,
      },
      {
        id: "hair",
        category: "02 / 发型",
        title: styleHair ? `${styleHair.label}${fit ? ` · ${fit.label}布局` : " · 本款造型"}` : fit ? `${fit.label} · 发型结构参考` : hairTitle,
        reason: !geometryReliable ? limitedReason : !contourReliable ? contourReason : `脸长约为脸宽的 ${metrics.faceRatio.toFixed(2)} 倍，下颌宽度约占脸宽 ${(metrics.jawRatio * 100).toFixed(1)}%。这只是选择发型轮廓的尝试方向，不代表头发质地或真实头型判断。`,
        steps: styleHair ? [...styleHair.details, ...makeupPlan.hairFit.notes] : fit ? [fit.hair, shape?.avoid || fit.boundary, "先用临时造型或本人妆后图比较，再决定是否剪发"] : hairSteps,
        practice: practice.hair,
        tutorialSearch: plans[1],
        searchQuery: plans[1].scopes[0].query,
        internationalQuery: `${shape ? `${shape.english.toLowerCase()} face framing hairstyle tutorial` : compact ? "round face framing layers volume tutorial" : elongated ? "long face side volume hairstyle tutorial" : "face framing layers hairstyle tutorial"}${fullnessInternationalQuery}`,
      },
      {
        id: "contour",
        category: "03 / 头部与脸周修饰",
        title: fit ? `${fit.label} · 保留轮廓的妆色修饰` : contourTitle,
        reason: !geometryReliable ? limitedReason : !contourReliable ? contourReason : `下半脸长度约占脸长 ${(metrics.lowerFace * 100).toFixed(1)}%，下颌宽度约占脸宽 ${(metrics.jawRatio * 100).toFixed(1)}%。建议从可卸除的妆容与临时发型开始试。`,
        steps: makeupPlan.cheekFit.placement ? [makeupPlan.cheekFit.placement, ...makeupPlan.cheekFit.notes] : fit ? [fit.contour, fit.blush, shape?.avoid || fit.boundary] : contourSteps,
        practice: practice.contour,
        tutorialSearch: plans[2],
        searchQuery: plans[2].scopes[0].query,
        internationalQuery: `${shape ? `${shape.english.toLowerCase()} face soft contour tutorial` : fullerJaw ? "soft jaw contour makeup tutorial" : elongated ? "long face blush placement tutorial" : "natural face contour tutorial"}${fullnessInternationalQuery}`,
      },
    ],
  };
}

export const VIDEO_PLATFORMS = [
  { id: "bilibili", name: "哔哩哔哩", detail: "站内教程搜索", language: "zh" },
  { id: "douyin", name: "抖音", detail: "短视频搜索", language: "zh" },
  { id: "kuaishou", name: "快手", detail: "短视频搜索", language: "zh" },
  { id: "xiaohongshu", name: "小红书", detail: "笔记与视频搜索", language: "zh" },
  { id: "weibo", name: "微博", detail: "微博搜索，视频筛选视平台可用", language: "zh" },
  { id: "youtube", name: "YouTube", detail: "视频搜索，视地区可用", language: "en" },
  { id: "tiktok", name: "TikTok", detail: "视频搜索，可能要求登录", language: "en" },
  { id: "x", name: "X", detail: "视频帖搜索，可能要求登录", language: "en" },
  { id: "facebook", name: "Facebook", detail: "Watch 搜索，可能要求登录", language: "en" },
  { id: "instagram", name: "Instagram", detail: "关键词搜索，可能要求登录", language: "en" },
  { id: "google", name: "Google 视频", detail: "全网视频搜索", language: "en" },
  { id: "bing", name: "Bing 视频", detail: "全网视频搜索", language: "en" },
] as const;

export function videoSearchUrl(platform: (typeof VIDEO_PLATFORMS)[number]["id"], query: string, internationalQuery = query) {
  const encoded = encodeURIComponent(["youtube", "tiktok", "x", "facebook", "instagram", "google", "bing"].includes(platform) ? internationalQuery : query);
  switch (platform) {
    case "bilibili":
      return `https://search.bilibili.com/all?keyword=${encoded}`;
    case "douyin":
      return `https://www.douyin.com/search/${encoded}?type=video`;
    case "kuaishou":
      return `https://www.kuaishou.com/search/video?searchKey=${encoded}`;
    case "xiaohongshu":
      return `https://www.xiaohongshu.com/search_result/?keyword=${encoded}`;
    case "weibo":
      return `https://s.weibo.com/weibo?q=${encoded}&hasvideo=1`;
    case "youtube":
      return `https://www.youtube.com/results?search_query=${encoded}`;
    case "tiktok":
      return `https://www.tiktok.com/search/video?q=${encoded}`;
    case "x":
      return `https://x.com/search?q=${encoded}&f=video`;
    case "facebook":
      return `https://www.facebook.com/watch/search/?q=${encoded}`;
    case "instagram":
      return `https://www.instagram.com/explore/search/keyword/?q=${encoded}`;
    case "google":
      return `https://www.google.com/search?tbm=vid&q=${encoded}`;
    case "bing":
      return `https://www.bing.com/videos/search?q=${encoded}`;
  }
}
