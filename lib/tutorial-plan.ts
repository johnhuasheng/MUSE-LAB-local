import type { MakeupStyle } from "./makeup-catalog";
import { faceShapeProfile, type FaceShapeId } from "./face-shape-fit.ts";
import { getMakeupVisualTargets } from "./makeup-visual-targets.ts";
import { makeupTutorialTargets } from "./makeup-tutorial-targets.ts";
import { HAIR_PRESETS, STYLE_HAIR_PRESETS, type HairPresetId } from "./look-details.ts";

export type TutorialScope = {
  id: string; label: string; query: string; internationalQuery: string;
  requiredGroups: string[][]; optionalTerms: string[]; excludedTerms: string[];
  faceShape?: FaceShapeId | null;
  fallbackQuery?: string;
  evidenceRegion?: "eyes" | "lips" | "cheeks";
  // Extra per-region title evidence, not a claim that video contents were watched.
  regionChecks?: Array<{ region: "eyes" | "lips"; groups: string[][] }>;
};
export type TutorialSearchPlan = { topicId: "makeup" | "hair" | "contour"; scopes: TutorialScope[] };
type SearchReference = Pick<MakeupStyle, "name" | "searchTerm"> & Partial<Pick<MakeupStyle, "id" | "tags" | "visualTargets" | "internationalQuery" | "palette" | "hairPreset" | "primaryFocus">>;

export const FACE_SEARCH_TERMS: Record<FaceShapeId, string[]> = {
  round: ["圆脸", "圆形脸", "round face"], square: ["方脸", "方形脸", "方圆脸", "square face"],
  oval: ["鹅蛋脸", "椭圆脸", "oval face"], long: ["长脸", "长形脸", "long face", "oblong face"],
  heart: ["心形脸", "心型脸", "倒三角脸", "heart shaped face"], diamond: ["菱形脸", "菱形", "diamond face"],
  pear: ["梨形脸", "正三角脸", "三角形脸", "pear shaped face"],
};
const hues: Array<{ test: RegExp; query: string; terms: string[] }> = [
  { test: /橄榄|卡其/, query: "橄榄 卡其", terms: ["橄榄", "卡其", "olive", "khaki"] },
  { test: /薄荷/, query: "薄荷绿", terms: ["薄荷", "绿", "mint", "green"] },
  { test: /孔雀|蓝绿/, query: "蓝绿", terms: ["孔雀", "蓝绿", "teal", "turquoise"] },
  { test: /蓝|丹宁/, query: "蓝色", terms: ["蓝", "blue", "denim", "cobalt"] },
  { test: /紫|薰衣草/, query: "紫色", terms: ["紫", "薰衣草", "lavender", "lilac", "purple"] },
  { test: /灰|矿石|蘑菇/, query: "灰棕 冷调", terms: ["灰", "冷调", "taupe", "grey", "gray", "cool toned"] },
  { test: /铜|日晒/, query: "铜棕", terms: ["铜", "古铜", "日晒", "bronze", "copper", "terracotta"] },
  { test: /香槟|鎏金|金属/, query: "香槟 金属", terms: ["香槟", "金属", "金", "champagne", "metallic", "gold"] },
  { test: /柠檬|黄色/, query: "黄色", terms: ["黄", "柠檬", "yellow", "lemon"] },
  { test: /桃|杏|珊瑚|橘|姜/, query: "杏桃 珊瑚", terms: ["桃", "杏", "珊瑚", "橘", "peach", "apricot", "coral", "orange"] },
  { test: /粉|玫瑰|莓|荔枝/, query: "玫瑰 粉色", terms: ["粉", "玫瑰", "莓", "rose", "pink", "berry", "mauve"] },
  { test: /棕|拿铁|可可|咖啡|摩卡|肉桂/, query: "棕色", terms: ["棕", "拿铁", "可可", "咖啡", "摩卡", "肉桂", "brown", "latte", "cocoa", "espresso"] },
];
const cleanQuery = (text: string) => text.replace(/教程|进阶|新手/g, "").replace(/\s+/g, " ").trim().slice(0, 72);
const techniqueFor = (text: string) => /烟|smok/i.test(text) ? ["烟熏", "烟熏妆", "smoky", "smokey"] : /折线|几何|负空间/.test(text) ? ["截断", "折线", "几何", "浮空", "graphic", "cut crease"] : /睫|lash/i.test(text) ? ["睫毛", "簇睫", "mascara", "lash"] : /眼线|翼/.test(text) ? ["眼线", "眼尾", "eyeliner", "liner", "wing"] : ["眼影", "眼妆", "eye shadow", "eyeshadow", "eye makeup"];
const positiveTarget = (text: string) => text.split(/不|避免|而非/)[0];
const englishAliases = (terms: string[]) => terms.filter(term => /^[a-z ]+$/i.test(term)).slice(0, 2).join(" ");

export function createTutorialSearchPlans(reference: SearchReference, faceShape?: FaceShapeId | null, fallbackHair = "脸周层次", fullness = "unspecified", level?: "starter" | "advanced"): TutorialSearchPlan[] {
  const signature = `${reference.name} ${(reference.tags || []).join(" ")}`;
  const hue = reference.id === "cool-smoky" ? hues.find((item) => item.query === "灰棕 冷调") : hues.find((item) => item.test.test(signature));
  const lipFocused = reference.primaryFocus ? reference.primaryFocus === "lips" : /红唇|棕唇|牛血|莓果|裸睫/.test(signature) || makeupTutorialTargets(reference.id)?.lipFinishId === "glossyContour";
  const wholeTechnique = techniqueFor(signature);
  const targets = getMakeupVisualTargets(reference);
  const brief = makeupTutorialTargets(reference.id);
  const eyeTargets = positiveTarget(targets[0].target);
  const eyeHue = reference.id === "cool-smoky" ? hue : hues.find((item) => item.test.test(eyeTargets));
  const technique = brief?.eyeTechnique.terms || techniqueFor(eyeTargets);
  const eyeTerms = brief?.eyeColor.terms || eyeHue?.terms || [reference.name];
  const eyeQuery = brief?.eyeColor.query || eyeHue?.query || reference.name;
  const eyeEnglish = brief?.eyeColor.english || englishAliases(eyeTerms);
  const eyeTechniqueQuery = brief?.eyeTechnique.query || technique[0];
  const eyeTechniqueEnglish = brief?.eyeTechnique.english || englishAliases(technique) || "eyeshadow";
  const secondEye = brief?.secondaryEyeColor;
  const fullEyeQuery = [eyeQuery, secondEye?.query].filter(Boolean).join(" ");
  const fullEyeEnglish = [eyeEnglish, secondEye?.english].filter(Boolean).join(" ");
  const extraEyeGroups = secondEye ? [secondEye.terms] : ["lowerMascara", "upperMascara"].includes(brief?.eyeTechniqueId || "") ? [["睫毛膏", "mascara"]] : [];
  const lipTarget = positiveTarget(targets[3].target);
  const lipTerms = brief?.lipColor.terms || (/牛血|朱砂|宝石|正红|复古红|莓红/.test(lipTarget) ? ["红唇", "红色", "莓", "牛血", "red", "berry", "oxblood"] : /棕|咖|肉桂|摩卡|焦糖/.test(lipTarget) ? ["棕", "咖啡", "肉桂", "摩卡", "焦糖", "brown", "cinnamon", "caramel"] : hues.find((item) => item.test.test(lipTarget))?.terms || [reference.name]);
  const lipQuery = brief?.lipColor.query || lipTerms[0];
  const lipEnglish = brief?.lipColor.english || englishAliases(lipTerms);
  const lipFinishQuery = brief?.lipFinish.query || (/哑光|雾/.test(lipTarget) ? "哑光" : /透|冻|润|亮泽/.test(lipTarget) ? "光泽" : "缎光");
  const lipFinishEnglish = brief?.lipFinish.english || (/哑光|雾/.test(lipTarget) ? "matte" : /透|冻|润|亮泽/.test(lipTarget) ? "glossy" : "satin");
  const lipFinishTerms = brief?.lipFinish.terms || [lipFinishQuery, lipFinishEnglish];
  const secondaryLip = brief?.secondaryLipColor;
  const fullLipQuery = [lipQuery, secondaryLip?.query].filter(Boolean).join(" ");
  const fullLipEnglish = [lipEnglish, secondaryLip?.english].filter(Boolean).join(" ");
  const exclusions = reference.palette === "cool" && /灰|蓝|紫/.test(signature) ? ["日晒", "铜金", "古铜", "暖棕烟熏", "golden bronze", "warm bronze"] : [];
  // Own every mutable list. In particular, adding a learning level must NEVER
  // push into reference.tags or shared face/hue tables: repeated renders would
  // otherwise corrupt the recipe, inflate scores, and exceed request limits.
  const scope = (id: string, label: string, query: string, internationalQuery: string, requiredGroups: string[][], optionalTerms: string[] = [], excludedTerms: string[] = [], shape?: FaceShapeId | null): TutorialScope => ({ id, label, query: `${cleanQuery(query)} 教程`, internationalQuery: internationalQuery.replace(/\s+/g, " ").trim().slice(0, 160), requiredGroups: requiredGroups.map(group => [...new Set(group)]), optionalTerms: [...new Set(optionalTerms)], excludedTerms: [...new Set(excludedTerms)], faceShape: shape });
  const styleQuery = cleanQuery(reference.searchTerm);
  const whole = scope("whole", "对应整妆", styleQuery, reference.internationalQuery || `${reference.name} makeup tutorial`,
    // An explicit brief is stronger than a whole-look tag: coloured mascara
    // must not borrow colour from the lip tag or qualify ordinary eye shadow.
    lipFocused ? [lipTerms, lipFinishTerms, ...(secondaryLip ? [secondaryLip.terms] : [])]
      : brief ? [eyeTerms, technique, ...extraEyeGroups] : [hue?.terms || [reference.name, ...(reference.tags || []).slice(0, 2)], /烟/.test(signature) ? wholeTechnique : ["妆", "眼影", "眼线", "makeup", "eyeshadow", "eyeliner"]], reference.tags || [], exclusions);
  whole.requiredGroups.push(["妆容", "全妆", "妆教", "日常妆", "烟熏妆", "妆面", "化妆", "makeup", "routine"]);
  if (brief) whole.evidenceRegion = lipFocused ? "lips" : "eyes";
  if (["grapefruit-fine-spark", "brown-lower-lash-sketch", "pink-inner-corner-veil", "beige-lower-ridge", "soft-brown-open-gradient"].includes(reference.id || "")) {
    whole.regionChecks = [{ region: "lips", groups: [[...lipTerms], [...lipFinishTerms]] }];
    whole.excludedTerms.push("假双眼皮", "画双眼皮", "眼皮贴", "fake crease", "double eyelid tape");
  }
  const dualCheek = reference.id === "peach-rose-dual-blush";
  const underEyeCheek = reference.id === "apricot-under-eye-blush";
  const underEyeGroups = [["杏粉", "桃粉", "peach pink", "apricot pink"], ["眼下腮红", "高颧腮红", "under eye blush", "under-eye blush", "high cheek blush"], ["腮红", "blush"]];
  if (underEyeCheek) {
    whole.requiredGroups = [...underEyeGroups.map(group => [...group]), ["妆容", "全妆", "化妆", "makeup", "routine"]];
    whole.evidenceRegion = "cheeks";
    whole.excludedTerms.push("连鼻日晒", "sunburn blush", "nose bridge blush", "红肿下眼皮");
  }
  const dualCheekGroups = [["杏桃", "杏色", "peach", "apricot"], ["灰玫", "玫瑰", "dusty rose", "rose"], ["双色腮红", "双区腮红", "two zone blush", "two tone blush", "dual blush"]];
  if (dualCheek) {
    whole.requiredGroups = [...dualCheekGroups.map(group => [...group]), [...whole.requiredGroups.at(-1)!]];
    whole.evidenceRegion = "cheeks";
  }
  const plumCheek = reference.id === "muted-plum-cheeks";
  const plumCheekGroups = [["灰梅", "梅紫", "紫灰", "plum", "mauve"], ["腮红", "颊", "blush", "cheek"]];
  if (plumCheek) {
    whole.query = "灰梅紫缎光腮红 中内颧骨 玫棕染唇 妆容 教程";
    whole.internationalQuery = "muted plum mauve blush inner middle cheek full face makeup tutorial";
    whole.requiredGroups = [...plumCheekGroups.map(group => [...group]), ["妆容", "全妆", "化妆", "makeup", "routine"]];
    whole.evidenceRegion = "cheeks";
  }
  const eyes = scope("eyes", "眼妆关键技法", `${fullEyeQuery} ${eyeTechniqueQuery} 画法`, `${fullEyeEnglish} ${eyeTechniqueEnglish} tutorial`, [eyeTerms, technique, ["眼", "睫毛", "eye", "lash", "liner", "mascara", "crease", "inner corner"], ...extraEyeGroups], [], exclusions);
  // Exact directional/texture recipes cannot be filled by same-colour but
  // different-footprint tutorials. Practice examples live in a separate list.
  const regionalExclusions: Record<string, string[]> = {
    "grapefruit-fine-spark": ["满眼金属", "大亮片", "chunky glitter", "full metallic", "white inner corner"],
    "brown-lower-lash-sketch": ["下睫毛膏", "lower lash mascara", "lower mascara", "waterline", "满下烟熏", "full smoky"],
    "pink-inner-corner-veil": ["白色内角提亮", "white inner corner highlight", "silver inner corner", "waterline", "full pink smoky"],
    "taupe-lower-triangle": ["上眼皮外V", "upper outer v", "full smoky", "满下烟熏", "waterline", "白色卧蚕"],
    "tea-puppy-wing": ["上扬猫眼", "平直眼线", "cat eye", "cat-eye", "horizontal eyeliner", "straight horizontal", "upturned eyeliner", "waterline"],
    "taupe-horizontal-wing": ["上扬猫眼", "下垂眼线", "cat eye", "cat-eye", "puppy eyeliner", "downturned eyeliner", "upturned eyeliner"],
    "peach-underlash-satin": ["下睫毛膏", "lower lash mascara", "lower mascara", "满眼烟熏", "full smoky", "waterline"],
    "ivory-inner-arc": ["黏膜", "泪阜", "白色水线", "waterline", "inner corner highlight", "pearl highlight", "珠光眼头"],
  };
  if (reference.id && regionalExclusions[reference.id]) for (const item of [whole, eyes]) item.excludedTerms.push(...regionalExclusions[reference.id]);
  const lips = scope("lips", "对应唇色与质地", `${fullLipQuery} ${lipFinishQuery} 唇妆`, `${fullLipEnglish} ${lipFinishEnglish} lip application tutorial`, [lipTerms, ["唇", "口红", "lip"], lipFinishTerms, ...(secondaryLip ? [secondaryLip.terms] : [])]);
  if (brief?.lipFinishId === "lowerCenterGloss") {
    const upperMatte = ["上唇柔哑", "上唇哑光", "上唇雾面", "matte upper lip", "upper lip matte"];
    lips.requiredGroups.push([...upperMatte]);
    whole.requiredGroups.splice(whole.requiredGroups.length - 1, 0, [...upperMatte]);
    for (const item of [whole, lips]) item.excludedTerms.push("满唇漆光", "白线唇", "full lacquer lip", "white lip stripe");
  }
  if (brief?.lipFinishId === "outerDarkOmbre") {
    // Five independent checks: outer pigment, inner pigment, direction,
    // satin finish and regional/whole scope. Naming "reverse" is not proof.
    lips.requiredGroups.push(["缎光", "缎面", "satin"]);
    whole.requiredGroups.splice(whole.requiredGroups.length - 1, 0, ["缎光", "缎面", "satin"]);
    const opposite = ["深唇心浅外缘", "内深外浅", "dark center light outer", "dark inner light outer", "dark inside light outside"];
    for (const item of [whole, lips]) item.excludedTerms.push(...opposite);
  }
  const shapeTerms = faceShape ? FACE_SEARCH_TERMS[faceShape] : null;
  const shapeQuery = shapeTerms?.[0] || "自然脸周";
  const fullnessTerm = fullness === "full" ? "饱满面颊" : fullness === "lean" ? "清瘦面颊" : "";
  const fullnessEnglish = fullness === "full" ? "full cheeks" : fullness === "lean" ? "lean cheeks" : "";
  const hairTechnique = faceShape === "long" ? "侧分 耳侧蓬松" : faceShape === "round" || faceShape === "pear" ? "脸周层次 发根蓬松" : faceShape === "square" ? "下颌层次 柔卷" : "脸周层次 自然分缝";
  const hairEnglish = faceShape === "long" ? "side part ear level side volume" : faceShape === "round" || faceShape === "pear" ? "face framing layers root volume" : faceShape === "square" ? "jaw framing layers soft waves" : "face framing layers natural parting";
  const hairGroups = [["层次", "分缝", "侧分", "脸周", "蓬松", "卷发", "发根", "face framing", "layers", "volume", "parting"], ["发", "分缝", "侧分", "hair", "hairstyle", "face framing"]];
  const hair = [scope("shape-hair", faceShape ? "对应轮廓的发型" : "发型结构", `${shapeQuery} ${hairTechnique} 发型`, `${faceShape ? `${faceShapeProfile(faceShape).english.toLowerCase()} face ` : ""}${hairEnglish} hairstyle tutorial`, shapeTerms ? [shapeTerms, ...hairGroups] : hairGroups, ["教程", "打理"], [], faceShape)];
  hair.push(scope("hair-technique", "局部打理技法（非脸型匹配）", `${hairTechnique} 打理`, `${hairEnglish} styling tutorial`, [...hairGroups, ["打理", "造型", "吹", "卷发棒", "夹板", "styling", "how to style", "blow", "curling"]], ["打理", "造型", "吹发", "教程"]));
  // Keep shape-specific structure separate; actual styling must correspond to
  // the selected portrait, rather than searching generic long layers for a bun.
  const preset = (reference.hairPreset || STYLE_HAIR_PRESETS[reference.id || ""]) as HairPresetId;
  if (preset && HAIR_PRESETS[preset]) {
    const hairBriefs: Record<HairPresetId, [string, string, string[]]> = {
      "defined-coils": ["自然紧卷 手指卷 分区定型", "natural coily hair finger coils definition", ["紧卷", "手指卷", "卷束", "finger coils", "coily", "coil definition"]],
      "crown-layers": ["颅顶发根蓬松 长层次", "root volume long layers", ["发根", "颅顶", "蓬松", "root volume", "layers"]],
      "side-volume": ["侧分 蓬松波浪", "side part voluminous waves", ["侧分", "波浪", "side part", "waves"]],
      "jaw-layers": ["下颌脸周层次", "jaw length face framing layers", ["下颌", "脸周", "jaw", "face framing"]],
      "natural-layers": ["自然分缝 轻层次", "natural parting light layers", ["分缝", "层次", "parting", "layers"]],
      "textured-bun": ["蓬松盘发 脸周卷碎发", "textured messy bun face framing tendrils", ["盘发", "丸子", "bun", "updo"]],
      "soft-waves": ["中分 柔软大波浪", "middle part soft waves", ["波浪", "卷发", "soft waves", "wavy"]],
      "curtain-layers": ["八字脸周层次", "curtain face framing layers", ["八字", "脸周", "curtain", "face framing"]],
      "air-bob": ["下颌短发 空气感内弯", "chin length airy bob bend", ["短发", "波波", "bob", "chin length"]],
      "low-pony": ["松弛低马尾", "relaxed low ponytail", ["低马尾", "low ponytail"]],
      "low-chignon": ["侧分低盘发", "side part low chignon bun", ["低盘发", "低发髻", "low bun", "chignon"]],
      "high-pony": ["高马尾 发根支撑", "high ponytail root volume", ["高马尾", "high ponytail"]],
      "half-up": ["半扎半披发 柔卷", "half up half down soft curls", ["半扎", "半束", "half up", "half-up"]],
      "sleek-side": ["利落侧分 别耳", "sleek side part tucked hair", ["侧分", "别耳", "sleek", "side part"]],
    };
    const [query, english, terms] = hairBriefs[preset];
    // Require both independent structural cues where one broad word would
    // retrieve the wrong hairstyle (e.g. short side-part != long tucked hair).
    const structuralGroups: Partial<Record<HairPresetId, string[][]>> = {
      "curtain-layers": [["帘式刘海", "八字刘海", "curtain bang", "curtain fringe"], ["层次", "分层", "layers", "layered"]],
      "soft-waves": [["中分", "中心分缝", "middle part", "center part"], ["大波浪", "宽s", "柔软波浪", "soft waves", "loose waves", "wide s waves"]],
      "crown-layers": [["发根", "颅顶", "root volume", "root lift"], ["长发", "长层次", "长发层次", "long hair", "long layers", "long layered"]],
      "air-bob": [["短发", "波波", "bob", "chin length"], ["内弯", "内扣", "空气感", "airy", "inward", "ends under"]],
      "half-up": [["半扎", "半束", "half up"], ["半披", "披发", "下半披", "half down"]],
      "sleek-side": [["侧分", "side part"], ["别耳", "露耳", "耳后", "tuck", "behind the ear", "ear tuck"]],
    };
    const hairExclusions = preset === "sleek-side" ? ["短发", "短侧分", "short hair", "short side part"]
      : preset === "low-pony" ? ["高马尾", "high ponytail", "低盘发", "low bun", "chignon"]
        : preset === "soft-waves" ? ["扎发", "马尾", "盘发", "紧小卷", "ponytail", "bun", "tight coils"] : [];
    hair[1] = scope("hair-technique", `本款打理（非脸型匹配） · ${HAIR_PRESETS[preset].label}`, `${query} 打理`, `${english} styling tutorial`, [...(structuralGroups[preset] || [terms]), ["发", "头发", "hair", "hairstyle", "pony", "bun", "bob", "coils"], ["打理", "造型", "吹", "分区", "styling", "tutorial", "how to", "definition"]], [], hairExclusions);
    hair[1].fallbackQuery = `${query} 打理`;
    if (reference.id === "grapefruit-fine-spark" && preset === "natural-layers") {
      hair[1].label = "本款肩长细束刘海与内弯打理（非脸型匹配）";
      hair[1].query = "肩长 轻薄分离细束刘海 发尾内弯 打理";
      hair[1].internationalQuery = "shoulder length airy separated fringe inward ends styling tutorial";
      hair[1].requiredGroups = [["肩长", "齐肩", "shoulder length", "shoulder-length"], ["细束刘海", "轻薄分离刘海", "airy separated fringe", "wispy separated bangs"], ["内弯", "内扣", "inward ends", "ends under", "curl under"], ["打理", "造型", "styling", "tutorial", "how to"]];
      hair[1].excludedTerms = ["厚齐刘海", "长卷发", "blunt thick bangs", "long waves", "bun", "ponytail"];
      hair[1].fallbackQuery = hair[1].query;
    }
    if (reference.id === "brown-lower-lash-sketch") {
      hair[1].label = "本款短发半扎与内弯打理（非脸型匹配）";
      hair[1].query = "波波短发 半扎半披 发尾内弯 打理";
      hair[1].internationalQuery = "short bob half up half down inward ends styling tutorial";
      // "short bob" already supplies hair evidence. Replace the broad hair
      // group rather than exceeding the bounded five-group request contract.
      hair[1].requiredGroups = [
        ...hair[1].requiredGroups.slice(0, 2),
        ["短发", "波波", "short hair", "short bob", "bob"],
        ["内弯", "内扣", "inward ends", "ends under", "curl under"],
        hair[1].requiredGroups[3],
      ];
      hair[1].excludedTerms.push("长卷发", "long curls", "long waves");
      hair[1].fallbackQuery = hair[1].query;
    }
    if (reference.id === "soft-brown-open-gradient") {
      hair[1].label = "本款肩长帘式层次与内弯打理（非脸型匹配）";
      hair[1].query = "帘式八字刘海 肩长层次 发尾内弯 打理";
      hair[1].internationalQuery = "curtain bangs shoulder length layers inward ends styling tutorial";
      hair[1].requiredGroups.push(["发尾内弯", "内弯", "内扣", "inward ends", "ends under", "curl under"]);
      hair[1].fallbackQuery = "八字刘海 层次 内弯 打理";
    }
  }
  const layout = scope("layout", faceShape ? "对应轮廓的腮红修饰" : "腮红与柔和修饰", `${shapeQuery} ${fullnessTerm} 腮红位置 柔和修容`, `${faceShape ? `${faceShapeProfile(faceShape).english.toLowerCase()} face ` : ""}${fullnessEnglish} blush placement soft contour tutorial`, shapeTerms ? [shapeTerms, ["腮红", "修容", "blush", "contour"]] : [["腮红", "修容", "blush", "contour"]], [fullnessTerm, fullnessEnglish, "位置", "教程"].filter(Boolean), [], faceShape);
  const contourEnglish = faceShape === "long" ? "horizontal blush placement" : faceShape === "round" ? "diagonal lifted blush placement" : "soft blush edge blending";
  const contourTechnique = scope("contour-technique", "位置与晕染技法（非脸型匹配）", `${fullnessTerm} ${faceShape === "long" ? "横向腮红" : faceShape === "round" ? "斜上腮红" : "腮红边界晕染"} 柔和修容`, `${fullnessEnglish} ${contourEnglish} soft contour tutorial`.trim(), [["腮红", "修容", "blush", "contour"], ["位置", "晕染", "柔和", "横向", "斜上", "placement", "blend", "soft"]]);
  if (underEyeCheek) {
    contourTechnique.label = "本款眼下高颧腮红（非脸型匹配）";
    contourTechnique.query = "杏粉 眼下高颧腮红 皮肤留白 晕染 教程";
    contourTechnique.internationalQuery = "apricot pink under eye high cheek blush placement blending tutorial";
    contourTechnique.requiredGroups = [...underEyeGroups.map(group => [...group]), ["晕染", "位置", "blend", "placement", "tutorial"]];
    contourTechnique.excludedTerms = ["连鼻日晒", "sunburn blush", "nose bridge blush"];
  }
  if (dualCheek) {
    contourTechnique.label = "本款双色腮红接边（非脸型匹配）";
    contourTechnique.query = "杏桃内段 灰玫外段 双区腮红 晕染 教程";
    contourTechnique.internationalQuery = "peach inner dusty rose outer two zone blush blending tutorial";
    contourTechnique.requiredGroups = dualCheekGroups.map(group => [...group]);
  }
  if (plumCheek) {
    contourTechnique.label = "本款梅紫腮红晕染（非脸型匹配）";
    contourTechnique.query = "灰梅紫 缎光腮红 中内颧骨 晕染 教程";
    contourTechnique.internationalQuery = "muted plum mauve blush inner middle cheek blending tutorial";
    contourTechnique.requiredGroups = [...plumCheekGroups.map(group => [...group]), ["晕染", "缎光", "位置", "blend", "satin", "placement", "inner cheek", "middle cheek"]];
  }
  // Broader retrieval is still on-topic; the SAME necessary checks are applied
  // afterwards. Never relax the checks merely to fill an empty result list.
  whole.fallbackQuery = reference.id === "cool-smoky" ? "冷调烟熏妆" : brief ? `${lipFocused ? `${fullLipQuery} ${lipFinishQuery}` : `${fullEyeQuery} ${eyeTechniqueQuery}`} 妆容` : `${reference.name} 妆容`;
  if (dualCheek) whole.fallbackQuery = "杏桃 灰玫 双色腮红 妆容";
  if (plumCheek) whole.fallbackQuery = "梅紫灰玫 腮红 妆容";
  if (underEyeCheek) whole.fallbackQuery = "杏粉 眼下腮红 妆容";
  eyes.fallbackQuery = `${fullEyeQuery} ${eyeTechniqueQuery}`;
  lips.fallbackQuery = `${fullLipQuery} ${lipFinishQuery} 唇妆`;
  hair[0].fallbackQuery = faceShape ? `${shapeTerms![0]} 发型` : "脸周层次 打理";
  hair[1].fallbackQuery ||= `${hairTechnique} 打理`;
  layout.fallbackQuery = `${shapeQuery} 腮红`;
  contourTechnique.fallbackQuery = `${faceShape === "long" ? "横向腮红" : faceShape === "round" ? "斜上腮红" : "腮红"} 位置 晕染`;
  if (dualCheek) contourTechnique.fallbackQuery = "杏桃 灰玫 双色腮红 晕染";
  if (plumCheek) contourTechnique.fallbackQuery = "梅紫灰玫 腮红 晕染";
  if (underEyeCheek) contourTechnique.fallbackQuery = "杏粉 眼下腮红 晕染";
  // A bounded high-cheek recipe must not default to an unrelated face-shape
  // blush layout (for example diagonal round-face contour). Keep its actual
  // technique as the only cheek-search scope; personal bounds stay in the steps.
  const finishCheek = ["grapefruit-fine-spark", "rose-lower-lip-glow"].includes(reference.id || "");
  if (finishCheek) {
    const peach = reference.id === "grapefruit-fine-spark";
    contourTechnique.label = "本款高颧小区接边（非脸型匹配）";
    contourTechnique.query = `${peach ? "蜜桃柔缎" : "玫米柔哑"} 高颧小区腮红 留白 晕染 教程`;
    contourTechnique.internationalQuery = `${peach ? "peach satin" : "rose beige matte"} high cheek small area blush blending tutorial`;
    contourTechnique.requiredGroups = [peach ? ["蜜桃", "peach"] : ["玫米", "玫瑰米", "rose beige"], peach ? ["柔缎", "缎光", "satin"] : ["柔哑", "哑光", "matte"], ["腮红", "blush"], ["晕染", "位置", "blend", "placement"]];
    contourTechnique.excludedTerms = ["连鼻日晒", "nose bridge blush", "sunburn blush"];
    contourTechnique.fallbackQuery = contourTechnique.query;
  }
  const plans: TutorialSearchPlan[] = [{ topicId: "makeup", scopes: [whole, eyes, lips] }, { topicId: "hair", scopes: hair }, { topicId: "contour", scopes: underEyeCheek || finishCheek ? [contourTechnique] : [layout, contourTechnique] }];
  if (level) for (const item of plans.flatMap((plan) => plan.scopes)) {
    item.query = item.query.replace(/教程$/, `${level === "advanced" ? "进阶" : "新手"} 教程`);
    item.internationalQuery = `${item.internationalQuery} ${level === "advanced" ? "advanced" : "beginner"}`.slice(0, 160);
    item.optionalTerms = [...new Set([...item.optionalTerms, ...(level === "advanced" ? ["进阶", "分区", "叠色", "advanced"] : ["新手", "入门", "基础", "手把手", "beginner"])])];
  }
  // Never use the long explanatory hair paragraph as the platform search text.
  void fallbackHair;
  return plans;
}

export function validTutorialPlan(value: unknown): value is TutorialSearchPlan {
  if (!value || typeof value !== "object") return false;
  const plan = value as TutorialSearchPlan;
  return ["makeup", "hair", "contour"].includes(plan.topicId) && Array.isArray(plan.scopes) && plan.scopes.length > 0 && plan.scopes.length <= 3 && plan.scopes.every((item) =>
    item && typeof item.id === "string" && item.id.length <= 40 && typeof item.label === "string" && item.label.length <= 60 && typeof item.query === "string" && item.query.length > 0 && item.query.length <= 90 && typeof item.internationalQuery === "string" && item.internationalQuery.length <= 160 &&
    Array.isArray(item.requiredGroups) && item.requiredGroups.length > 0 && item.requiredGroups.length <= 5 && item.requiredGroups.every((group) => Array.isArray(group) && group.length > 0 && group.length <= 16 && group.every((term) => typeof term === "string" && term.length > 0 && term.length <= 60)) &&
    [item.optionalTerms, item.excludedTerms].every((terms) => Array.isArray(terms) && terms.length <= 30 && terms.every((term) => typeof term === "string" && term.length <= 80)) && (!item.faceShape || Object.hasOwn(FACE_SEARCH_TERMS, item.faceShape)) && (item.fallbackQuery === undefined || typeof item.fallbackQuery === "string" && item.fallbackQuery.length > 0 && item.fallbackQuery.length <= 90) && (item.evidenceRegion === undefined || item.id === "whole" && ["eyes", "lips", "cheeks"].includes(item.evidenceRegion)) &&
    (item.regionChecks === undefined || item.id === "whole" && Array.isArray(item.regionChecks) && item.regionChecks.length > 0 && item.regionChecks.length <= 2 && item.regionChecks.every(check => check && ["eyes", "lips"].includes(check.region) && Array.isArray(check.groups) && check.groups.length > 0 && check.groups.length <= 3 && check.groups.every(group => Array.isArray(group) && group.length > 0 && group.length <= 16 && group.every(term => typeof term === "string" && term.length > 0 && term.length <= 60)))));
}
