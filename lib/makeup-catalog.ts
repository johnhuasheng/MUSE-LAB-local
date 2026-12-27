import type { FaceMetrics } from "./beauty-advice";
import { faceShapeProfile, type FaceShapeId } from "./face-shape-fit.ts";
import { faceFullnessProfile, type FaceFullnessChoice } from "./face-fullness-fit.ts";
import { TREND_RECIPES, type MakeupDetail, type TrendSourceId } from "./makeup-trends.ts";
import { EXPLORE_RECIPES } from "./makeup-explore.ts";
import { NOON_RECIPES } from "./makeup-noon.ts";
import { NOON_SECOND_RECIPES } from "./makeup-noon-second.ts";
import { NOON_THIRD_RECIPES } from "./makeup-noon-third.ts";
import { AFTERNOON_RECIPES } from "./makeup-afternoon.ts";
import { GLOBAL_RECIPES } from "./makeup-global.ts";
import { EVENING_RECIPES } from "./makeup-evening.ts";
import { NIGHT_RECIPES } from "./makeup-night.ts";
import { PRECISION_RECIPES } from "./makeup-precision.ts";
import { TUTORIAL_LOOK_RECIPES } from "./makeup-tutorial-looks.ts";
import { EASTASIA_RECIPES } from "./makeup-eastasia.ts";
import { EASTASIA_EXPANDED_RECIPES } from "./makeup-eastasia-expanded.ts";
import { EASTASIA_STUDIO_RECIPES } from "./makeup-eastasia-studio.ts";
import { EASTASIA_DETAIL_RECIPES } from "./makeup-eastasia-detail.ts";
import { EASTASIA_ACCENT_RECIPES } from "./makeup-eastasia-accent.ts";
import { EASTASIA_FINISH_RECIPES } from "./makeup-eastasia-finish.ts";
import { additionalMatchEvidence, styleEmphasis, type MatchContext } from "./makeup-match.ts";
import { makeupPlacementFit, type PlacementFit } from "./makeup-placement-fit.ts";
import { eyeSpacingEvidence } from "./face-geometry.ts";
import { personalHairFit } from "./hair-placement-fit.ts";
import { EASTASIA_REFERENCE_VARIANTS } from './eastasia-reference-variants.ts';
import { getMakeupVisualTargets } from './makeup-visual-targets.ts';
import { STYLE_HAIR_PRESETS } from './look-details.ts';

export type Occasion = "daily" | "work" | "date" | "camera" | "evening";
export type MakeupIntensity = "light" | "balanced" | "bold";
export type PalettePreference = "any" | "warm" | "cool" | "neutral";
export type TutorialLevel = "starter" | "advanced";
export type StyleGroup = "natural" | "soft" | "defined" | "creative";
export const STYLE_GROUPS: Array<{ id: StyleGroup; label: string }> = [
  { id: "natural", label: "日常通勤" }, { id: "soft", label: "柔甜气色" },
  { id: "defined", label: "轮廓与晚宴" }, { id: "creative", label: "色彩创意" },
];

export type StylePreferences = {
  occasion: Occasion;
  intensity: MakeupIntensity;
  palette: PalettePreference;
  level: TutorialLevel;
};

type Placement = "lift" | "horizontal" | "innerLight" | "outerBlend" | "centerFocus" | "softContour";
const PLACEMENT_LABELS: Record<Placement, string> = {
  lift: "斜上收束的重心", horizontal: "横向展开的腮红", innerLight: "眼头局部提亮",
  outerBlend: "眼尾柔和过渡", centerFocus: "面中集中的重心", softContour: "低对比脸周过渡",
};

export type MakeupStyle = {
  id: string;
  name: string;
  english: string;
  image: string;
  description: string;
  searchTerm: string;
  videoQuery: string;
  internationalQuery: string;
  tags: string[];
  steps: string[];
  advancedSteps: string[];
  color: string;
  intensity: 1 | 2 | 3;
  palette: Exclude<PalettePreference, "any">;
  occasions: Occasion[];
  placements: Placement[];
  preview: { blush: string; lip: string; eye: string };
  group?: StyleGroup;
  visualTargets?: [string, string, string, string];
  hairPreset?: string;
  primaryFocus?: "eyes" | "lips" | "cheeks";
  referenceBaseId?: string;
  detail?: MakeupDetail;
  sources?: TrendSourceId[];
  collection?: "expanded" | "explore" | "noon" | "afternoon" | "global" | "evening" | "night" | "precision" | "tutorial" | "eastasia";
};

export type RuleContribution = { label: string; value: number };
export type RankedMakeupStyle = MakeupStyle & { ruleScore: number; contributions: RuleContribution[]; reasons: string[]; cautions?: string[]; placementFit: PlacementFit; hairFit: ReturnType<typeof personalHairFit> };

export const DEFAULT_PREFERENCES: StylePreferences = {
  occasion: "daily",
  intensity: "balanced",
  palette: "any",
  level: "starter",
};

export const OCCASIONS: Array<{ id: Occasion; label: string }> = [
  { id: "daily", label: "日常" },
  { id: "work", label: "通勤" },
  { id: "date", label: "约会" },
  { id: "camera", label: "拍照" },
  { id: "evening", label: "晚间" },
];

export const INTENSITIES: Array<{ id: MakeupIntensity; label: string }> = [
  { id: "light", label: "轻透" },
  { id: "balanced", label: "适中" },
  { id: "bold", label: "鲜明" },
];

export const PALETTES: Array<{ id: PalettePreference; label: string }> = [
  { id: "any", label: "色调不限" },
  { id: "warm", label: "偏暖" },
  { id: "cool", label: "偏冷" },
  { id: "neutral", label: "中性" },
];

export function styleGroup(style: MakeupStyle): StyleGroup {
  if (style.group) return style.group;
  if (["clean-skin", "latte-cocoa"].includes(style.id)) return "natural";
  if (["rosy-clean", "peach-glow"].includes(style.id)) return "soft";
  if (style.id === "lilac-liner") return "creative";
  return "defined";
}

export type CatalogCollection = "all" | "new" | "latest" | "noon" | "afternoon" | "global" | "evening" | "night" | "precision" | "tutorial" | "eastasia" | "trend";
export type CatalogSort = "recommended" | "name" | "light-first";
export function filterMakeupCatalog<T extends MakeupStyle>(styles: T[], query: string, group: StyleGroup | "all", collection: CatalogCollection, sort: CatalogSort): T[] {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const filtered = styles.filter((style) => {
    const text = [style.name, style.english, style.description, ...style.tags, style.searchTerm, style.internationalQuery].join(" ").toLocaleLowerCase();
    return (group === "all" || styleGroup(style) === group)
      && (collection === "all" || (collection === "new" ? style.collection === "expanded" : collection === "latest" ? style.collection === "explore" : collection === "noon" ? style.collection === "noon" : collection === "afternoon" ? style.collection === "afternoon" : collection === "global" ? style.collection === "global" : collection === "evening" ? style.collection === "evening" : collection === "night" ? style.collection === "night" : collection === "precision" ? style.collection === "precision" : collection === "tutorial" ? style.collection === "tutorial" : collection === "eastasia" ? style.collection === "eastasia" : Boolean(style.sources?.length)))
      && terms.every((term) => text.includes(term));
  });
  if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  if (sort === "light-first") filtered.sort((a, b) => a.intensity - b.intensity);
  if (sort === "recommended" && query.trim()) filtered.sort((a, b) => Number(b.name.toLocaleLowerCase() === query.trim().toLocaleLowerCase()) - Number(a.name.toLocaleLowerCase() === query.trim().toLocaleLowerCase()));
  return filtered;
}

function recipe(options: {
  id: string; name: string; english: string; group: StyleGroup; description: string;
  palette: MakeupStyle["palette"]; intensity: 1 | 2 | 3; occasions: Occasion[];
  tags: string[]; targets: [string, string, string, string]; hair: string;
  colors: [string, string, string]; placements: Placement[]; query: string; international: string;
  detail?: MakeupDetail; sources?: TrendSourceId[]; primaryFocus?: MakeupStyle["primaryFocus"];
}): MakeupStyle {
  return {
    id: options.id, name: options.name, english: options.english, group: options.group,
    // Each recipe has its own generated portrait made from these exact targets.
    // Never substitute a different style's portrait when adding a new recipe.
    image: `/references/${options.id}.webp`, description: options.description, palette: options.palette, intensity: options.intensity,
    occasions: options.occasions, tags: options.tags, visualTargets: options.targets, hairPreset: options.hair,
    searchTerm: `${options.query} 教程`, videoQuery: `${options.query} 教程`, internationalQuery: options.international,
    steps: [options.detail?.base || "按需遮瑕，保留真实皮肤纹理，先完成均匀底妆", ...options.targets],
    advancedSteps: options.detail ? [options.detail.base, options.targets[0], options.detail.linerLash, options.targets[1], options.targets[2], options.detail.highlight, options.targets[3], options.detail.finish] : ["分区遮瑕与定妆，面中和脸周分别控制质地", `分两层完成眼妆：${options.targets[0]}`, `先梳理毛流再补空隙：${options.targets[1]}`, `先定位再柔化边界：${options.targets[2]}`, `描边、填色、检查质地：${options.targets[3]}`],
    placements: options.placements, color: options.colors[1],
    preview: { eye: options.colors[0], blush: options.colors[1], lip: options.colors[2] },
    detail: options.detail, sources: options.sources, primaryFocus: options.primaryFocus,
  };
}

export const MAKEUP_STYLES: MakeupStyle[] = [
  {
    id: "clean-skin", name: "清透裸感", english: "CLEAN SKIN", image: "/references/clean-skin.webp",
    description: "保留皮肤质感，以轻薄底妆、自然眉和柔和唇色完成低负担妆面。",
    searchTerm: "清透裸妆 原生感 妆容 教程", videoQuery: "清透裸妆 新手 教程",
    internationalQuery: "clean girl natural makeup tutorial",
    tags: ["原生感", "低饱和", "轻薄底妆"],
    steps: ["按需遮瑕，底妆薄涂并保留真实皮肤纹理", "顺着原生眉形梳理毛流", "眼部用浅棕色轻扫眼窝", "腮红少量点在面中并晕开边界", "裸粉唇色薄涂，检查自然光效果"],
    advancedSteps: ["分区薄涂底妆，只在需要处叠加遮瑕", "用两种浅棕建立眉毛前虚后实的层次", "睫毛根部压线，再用干净刷具晕开", "奶油腮红与粉状腮红少量叠加", "唇线轻轻修整边缘，中央增加透明光泽"],
    color: "#aa827a", intensity: 1, palette: "neutral", occasions: ["daily", "work", "date"],
    placements: ["horizontal", "innerLight", "softContour"],
    preview: { blush: "#d48783", lip: "#a96368", eye: "#8d716a" },
  },
  {
    id: "rosy-clean", name: "清透玫瑰", english: "ROSY CLEAN", image: "/references/rosy-clean.webp",
    description: "低饱和玫瑰色集中在眼尾和面中，保留清爽底妆与水润唇色。",
    searchTerm: "清透玫瑰妆 日常妆容 教程", videoQuery: "玫瑰妆 教程",
    internationalQuery: "soft rose makeup tutorial",
    tags: ["玫瑰色", "自然睫毛", "水光唇"],
    steps: ["轻薄半哑光底妆", "灰棕眉形顺着原生眉弧度", "玫瑰色集中在眼尾并轻扫下眼睑", "面中腮红少量横向晕开", "透明感浆果唇"],
    advancedSteps: ["薄层底妆和局部遮瑕分开完成", "冷玫瑰与灰棕眼影叠出浅深层次", "眼尾贴睫毛根画短线后用刷具柔化", "面中腮红与外侧过渡色无痕衔接", "唇边柔化、唇心叠加一层透亮色"],
    color: "#d66582", intensity: 1, palette: "cool", occasions: ["daily", "date", "camera"],
    placements: ["horizontal", "innerLight", "centerFocus"],
    preview: { blush: "#c56a85", lip: "#a84f69", eye: "#9d7187" },
  },
  {
    id: "peach-glow", name: "暖杏微光", english: "PEACH LIGHT", image: "/references/peach-glow.webp",
    description: "暖杏与珊瑚色统一眼、颊、唇色温，强调轻盈气色。",
    searchTerm: "暖杏蜜桃妆 新手 日常妆 教程", videoQuery: "蜜桃妆 教程",
    internationalQuery: "peach glow makeup tutorial",
    tags: ["蜜桃色", "柔光底妆", "珊瑚唇"],
    steps: ["暖调柔光底妆", "浅棕眉色贴近发色", "杏色眼影薄铺并晕开边缘", "腮红从面中向斜上轻扫", "珊瑚色缎光唇"],
    advancedSteps: ["面中提亮、脸周保持轻薄底妆", "暖棕阴影只压在睫毛根与眼尾", "腮红用两层薄涂形成斜上渐层", "鼻尖与下巴只点到为止", "唇色先铺底再叠透明珊瑚光泽"],
    color: "#d28a68", intensity: 1, palette: "warm", occasions: ["daily", "date", "camera"],
    placements: ["lift", "outerBlend", "softContour"],
    preview: { blush: "#d98a6f", lip: "#c77260", eye: "#aa795d" },
  },
  {
    id: "latte-cocoa", name: "可可拿铁", english: "COCOA LATTE", image: "/references/latte-cocoa.webp",
    description: "米棕、可可和奶茶色逐层叠加，适合想把日常妆做得更精致的人。",
    searchTerm: "拿铁妆 可可棕 眼妆 教程", videoQuery: "拿铁妆 可可棕 教程",
    internationalQuery: "latte makeup brown eyeshadow tutorial",
    tags: ["棕调", "层次眼妆", "奶茶唇"],
    steps: ["柔雾底妆薄铺全脸", "中性棕眉轻轻补全空隙", "浅棕打底、可可棕压眼尾", "暖棕腮红贴合颧骨上缘", "奶茶玫瑰唇"],
    advancedSteps: ["用两种底妆质地控制面中与脸周光泽", "眼窝过渡、睫毛根加深、眼尾收束三层完成", "棕色眼线由细到粗试画并紧贴睫毛", "腮红和修容使用同一暖棕色系", "唇线浅修边界并叠加奶茶唇釉"],
    color: "#9c715f", intensity: 2, palette: "neutral", occasions: ["work", "date", "camera", "evening"],
    placements: ["lift", "outerBlend", "softContour"],
    preview: { blush: "#ad7468", lip: "#935e59", eye: "#765249" },
  },
  {
    id: "bronze-terra", name: "日晒铜棕", english: "BRONZE TERRA", image: "/references/bronze-terra.webp",
    description: "铜金眼妆和陶土腮红形成暖调立体感，适合镜头和夏日氛围。",
    searchTerm: "日晒妆 铜棕眼妆 陶土腮红 教程", videoQuery: "铜棕日晒妆 教程",
    internationalQuery: "bronze terracotta makeup tutorial",
    tags: ["铜棕眼妆", "陶土腮红", "暖调"],
    steps: ["均匀肤色并保留自然光泽", "铜棕色眼影沿眼窝向外晕开", "下眼睑少量呼应暖棕色", "陶土腮红横向连接颧骨", "肉桂唇色薄涂"],
    advancedSteps: ["底妆只在面中提高遮盖，脸周保持通透", "哑光棕定眼窝、铜金色点在眼球中央", "细眼线只在睫毛根部加深", "陶土腮红与少量古铜色柔和衔接", "唇线修整后叠两种暖调唇色"],
    color: "#b8704d", intensity: 2, palette: "warm", occasions: ["date", "camera", "evening"],
    placements: ["horizontal", "outerBlend", "softContour"],
    preview: { blush: "#bc6b4f", lip: "#9f5849", eye: "#a16843" },
  },
  {
    id: "vintage-red", name: "复古红唇", english: "VINTAGE RED", image: "/references/vintage-red.webp",
    description: "干净眼妆与清晰红唇构成重点，适合晚间活动或需要更鲜明的形象。",
    searchTerm: "复古红唇妆 眼线 进阶 教程", videoQuery: "复古红唇妆 教程",
    internationalQuery: "classic red lip vintage makeup tutorial",
    tags: ["红唇", "精细眼线", "晚间"],
    steps: ["选择均匀但不过厚的底妆", "自然眉尾略延长", "贴睫毛根画细眼线", "腮红保持克制", "先用唇线笔勾勒轮廓，再填满红唇"],
    advancedSteps: ["局部校色后以薄层底妆统一肤色", "眼线分段画出短而利落的上扬尾", "假睫毛或睫毛簇只加在眼尾", "红唇先描边、再填色、轻按纸巾后复涂", "检查左右唇峰与边界，再少量修饰脸周"],
    color: "#a34d53", intensity: 3, palette: "neutral", occasions: ["camera", "evening"],
    placements: ["centerFocus", "lift", "outerBlend"],
    preview: { blush: "#b66e68", lip: "#a7333d", eye: "#6d4c4c" },
  },
  {
    id: "cool-smoky", name: "冷调烟灰", english: "GRAPHITE EYE", image: "/references/cool-smoky.webp",
    description: "灰紫与炭棕强调眼部轮廓，其他区域保持干净，妆面更利落。",
    searchTerm: "冷调烟熏妆 灰紫眼妆 教程", videoQuery: "冷调 灰棕 烟熏妆 教程",
    internationalQuery: "soft cool smoky eye makeup tutorial",
    tags: ["灰紫眼影", "利落轮廓", "雾面唇"],
    steps: ["中性调柔焦底妆", "眉尾自然拉长", "炭棕贴睫毛根轻轻晕染", "腮红只用少量低饱和色", "冷豆沙雾面唇"],
    advancedSteps: ["眼部先打底降低飞粉", "灰棕过渡色铺眼窝、炭棕压眼尾和下眼睑", "用干净刷子向外晕开边界，不扩大到眉骨", "眼线与睫毛根填色连接", "面颊与唇部选低饱和色平衡重点"],
    color: "#69616f", intensity: 3, palette: "cool", occasions: ["camera", "evening"],
    placements: ["outerBlend", "lift", "softContour"],
    preview: { blush: "#a7778e", lip: "#895c71", eye: "#61556d" },
  },
  {
    id: "lilac-liner", name: "紫雾眼线", english: "LILAC LINER", image: "/references/lilac-liner.webp",
    description: "紫雾色眼影与细眼线营造轻创意妆感，适合拍照和晚间尝试。",
    searchTerm: "紫色眼影 细眼线 创意妆 教程", videoQuery: "紫色眼影 眼线 教程",
    internationalQuery: "lilac graphic liner makeup tutorial",
    tags: ["紫调", "细眼线", "拍照"],
    steps: ["底妆保持清爽均匀", "浅紫色薄扫眼窝", "深紫细眼线沿眼尾延伸一点", "冷玫瑰腮红少量点涂", "豆沙紫唇色收束整体"],
    advancedSteps: ["眼部遮瑕与定妆分区处理", "紫灰过渡色铺眼窝，珠光只点眼球中央", "用细刷描出上扬但不过长的眼尾", "眼下与眼尾小范围呼应紫色", "面颊、唇部降低饱和度，避免争夺眼妆焦点"],
    color: "#86729c", intensity: 3, palette: "cool", occasions: ["camera", "evening"],
    placements: ["outerBlend", "innerLight", "centerFocus"],
    preview: { blush: "#b4779b", lip: "#985d80", eye: "#796292" },
  },
  recipe({ id: "soft-korean", name: "韩系柔雾", english: "SOFT MATTE", group: "natural", description: "米灰眼窝、短棕眼线与柔雾豆沙唇，重点是干净边界而非水光滤镜。", palette: "neutral", intensity: 1, occasions: ["daily", "work"], tags: ["米灰眼窝", "柔雾豆沙唇"], hair: "curtain-layers", colors: ["#8f7b73", "#c88e92", "#aa747c"], placements: ["innerLight", "horizontal", "softContour"], query: "韩系柔雾妆 米灰眼影 豆沙唇", international: "soft matte Korean makeup muted rose lip tutorial", targets: ["米灰色铺活动眼皮，灰棕在眼尾形成短三角；棕色眼线紧贴睫毛根，结束在原眼尾附近", "灰棕细毛流，保留原眉峰，眉头浅于眉尾", "低饱和粉豆沙横向铺在颧骨内侧，边界柔雾，不画大片暖橘", "中性豆沙雾面唇，完整填色但不扩大唇线，不叠高亮透明油"] }),
  recipe({ id: "japanese-apricot", name: "日系杏茶", english: "APRICOT TEA", group: "natural", description: "杏茶眼影、砖杏腮红和茶橘唇，暖而克制，与粉玫瑰明确区分。", palette: "warm", intensity: 1, occasions: ["daily", "work", "date"], tags: ["杏茶眼影", "茶橘唇"], hair: "air-bob", colors: ["#b08058", "#ce9979", "#b77960"], placements: ["horizontal", "innerLight"], query: "日系杏茶妆 茶橘口红", international: "Japanese apricot tea makeup orange brown lip tutorial", targets: ["杏茶哑光眼影在活动眼皮完整铺色，红棕压睫毛根，下眼睑保留浅杏呼应", "浅暖棕毛流眉，眉头疏松，眉尾不加粗", "砖杏色横向分布在颧骨中段，避免冷粉中心圆点", "茶橘棕缎光唇，沿原唇形均匀填色，不用荧光橘替代"] }),
  recipe({ id: "milk-tea-rose", name: "奶茶豆沙", english: "MILK TEA ROSE", group: "natural", description: "灰米棕眼影与中性豆沙唇构成通勤妆，低饱和不等于没有唇色。", palette: "neutral", intensity: 2, occasions: ["work", "daily", "date"], tags: ["灰米棕", "豆沙缎光"], hair: "low-pony", colors: ["#927c72", "#b98484", "#9e686d"], placements: ["lift", "outerBlend", "softContour"], query: "奶茶豆沙妆 通勤 灰棕眼影", international: "milk tea muted rose office makeup tutorial", targets: ["灰米棕过渡眼窝，深灰棕压眼尾，眼球中央保留米色缎光而非金属亮片", "中性棕眉，眉尾有清楚毛流但不增加眉骨高度", "奶茶粉棕腮红沿颧骨向耳前过渡，不铺到鼻翼", "中性豆沙色缎光唇，边缘清楚，保留本人唇峰"] }),
  recipe({ id: "rose-date", name: "玫瑰约会", english: "ROSE DATE", group: "soft", description: "玫瑰珠光眼妆与莓粉唇，比清透玫瑰更有层次和明确妆感。", palette: "cool", intensity: 2, occasions: ["date", "camera"], tags: ["玫瑰珠光", "莓粉唇"], hair: "soft-waves", colors: ["#a1768e", "#c47893", "#b35c79"], placements: ["horizontal", "innerLight", "centerFocus"], query: "玫瑰约会妆 玫瑰眼影 莓粉唇", international: "romantic rose shimmer makeup berry pink lips tutorial", targets: ["玫瑰色覆盖活动眼皮，灰紫加深眼尾，中央有细玫瑰珠光；下眼睑呼应玫瑰而非暖铜棕", "冷棕毛流眉，保持原眉峰与左右位置", "玫瑰腮红在面中横向柔化，鼻梁不额外涂大片色块", "莓粉缎光唇，完整替换原唇配色，唇心略亮，边缘仍保留原形"] }),
  recipe({ id: "doll-lash", name: "甜系簇睫", english: "LASH FOCUS", group: "soft", description: "粉米眼影、分明簇睫与樱桃果冻唇，睫毛改变而不放大眼睛。", palette: "cool", intensity: 2, occasions: ["date", "camera"], tags: ["分明簇睫", "樱桃唇"], hair: "half-up", colors: ["#bfa0a2", "#d898a5", "#bf6679"], placements: ["innerLight", "centerFocus"], query: "甜系簇状睫毛妆 樱桃果冻唇", international: "cluster lash pink doll makeup cherry glossy lips tutorial", targets: ["粉米眼影铺底，睫毛以短簇根根分明，眼球中央和眼尾长度有区别；不要改变眼裂或凭空增加下眼袋", "灰棕细毛流眉，保持原眉毛位置", "冷粉腮红在苹果肌上缘形成柔和圆弧，不把面部涂白", "樱桃粉红果冻唇，颜色集中但不扩大嘴唇，保留原唇线"] }),
  recipe({ id: "sunset-peach", name: "落日珊瑚", english: "SUNSET CORAL", group: "soft", description: "珊瑚橘眼颊与赤陶唇，颜色比暖杏更鲜明，但不改整张图的色温。", palette: "warm", intensity: 2, occasions: ["date", "camera", "evening"], tags: ["珊瑚橘", "赤陶唇"], hair: "textured-bun", colors: ["#c0825d", "#d08368", "#b86655"], placements: ["horizontal", "outerBlend"], query: "落日珊瑚妆 橘色眼影 赤陶唇", international: "sunset coral makeup terracotta lips tutorial", targets: ["珊瑚橘铺活动眼皮，赤棕压眼尾，中央金杏微闪只在局部", "暖棕毛流眉，原眉形不变", "珊瑚橘腮红沿颧骨横向铺开，与原粉色腮红明显区分，不能暖化全身肤色", "赤陶橘棕缎光唇，均匀覆盖而不是透明唇油"] }),
  recipe({ id: "cat-eye", name: "猫系上扬", english: "CAT LINER", group: "defined", description: "黑棕上扬眼线与可可豆沙唇，改变眼线方向，不改变眼睛大小。", palette: "neutral", intensity: 3, occasions: ["camera", "evening", "date"], tags: ["上扬眼线", "可可豆沙"], hair: "high-pony", colors: ["#5e4846", "#ab7774", "#8e565b"], placements: ["lift", "outerBlend", "softContour"], query: "猫系上扬眼线妆 可可豆沙唇", international: "cat eye winged liner cocoa rose lip tutorial", targets: ["黑棕眼线沿原睫毛根，眼尾形成清楚向上短翼，外眼尾加深，保留原眼裂形状", "中性深棕眉尾清楚，保留原眉峰，不把整条眉改成另一人的形状", "低饱和可可玫瑰腮红沿颧骨斜上过渡，面中保留留白", "可可豆沙半哑光唇，边缘清楚而不丰唇"] }),
  recipe({ id: "fox-eye", name: "棕调利落", english: "SCULPTED BROWN", group: "defined", description: "窄范围棕调外眼尾与焦糖雾面唇，重点是利落边界，不拉伸五官。", palette: "warm", intensity: 3, occasions: ["work", "camera", "evening"], tags: ["棕调外眼尾", "焦糖雾面"], hair: "sleek-side", colors: ["#795346", "#b47f68", "#9a6250"], placements: ["lift", "outerBlend", "softContour"], query: "棕调利落眼妆 焦糖雾面唇", international: "sculpted brown wing eyeshadow caramel matte lips tutorial", targets: ["米棕过渡，深棕集中外眼尾窄三角，棕眼线向斜上收束；不拉长眼睛或移动眼角", "深棕毛流眉，尾部有边界但保留原眉骨", "杏棕腮红贴颧骨外侧，颧骨下缘柔和阴影只用于妆色", "焦糖棕雾面唇，完整着色，避免暖橘透明唇油"] }),
  recipe({ id: "french-berry", name: "法式莓果", english: "FRENCH BERRY", group: "defined", description: "干净睫毛根、毛流眉和莓果红唇，视觉重点从眼妆转到唇妆。", palette: "cool", intensity: 2, occasions: ["date", "work", "evening"], tags: ["莓果红唇", "毛流眉"], hair: "air-bob", colors: ["#8d756f", "#b9818c", "#9e3f61"], placements: ["centerFocus", "innerLight"], query: "法式莓果红唇妆 毛流眉", international: "French berry red lipstick natural brows tutorial", targets: ["灰米眼窝轻过渡，深棕贴根短线，睫毛自然分明，不加入大片烟熏", "眉头竖向毛流，顺原眉弧补空隙，保留毛发感", "冷玫瑰腮红集中颧骨上缘，不加日晒古铜底色", "莓果红缎光唇，清楚的莓红而不是裸粉，沿原唇缘完成"] }),
  recipe({ id: "burgundy-night", name: "酒红晚宴", english: "BURGUNDY NIGHT", group: "defined", description: "酒红棕眼尾、细金光和深莓红唇，晚宴妆有明确深浅层次。", palette: "cool", intensity: 3, occasions: ["camera", "evening"], tags: ["酒红棕", "深莓红唇"], hair: "low-chignon", colors: ["#795260", "#ac7384", "#833c58"], placements: ["lift", "outerBlend", "centerFocus"], query: "酒红晚宴妆 深莓红唇", international: "burgundy evening makeup deep berry lip tutorial", targets: ["灰玫瑰过渡眼窝，酒红棕压外眼尾与睫毛根，中央香槟细光，不能全眼铺单一棕色", "中性深棕毛流眉，原眉峰保留", "低饱和莓玫瑰腮红沿颧骨斜上晕染，色块边界柔化", "深莓红缎光唇，沿原唇缘清晰填色，保持原唇厚"] }),
  recipe({ id: "champagne-party", name: "香槟微闪", english: "CHAMPAGNE LIGHT", group: "creative", description: "香槟金属光集中眼皮中央，搭配玫瑰棕颊唇，不改变背景光线。", palette: "neutral", intensity: 3, occasions: ["camera", "evening"], tags: ["香槟细闪", "玫瑰棕唇"], hair: "half-up", colors: ["#b99c70", "#b77f83", "#a0606b"], placements: ["innerLight", "lift"], query: "香槟微闪眼妆 玫瑰棕唇", international: "champagne shimmer eye makeup rose brown lip tutorial", targets: ["米棕过渡与深棕眼尾，香槟金属细光集中眼球中央，睫毛根留深线；闪光不扩散到背景", "中性棕毛流眉，保持原眉峰与眉间距", "玫瑰棕腮红沿颧骨上缘，局部香槟高光不覆盖整脸", "玫瑰棕缎光唇，颜色可辨认而不过度高亮"] }),
  recipe({ id: "editorial-blue", name: "蓝灰创意", english: "BLUE GRAPHITE", group: "creative", description: "蓝灰眼线和灰蓝眼尾作为色彩重点，脸颊和唇部降低饱和度。", palette: "cool", intensity: 3, occasions: ["camera", "evening"], tags: ["蓝灰眼线", "冷裸玫瑰"], hair: "sleek-side", colors: ["#576579", "#ae8794", "#906879"], placements: ["outerBlend", "centerFocus"], query: "蓝灰眼线 创意眼妆 冷裸唇", international: "blue grey graphic eyeliner cool nude rose lips tutorial", targets: ["灰蓝过渡外眼尾，深蓝灰细眼线紧贴睫毛根并向外短延伸，保持原眼形；不是普通棕眼影", "灰棕毛流眉，眉形保持本人", "低饱和冷粉腮红在颧骨上缘，避免暖橘争夺眼妆重点", "冷裸玫瑰半哑光唇，沿原唇线填色，不能变成暖珊瑚"] }),
];

// New entries are added only with their own project-bound reference portraits.
MAKEUP_STYLES.push(...TREND_RECIPES.map((options) => ({ ...recipe(options), collection: "expanded" as const })));
MAKEUP_STYLES.push(...EXPLORE_RECIPES.map((options) => ({ ...recipe(options), collection: "explore" as const })));
MAKEUP_STYLES.push(...NOON_RECIPES.map((options) => ({ ...recipe(options), collection: "noon" as const })));
MAKEUP_STYLES.push(...NOON_SECOND_RECIPES.map((options) => ({ ...recipe(options), collection: "noon" as const })));
MAKEUP_STYLES.push(...NOON_THIRD_RECIPES.map((options) => ({ ...recipe(options), collection: "noon" as const })));
MAKEUP_STYLES.push(...AFTERNOON_RECIPES.map((options) => ({ ...recipe(options), collection: "afternoon" as const })));
MAKEUP_STYLES.push(...GLOBAL_RECIPES.map((options) => ({ ...recipe(options), collection: "global" as const })));
MAKEUP_STYLES.push(...EVENING_RECIPES.map((options) => ({ ...recipe(options), collection: "evening" as const })));
MAKEUP_STYLES.push(...NIGHT_RECIPES.map((options) => ({ ...recipe(options), collection: "night" as const })));
MAKEUP_STYLES.push(...PRECISION_RECIPES.map((options) => ({ ...recipe(options), collection: "precision" as const })));
MAKEUP_STYLES.push(...TUTORIAL_LOOK_RECIPES.map((options) => ({ ...recipe(options), collection: "tutorial" as const })));
MAKEUP_STYLES.push(...EASTASIA_RECIPES.map((options) => ({ ...recipe(options), collection: "eastasia" as const })));
MAKEUP_STYLES.push(...EASTASIA_EXPANDED_RECIPES.map((options) => ({ ...recipe(options), collection: "eastasia" as const })));
MAKEUP_STYLES.push(...EASTASIA_STUDIO_RECIPES.map((options) => ({ ...recipe(options), collection: "eastasia" as const })));
MAKEUP_STYLES.push(...EASTASIA_DETAIL_RECIPES.map((options) => ({ ...recipe(options), collection: "eastasia" as const })));
MAKEUP_STYLES.push(...EASTASIA_ACCENT_RECIPES.map((options) => ({ ...recipe(options), collection: "eastasia" as const })));
MAKEUP_STYLES.push(...EASTASIA_FINISH_RECIPES.map((options) => ({ ...recipe(options), collection: "eastasia" as const })));
MAKEUP_STYLES.push(...EASTASIA_REFERENCE_VARIANTS.map(variant => {
  const base = MAKEUP_STYLES.find(style => style.id === variant.baseId)!;
  return { ...base, id: variant.id, name: variant.name, image: `/references/${variant.id}.webp`,
    collection: 'eastasia' as const, referenceBaseId: base.id,
    hairPreset: base.hairPreset || STYLE_HAIR_PRESETS[base.id],
    visualTargets: getMakeupVisualTargets(base).map(item => item.target) as [string, string, string, string],
    tags: [...base.tags, '东亚妆发参考'], steps: [...base.steps], advancedSteps: [...base.advancedSteps],
  };
}));

const intensityValue: Record<MakeupIntensity, number> = { light: 1, balanced: 2, bold: 3 };

export function rankMakeupStyles(
  metrics: FaceMetrics,
  preferences: StylePreferences,
  catalog: MakeupStyle[] = MAKEUP_STYLES,
  faceShape?: FaceShapeId | null,
  fullness: FaceFullnessChoice = "unspecified",
  context: MatchContext = {},
): RankedMakeupStyle[] {
  const shape = faceShape ? faceShapeProfile(faceShape) : null;
  const volume = faceFullnessProfile(fullness);
  const useGeometry = context.geometryReliable !== false;
  const useContour = useGeometry && context.contourReliable !== false;
  const eyeDirection = eyeSpacingEvidence(metrics, useGeometry).direction;
  return catalog.map((style) => {
    let score = 0;
    const reasons: string[] = [];
    if (style.occasions.includes(preferences.occasion)) {
      score += 5;
      reasons.push(`与你选择的「${OCCASIONS.find((item) => item.id === preferences.occasion)?.label}」场景相符`);
    }
    const intensityDifference = Math.abs(style.intensity - intensityValue[preferences.intensity]);
    score += 4 - intensityDifference * 3;
    if (intensityDifference === 0) reasons.push("妆感浓淡与你的选择一致");
    if (preferences.palette !== "any" && style.palette === preferences.palette) {
      score += 4;
      reasons.push("色调符合你的手动偏好；网页不从照片猜测真实冷暖底调");
    }
    const preferenceScore = score;
    if (useContour && !shape && metrics.faceRatio < 1.16 && style.placements.includes("lift")) {
      score += 2.5;
      reasons.push(`脸长/宽约 ${metrics.faceRatio.toFixed(2)}，可尝试斜上延伸的妆面重心`);
    } else if (useContour && !shape && metrics.faceRatio > 1.27 && style.placements.includes("horizontal")) {
      score += 2.5;
      reasons.push(`脸长/宽约 ${metrics.faceRatio.toFixed(2)}，可尝试横向展开的腮红`);
    } else if (useContour && !shape && metrics.faceRatio >= 1.16 && metrics.faceRatio <= 1.27) {
      score += 1;
      reasons.push(`脸长/宽约 ${metrics.faceRatio.toFixed(2)}，可以按喜好比较横向与斜上妆面重心`);
    }
    if (eyeDirection === "wide" && style.placements.includes("innerLight")) {
      score += 1.5;
      reasons.push(`${metrics.eyeGapToEyeWidth !== undefined ? eyeSpacingEvidence(metrics).basis + "；" : ""}眼头附近只比较本款已有局部配色，不自动添加白色高光`);
    } else if (eyeDirection === "narrow" && style.placements.includes("outerBlend")) {
      score += 1.5;
      reasons.push(`${metrics.eyeGapToEyeWidth !== undefined ? eyeSpacingEvidence(metrics).basis + "；" : ""}眼尾外侧的柔和过渡可作为尝试方向，不拉长真实眼形`);
    }
    if (useContour && metrics.lowerFace >= 0.4 && style.placements.includes("centerFocus")) { score += 1; reasons.push("下半脸纵向占比可比较面中重心，不靠缩短下巴实现"); }
    if (useContour && !shape && metrics.jawRatio >= 0.79 && style.placements.includes("softContour")) {
      score += 1;
      reasons.push("下颌宽度相对明显，可从轻柔脸周过渡试起");
    }
    const geometryScore = score - preferenceScore;
    if (shape) {
      const sharedPlacements = style.placements.filter((placement) => shape.placements.includes(placement));
      // Normalise by the style's declared placements. A style with four broad
      // tags must not beat a focused two-tag recipe merely by tag count.
      score += 4 * sharedPlacements.length / Math.max(1, style.placements.length);
      const positionReason = sharedPlacements.length ? `${shape.label}布局可试用本款的${sharedPlacements.map((placement) => PLACEMENT_LABELS[placement]).join("、")}；需按本人位置调整，不是照搬模特脸型` : `${shape.label}轮廓可自选本款；颜色保留，腮红与脸周位置按本人调整`;
      reasons.unshift(positionReason);
    }
    const contourScore = score - preferenceScore - geometryScore;
    if (volume) {
      const shared = style.placements.filter((placement) => volume.placements.includes(placement));
      score += 2 * shared.length / Math.max(1, style.placements.length);
      reasons.splice(shape ? 1 : 0, 0, `${volume.label}是你的手动选择；${fullness === "lean" ? "比较面中柔和过渡，不加深面颊凹陷" : fullness === "full" ? "比较受控腮红与柔和边界，不靠改小面颊体积" : "保留自然明暗，仍按轮廓与偏好选择"}，不是体重判断`);
    }
    const evidence = additionalMatchEvidence(style, metrics, context);
    const fullnessScore = score - preferenceScore - geometryScore - contourScore;
    const placementFit = makeupPlacementFit(style, faceShape, fullness);
    const hairFit = personalHairFit(style, faceShape, fullness);
    score += hairFit.ruleBonus;
    if (hairFit.needsAdjustment) evidence.cautions.push(hairFit.reason);
    score += placementFit.ruleBonus;
    if (shape) reasons.unshift(placementFit.reason);
    if (placementFit.status === "reposition") evidence.cautions.unshift(placementFit.reason);
    score += evidence.score;
    reasons.splice(shape ? (volume ? 2 : 1) : 0, 0, ...evidence.reasons);
    if (!style.occasions.includes(preferences.occasion)) evidence.cautions.push(`本款常见场景偏${style.occasions.map(id => OCCASIONS.find(item => item.id === id)?.label || id).join("／")}，与你选择的「${OCCASIONS.find(item => item.id === preferences.occasion)?.label}」不同；可以自选尝试，不把它说成场景完全匹配`);
    if (intensityDifference > 0) evidence.cautions.push(`本款原配方偏${style.intensity === 1 ? "轻透" : style.intensity === 2 ? "适中" : "鲜明"}，与你选择的「${INTENSITIES.find(item => item.id === preferences.intensity)?.label}」有差别；复刻参考与按偏好减淡是两种方案，需在出图工作室确认`);
    if (preferences.palette !== "any" && style.palette !== preferences.palette) evidence.cautions.push(`本款原配色偏${style.palette === "warm" ? "暖" : style.palette === "cool" ? "冷" : "中性"}，与你选择的「${PALETTES.find(item => item.id === preferences.palette)?.label}」不同；保留这款识别配色，或另选符合偏好的款式，不暗中混成另一套妆`);
    const learningPenalty = preferences.level === "starter" && (styleEmphasis(style).precisionEye || /金属/.test(`${style.name} ${style.tags.join(" ")}`)) ? -.6 : 0;
    if (learningPenalty) { score += learningPenalty; evidence.cautions.push("含精细线条、睫毛或特殊质地：入门时先分区练习，不是自动判定你不能使用"); }
    const contributions = [
      { label: "场景、浓淡与色调偏好", value: preferenceScore },
      { label: "本次可测比例", value: geometryScore },
      { label: "已采用的轮廓布局", value: contourScore },
      { label: "手动面颊状态", value: fullnessScore },
      { label: "参考摆放的调整量", value: placementFit.ruleBonus },
      { label: "本款发型重心调整", value: hairFit.ruleBonus },
      { label: "重点、眼皮与局部比例", value: evidence.score },
      { label: "入门精细技法提醒", value: learningPenalty },
    ];
    return { ...style, ruleScore: score, contributions, reasons: reasons.slice(0, 6), cautions: evidence.cautions, placementFit, hairFit };
  }).sort((a, b) => b.ruleScore - a.ruleScore || a.id.localeCompare(b.id));
}

// The existing optional GPT bridge accepts eight candidates per request. Select
// them from the full catalog rather than always truncating to the original eight.
// Missing measurements must not become fabricated neutral-face measurements.
export function gptStyleCandidates(metrics: FaceMetrics | null, preferences: StylePreferences, chosenId?: string | null, faceShape?: FaceShapeId | null, fullness: FaceFullnessChoice = "unspecified", context: MatchContext = {}): MakeupStyle[] {
  const unknown: FaceMetrics = { faceRatio: NaN, lowerFace: NaN, eyeSpacing: NaN, eyeSpan: NaN, noseWidth: NaN, mouthWidth: NaN, lipFullness: NaN, jawRatio: NaN };
  const ranked = rankMakeupStyles(metrics || unknown, preferences, MAKEUP_STYLES, faceShape, fullness, context);
  const chosen = chosenId ? ranked.find((style) => style.id === chosenId) : null;
  return (chosen ? [chosen, ...ranked.filter((style) => style.id !== chosen.id)] : ranked).slice(0, 8);
}
