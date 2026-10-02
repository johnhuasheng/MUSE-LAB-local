import type { MakeupStyle } from "./makeup-catalog";

// A source supports an aesthetic direction, not a popularity rank or photo licence.
export const TREND_SOURCES = [
  { id: "cloud", title: "Vogue · 柔焦底妆", published: "2026-05-20", url: "https://www.vogue.com/article/blurred-skin-how-to", note: "柔焦、介于哑光与水光之间的底妆质地。" },
  { id: "summer", title: "Allure · 夏季妆效", published: "2026-05-20", url: "https://www.allure.com/story/summer-makeup-trends-2026", note: "反光眼皮、晕染眼线与亮泽唇的妆效方向。" },
  { id: "frost", title: "ELLE · 霜感妆", published: "2026-09-25", url: "https://www.elle.com/beauty/a73795547/frosty-makeup-trend-2026/", note: "珍珠、银白与偏光的局部反射，不改变整脸肤色。" },
  { id: "pinterest", title: "Pinterest · 2026 趋势预测", published: "2025-12-10", url: "https://business.pinterest.com/en-au/blog/pinterest-predicts-2026-turn-trends-into-unlimited-possibilities/", note: "Cool Blue、Vamp Romantic 等预测；不是此刻全平台热度榜。" },
  { id: "cn", title: "千瓜 · 小红书趋势报告", published: "2026 上半年", url: "https://www.qian-gua.com/Home/ArticleDetail?id=3346", note: "千金、洛可可、花神等叙事方向；本站配方为原创设计。" },
  { id: "fall-allure", title: "Allure · 2026 秋季妆效", published: "2026-09-03", url: "https://www.allure.com/story/fall-makeup-trends-2026", note: "矿物单色眼、柔烟熏、浆果染唇、局部膏感光等方向；非热度排名。" },
  { id: "fall-cosmo", title: "Cosmopolitan · 秋季妆效", published: "2026-09-18", url: "https://www.cosmopolitan.com/style-beauty/beauty/a73774176/fall-makeup-trends-2026/", note: "裸睫、丹宁蓝、克制腮红与半透彩玻唇；不使用报道人物照片。" },
  { id: "fall-www", title: "Who What Wear · 秋季趋势", published: "核对于 2026-09-30", url: "https://www.whowhatwear.com/beauty/makeup/fall-makeup-trends-2026", note: "90年代棕唇、蓝色眼线与睫毛等方向；原创延展不是全平台榜单。" },
] as const;
export type TrendSourceId = typeof TREND_SOURCES[number]["id"];
export type MakeupDetail = { base: string; linerLash: string; highlight: string; finish: string; avoid: string[] };
export type TrendRecipe = {
  id: string; name: string; english: string; group: NonNullable<MakeupStyle["group"]>;
  description: string; palette: MakeupStyle["palette"]; intensity: 1 | 2 | 3;
  occasions: MakeupStyle["occasions"]; tags: string[]; targets: [string, string, string, string];
  hair: string; colors: [string, string, string]; placements: MakeupStyle["placements"];
  query: string; international: string; detail: MakeupDetail; sources: TrendSourceId[];
  primaryFocus?: MakeupStyle["primaryFocus"];
  // Fictional portrait diversity only. Never copied into user-photo edit prompts.
  subject: string;
};

export const TREND_RECIPES: TrendRecipe[] = [
  {
    id: "cloud-blur", name: "云雾柔焦", english: "CLOUD BLUR", group: "natural", palette: "neutral", intensity: 1,
    description: "柔缎底妆、灰米眼窝和雾边玫瑰唇，柔焦但仍保留毛孔。", occasions: ["daily", "work", "date"], tags: ["云雾底妆", "雾边玫瑰唇", "柔焦"],
    targets: ["灰米哑光铺眼窝，灰棕在外侧三分之一柔化，活动眼皮不加大亮片", "灰棕轻毛流，眉头透明、眉尾可辨，不画实心粗眉", "粉灰玫瑰在颧骨中段横向柔雾过渡，融肤但不消失", "干枯玫瑰半哑光唇，唇心完整着色、原唇缘轻柔化，不用透明裸唇替代"],
    hair: "natural-layers", colors: ["#9b8981", "#b88791", "#a36373"], placements: ["horizontal", "innerLight", "softContour"], query: "云雾柔焦妆 cloud skin 雾边玫瑰唇", international: "cloud skin blurred rose lip makeup tutorial",
    detail: { base: "薄层柔缎底妆，T区克制光泽，面颊留微光与毛孔，不做磨皮", linerLash: "灰棕压上睫毛根，眼尾柔散结束；睫毛自然扇开，不贴厚簇", highlight: "颧骨上缘窄范围乳霜微光，鼻梁不过度拉亮", finish: "面颊柔缎、眼窝哑光、唇缘柔雾，三种质地可区分", avoid: ["全脸油亮", "整脸粉白", "硬边深烟熏"] }, sources: ["cloud"], subject: "fictional adult woman, rounded face, full natural cheeks, medium-light neutral skin"
  },
  {
    id: "butter-glow", name: "奶油润光", english: "BUTTER GLOW", group: "natural", palette: "warm", intensity: 1,
    description: "乳霜润光、浅金杏眼皮与蜜杏亮泽唇，光泽局部而非全图发黄。", occasions: ["daily", "date", "camera"], tags: ["奶油肌", "蜜杏唇", "乳霜光"],
    targets: ["浅金杏缎光覆盖活动眼皮，浅暖棕眼窝衔接，眼尾短棕贴根线", "浅中性棕毛流眉，不改变原眉峰", "蜜杏乳霜腮红在苹果肌上缘向外晕开，边界融肤润感", "蜜桃杏裸色亮泽唇，底色明确且小范围反光，不把全唇漂白"],
    hair: "soft-waves", colors: ["#c1a376", "#dca085", "#c98672"], placements: ["horizontal", "innerLight"], query: "奶油肌妆 奶油润光 蜜杏唇", international: "butter skin apricot glossy makeup tutorial",
    detail: { base: "薄层乳霜缎光，肤色不改，润光只留面颊高点，鼻翼额头不过油", linerLash: "浅棕短根线，棕黑睫毛自然弯翘，不改变眼形", highlight: "香槟乳霜光只在颧骨和唇峰小点", finish: "乳霜颊与果润唇可见，不靠全图暖滤镜", avoid: ["油光铺满全脸", "晒黑身体", "冷紫眼窝"] }, sources: [], subject: "fictional adult woman, oval face, balanced cheeks, medium warm skin"
  },
  {
    id: "toasty-ochre", name: "烤杏暖棕", english: "TOASTY OCHRE", group: "natural", palette: "warm", intensity: 2,
    description: "焦杏哑光眼窝、姜杏腮红与烤橘棕唇，区别于铜金日晒妆。", occasions: ["daily", "work", "date"], tags: ["姜杏腮红", "烤橘棕", "全哑光"],
    targets: ["焦杏哑光铺眼窝与活动眼皮，深栗棕压外眼尾，下眼睑外段呼应，不加铜金珠光", "暖棕毛流眉，尾部清楚而不加粗", "姜杏哑光腮红沿颧骨外段向耳前柔化，不连鼻梁", "烤橘棕半哑光唇完整填色，原唇峰保留，与粉豆沙唇区分"],
    hair: "curtain-layers", colors: ["#b47a47", "#c48559", "#ab6348"], placements: ["lift", "outerBlend", "softContour"], query: "烤杏妆 暖棕眼影 姜杏腮红 烤橘棕口红", international: "toasty ochre matte makeup burnt orange lips tutorial",
    detail: { base: "半哑光中等遮盖薄底妆，不涂古铜全脸底色", linerLash: "栗棕上根短眼线，细密不厚重的上卷睫毛", highlight: "米杏缎光小面积在颧骨内侧，无金属亮片", finish: "眼颊唇烤杏哑光统一，皮肤纹理仍在", avoid: ["铜金金属整眼", "陶土跨鼻腮红", "裸粉唇油"] }, sources: [], subject: "fictional adult woman, square face, medium fullness, warm medium complexion"
  },
  {
    id: "rosy-lip-blur", name: "雾边红茶", english: "BLURRED TEA RED", group: "natural", palette: "neutral", intensity: 2,
    description: "眼部留白，红茶唇心向边缘渐淡，主角是有颜色的雾边唇。", occasions: ["work", "daily", "date"], tags: ["红茶唇", "雾边渐层", "眼部留白"],
    targets: ["米灰眼窝过渡，深棕仅在睫毛根窄范围，活动眼皮干净留白", "中性棕毛流，保留原眉弧，眉头不画方块", "粉茶棕腮红在颧骨内侧横向淡晕，不画古铜深影", "红茶砖红唇心浓、唇边柔雾渐淡，轮廓在原唇缘内，不扩大唇体积"],
    hair: "air-bob", colors: ["#968179", "#b5857e", "#9f514d"], placements: ["centerFocus", "horizontal", "innerLight"], query: "雾边红茶妆 渐层红茶唇 柔焦", international: "blurred tea red lip minimal eye makeup tutorial",
    detail: { base: "柔缎薄底妆，局部遮瑕而非平滑全脸", linerLash: "棕短根线与轻量自然睫毛，不加长上扬翼", highlight: "颧骨自然缎光，不额外金属高光", finish: "唇心明确红茶色、边缘柔雾，不是无色嘴唇", avoid: ["硬边正红唇", "整眼烟熏", "模糊五官"] }, sources: ["cloud"], subject: "fictional adult woman, long face, softly lean cheeks, light-medium neutral complexion"
  },
  {
    id: "jelly-pink", name: "水母果冻", english: "JELLY PINK", group: "soft", palette: "cool", intensity: 2,
    description: "冰粉透亮眼皮、柔粉乳霜颊与果冻粉唇，不改变眼睛比例。", occasions: ["date", "camera"], tags: ["冰粉", "果冻唇", "透亮颊"],
    targets: ["冰粉缎光铺活动眼皮，珍珠细光在中央，灰粉外段柔化，不用紫色烟熏", "灰棕轻毛流眉，眉位与眉峰保留", "冷粉乳霜腮红在苹果肌上缘横向透亮晕开，不涂粉整脸", "草莓牛奶粉果冻唇，明确粉底色与透明亮泽并存，原唇线不扩大"],
    hair: "half-up", colors: ["#cfafc2", "#d393ab", "#c86893"], placements: ["horizontal", "innerLight", "centerFocus"], query: "水母妆 果冻粉唇 冰粉眼妆", international: "jelly pink dewy makeup pearly eyes glossy lips tutorial",
    detail: { base: "薄层透亮底妆，不刷白肤色，T区克制缎光", linerLash: "灰棕细短线、轻簇上卷，下睫毛分明，不造假下眼袋", highlight: "粉珍珠细光在眼内侧和颧骨，不做汗水反光", finish: "眼皮细光、乳霜颊、亮唇，各区光泽受控", avoid: ["放大眼球", "厚睫毛遮眼", "白色假面"] }, sources: [], subject: "fictional adult woman, round face, full natural cheeks, medium neutral skin"
  },
  {
    id: "strawberry-freckle", name: "草莓雀斑", english: "STRAWBERRY FRECKLE", group: "soft", palette: "warm", intensity: 2,
    description: "草莓红气色与少量彩妆雀斑，保留本人原有皮肤标记。", occasions: ["daily", "date", "camera"], tags: ["草莓红颊", "彩妆雀斑", "红果唇"],
    targets: ["浅桃粉哑光眼皮，红棕外段收束，中央少量细杏光", "中性棕疏松毛流，不加实心硬眉", "草莓红乳霜颊横向跨颧骨，鼻梁轻呼应；鼻梁和颊上缘加稀疏不规则浅棕彩妆雀斑，不删除原痣", "草莓红透亮唇，唇心略浓、边缘自然，不能改暖裸棕"],
    hair: "low-pony", colors: ["#bd8e81", "#d56571", "#b94d61"], placements: ["horizontal", "centerFocus"], query: "草莓雀斑妆 草莓腮红 彩妆雀斑", international: "strawberry blush faux freckles makeup tutorial",
    detail: { base: "轻薄半透底妆，原雀斑与痣不抹掉，新增点仅是可卸彩妆", linerLash: "红棕短贴根线与自然上卷睫毛，眼部留白", highlight: "颧骨内侧乳霜微光，不加鼻尖强光", finish: "红果气色与稀疏雀斑均可见，不做全脸斑点滤镜", avoid: ["删除原标记", "晒黑全脸", "全脸密集雀斑"] }, sources: [], subject: "fictional adult woman, heart face, balanced cheeks, warm tan skin"
  },
  {
    id: "peach-blossom", name: "桃花春色", english: "PEACH BLOSSOM", group: "soft", palette: "warm", intensity: 2,
    description: "粉桃眼皮、桃红外颊与桃红缎唇，以花色做妆面而非贴花装饰。", occasions: ["date", "camera"], tags: ["桃粉眼影", "桃红颊", "花色妆"],
    targets: ["桃粉哑光眼皮、玫桃外眼尾、中央细粉金缎光，下眼睑外侧呼应桃粉", "浅中性棕柔毛流，原眉峰保留", "桃红腮红在颧骨中外段斜上柔化，不用橘棕代替", "桃红缎光唇完整着色，唇心略深，非珊瑚橘唇"],
    hair: "soft-waves", colors: ["#c18494", "#d4828a", "#c56b80"], placements: ["lift", "outerBlend", "innerLight"], query: "桃花妆 花神妆 桃粉眼影 桃红腮红", international: "peach blossom pink makeup tutorial",
    detail: { base: "柔光薄底妆，不把肤色改为瓷白", linerLash: "玫棕根线短上尾，细簇睫毛分层不遮眼皮", highlight: "粉金细光局限眼中央与颧骨，不加花头饰", finish: "桃粉到桃红的眼颊唇层次可见，不退回暖橘妆", avoid: ["自动贴花贴钻", "通用暖橘", "全图粉滤镜"] }, sources: ["cn"], subject: "fictional adult woman, oval face, balanced cheeks, medium-light warm skin"
  },
  {
    id: "rococo-rose", name: "洛可可粉瓷", english: "ROCOCO ROSE", group: "soft", palette: "cool", intensity: 3,
    description: "珍珠粉眼皮、玫瑰圆弧颊与柔缎粉红唇，复古精致但不改肤色。", occasions: ["camera", "date", "evening"], tags: ["珍珠粉", "玫瑰圆弧颊", "洛可可"],
    targets: ["粉珍珠活动眼皮，玫紫灰压外眼尾，内角细珍珠光，眼睛原形保留", "灰棕细毛流轻弧度，原眉峰位置保留", "冷玫瑰粉在苹果肌上缘形成明确圆弧，边界柔散，不涂白整脸", "复古玫粉柔缎唇，清楚填色与原唇缘，不缩嘴成玩偶口"],
    hair: "textured-bun", colors: ["#c7a5b9", "#cf88a1", "#b5678b"], placements: ["horizontal", "centerFocus", "innerLight"], query: "洛可可妆 珍珠粉眼影 玫瑰腮红", international: "rococo rose pearl pink makeup tutorial",
    detail: { base: "均匀柔缎薄底，粉瓷指质地而非漂白肤色", linerLash: "灰棕贴根短翼，扇形上翘睫毛，不夸大眼裂", highlight: "细珍珠仅内角与颧骨高点，无珠宝贴片", finish: "珍珠细光与玫粉圆弧颊可辨，不是清透裸妆", avoid: ["缩嘴放眼", "白面具", "换戏服首饰"] }, sources: ["cn"], subject: "fictional adult woman, square face, full natural cheeks, medium neutral skin"
  },
  {
    id: "heiress-satin", name: "千金缎光", english: "HEIRESS SATIN", group: "defined", palette: "neutral", intensity: 2,
    description: "香槟米棕眼妆、清楚毛流眉与玫棕缎唇，精致来自边界和质地。", occasions: ["work", "date", "evening"], tags: ["香槟米棕", "玫棕缎唇", "千金妆"],
    targets: ["米棕眼窝、中央细香槟缎光、深中性棕眼尾，色差清楚而无大片金属亮片", "深棕毛流眉前虚后实，保留本人眉峰", "玫棕腮红沿颧骨上缘向耳前收束，脸周低对比不削脸", "玫瑰棕缎光唇完整填色，原唇峰边界精细不扩大"],
    hair: "low-chignon", colors: ["#a38a6d", "#b38186", "#9c626d"], placements: ["lift", "outerBlend", "softContour"], query: "千金妆 香槟米棕 缎光妆容", international: "polished satin champagne rose brown makeup tutorial",
    detail: { base: "中等遮盖柔缎薄底，局部遮瑕，面颊真实纹理保留", linerLash: "深棕细根线短上尾，睫毛外段略密，不拉扯眼角", highlight: "香槟微光沿颧骨窄点，额头鼻梁不过亮", finish: "眉毛、眼尾、唇缘精细，缎光非磨皮塑料", avoid: ["全脸金属", "骨相移植", "换首饰衣服"] }, sources: ["cn"], subject: "fictional adult woman, diamond face, softly lean cheeks, warm medium complexion"
  },
  {
    id: "douyin-shimmer", name: "流光簇睫", english: "LUMINOUS LASH", group: "soft", palette: "neutral", intensity: 3,
    description: "香槟流光、玫棕下眼睑与分明簇睫，精细层次而非放大眼睛。", occasions: ["camera", "date", "evening"], tags: ["香槟流光", "分明簇睫", "精细眼妆"],
    targets: ["粉米棕眼窝、玫棕外眼尾与下眼睑外段、中央和内角香槟细闪，不伪造卧蚕或放大眼球", "灰棕毛流，眉头透明、眉尾细收", "低饱和玫粉在颧骨内侧集中柔散，不抢眼部细光", "玫粉果润唇，完整底色加中央亮泽，原唇形不丰唇"],
    hair: "half-up", colors: ["#b49484", "#c4899a", "#b16883"], placements: ["innerLight", "centerFocus", "outerBlend"], query: "流光簇睫妆 香槟细闪 玫棕下眼睑", international: "luminous champagne cluster lash rose makeup tutorial",
    detail: { base: "薄层柔缎底妆，不磨皮或重画下眼袋", linerLash: "深棕细根线短翼，长短交错簇睫上卷，下睫毛细分明", highlight: "中央内角局部香槟光，原下眼睑体积不改", finish: "细光与簇睫都可见，不通过提高全脸曝光制造效果", avoid: ["扩大眼裂", "夸张卧蚕", "全脸珠光"] }, sources: [], subject: "fictional adult woman, pear face, balanced cheeks, light-medium neutral skin"
  },
  {
    id: "siren-smudge", name: "水墨贴根", english: "SIREN SMUDGE", group: "defined", palette: "neutral", intensity: 3,
    description: "黑棕沿睫毛根窄幅晕染，利落眼尾配低饱和玫棕唇。", occasions: ["camera", "evening"], tags: ["窄幅烟熏", "黑棕贴根", "利落"],
    targets: ["灰米眼窝留白，黑棕沿上下睫毛根窄幅晕开，外眼尾短向外收束，不移动真实眼角", "深棕毛流眉，眉尾干净、眉峰原位", "低饱和玫棕在外颧骨上缘柔化，面中留白", "冷中性玫棕半哑光唇，有唇色而不抢眼部，原唇线不改"],
    hair: "sleek-side", colors: ["#554843", "#a97d83", "#93666f"], placements: ["lift", "outerBlend", "softContour"], query: "水墨贴根眼妆 窄幅烟熏 siren eyes", international: "siren smudged tight liner rose brown lips tutorial",
    detail: { base: "半哑光薄底，眼下局部遮瑕，不削窄面颊", linerLash: "上下根部黑棕窄线与外侧细短尾，睫毛外段略密，不画进眼球", highlight: "内角米色细微光，颧骨高光克制", finish: "边界微晕但窄幅，不能扩成整眼黑圈", avoid: ["移动眼角", "整眼黑块", "暖铜金眼皮"] }, sources: ["summer"], subject: "fictional adult woman, round face, balanced cheeks, medium olive-neutral skin"
  },
  {
    id: "vamp-plum", name: "暗夜黑莓", english: "VAMP PLUM", group: "defined", palette: "cool", intensity: 3,
    description: "深梅眼尾与黑莓丝绒唇，暗调来自妆色，不把皮肤变灰白。", occasions: ["evening", "camera"], tags: ["黑莓唇", "深梅眼尾", "暗调浪漫"],
    targets: ["灰梅眼窝、深梅紫外尾、黑棕睫毛根，中央梅色缎光，不铺红铜金", "深灰棕毛流眉，原弧度与眉骨保留", "冷莓灰在外颧骨窄范围斜上柔化，不造凹陷脸颊", "深黑莓紫红丝绒唇完整填色，原唇峰清楚，不退回浅裸粉"],
    hair: "side-volume", colors: ["#604153", "#956576", "#682c4a"], placements: ["lift", "outerBlend", "centerFocus"], query: "暗夜黑莓妆 深梅紫眼影 黑莓丝绒唇", international: "vamp romantic plum eyes blackberry velvet lips tutorial",
    detail: { base: "柔雾中等薄底，自然肤色与纹理保留，不漂白哥特面具", linerLash: "黑棕细根线外段短尾，睫毛略密但眼皮层次可见", highlight: "冷缎微光仅中央眼皮和颧骨窄点", finish: "深梅眼与黑莓唇两重点完整，颊色克制", avoid: ["苍白换肤色", "紫色全图滤镜", "修空面颊"] }, sources: ["pinterest"], subject: "fictional adult woman, square face, balanced cheeks, deep warm-neutral skin"
  },
  {
    id: "grunge-kohl", name: "松弛摇滚", english: "GRUNGE KOHL", group: "defined", palette: "neutral", intensity: 3,
    description: "炭黑晕染根线、灰棕下眼睑与茶裸唇，有控制的不完美边缘。", occasions: ["camera", "evening"], tags: ["炭黑晕染", "茶裸唇", "摇滚"],
    targets: ["灰棕活动眼皮，炭黑上根向外微晕，下根外半段呼应，松散但非大片黑圈", "自然深棕毛流，原眉形保留，不画刀锋细眉", "低饱和棕玫腮红在外颧骨淡过渡，不铺日晒橘", "茶裸棕半哑光唇完整着色，不漂白嘴唇或丰唇"],
    hair: "jaw-layers", colors: ["#51484a", "#ad8280", "#9a7569"], placements: ["outerBlend", "horizontal", "softContour"], query: "松弛摇滚妆 grunge 晕染黑眼线 茶裸唇", international: "grunge kohl smudged liner tea nude lips tutorial",
    detail: { base: "自然半哑光薄底，皮肤纹理保留，眼下不用白粉遮平", linerLash: "炭黑根线外缘微揉散，轻密睫毛，不贴厚假睫", highlight: "颧骨仅自然微光，无大片金属", finish: "炭黑与茶裸唇区别清楚，松弛不是脏污黑圈", avoid: ["整脸灰黑", "尖锐图形长翼", "夸大疲态皱纹"] }, sources: ["summer"], subject: "fictional adult woman, long face, softly lean cheeks, medium neutral skin"
  },
  {
    id: "cherry-lacquer", name: "樱桃漆光", english: "CHERRY LACQUER", group: "defined", palette: "cool", intensity: 3,
    description: "克制灰米眼妆与高亮樱桃红唇，色彩焦点是唇面漆亮质地。", occasions: ["date", "camera", "evening"], tags: ["漆光红唇", "樱桃红", "唇部焦点"],
    targets: ["灰米轻眼窝、深棕睫毛根、短干净眼尾，活动眼皮不大面积烟熏", "深棕梳起毛流眉，原眉峰不改", "冷樱桃玫瑰在外颧骨少量柔化，不大片涂红", "樱桃深红漆亮唇，完整红色底与镜面反射并存，原唇线不扩大"],
    hair: "sleek-side", colors: ["#8c797a", "#b7778a", "#a42549"], placements: ["centerFocus", "innerLight", "lift"], query: "樱桃漆光唇妆 红唇 镜面唇釉", international: "cherry red lacquer glossy lips minimal eye makeup tutorial",
    detail: { base: "均匀半哑光薄底，皮肤与亮唇的质地区别清楚", linerLash: "深棕短根线与自然细睫毛，不盖眼皮", highlight: "反光主要在嘴唇，不铺满整个下半脸", finish: "完整深樱桃红与漆亮反射，非透明粉唇油", avoid: ["裸粉替代红唇", "丰唇变嘴型", "唇光溢到皮肤"] }, sources: ["summer"], subject: "fictional adult woman, oval face, full natural cheeks, deep neutral skin"
  },
  {
    id: "amber-gold", name: "琥珀鎏金", english: "AMBER GOLD", group: "creative", palette: "warm", intensity: 3,
    description: "琥珀金属眼皮、巧克力根线与暖棕唇，重点是眼部金属层次。", occasions: ["camera", "evening"], tags: ["金属琥珀", "巧克力根线", "暖棕唇"],
    targets: ["琥珀金金属色铺活动眼皮中央大部，巧克力外尾与根部加深，暖棕过渡边缘", "深棕毛流眉，眉头疏松尾部清楚", "暖玫棕颊沿外颧骨斜上柔化，不横跨鼻梁晒红", "暖巧克力棕缎光唇完整着色，亮度低于金属眼妆"],
    hair: "high-pony", colors: ["#ba8b38", "#ad765e", "#8a5143"], placements: ["lift", "outerBlend"], query: "琥珀金属眼妆 鎏金妆 暖棕唇", international: "amber gold metallic eyes chocolate liner makeup tutorial",
    detail: { base: "柔缎薄底，原肤色不加深，金属色不扩到全脸", linerLash: "巧克力短翼与扇形黑棕睫毛，露出眼中央", highlight: "金属重点仅眼皮，颧骨不叠大片金粉", finish: "金属眼与缎光唇分开，区别于日晒铜棕", avoid: ["全脸涂金", "跨鼻陶土颊", "曝光伪造金光"] }, sources: ["summer"], subject: "fictional adult woman, diamond face, balanced cheeks, deep warm skin"
  },
  {
    id: "icy-blue", name: "冰蓝霜感", english: "ICY BLUE", group: "creative", palette: "cool", intensity: 3,
    description: "冰蓝霜光眼皮、银蓝内角和冷玫瑰唇，皮肤保留原色温。", occasions: ["camera", "evening"], tags: ["冰蓝眼皮", "银蓝霜光", "Cool Blue"],
    targets: ["冰蓝霜光活动眼皮，灰蓝外侧、深蓝灰根线、内角银蓝细光；浅冰蓝而非全眼深钴蓝", "灰棕毛流眉，不漂白眉毛", "低饱和冷粉颊在颧骨上缘，透明边界不连鼻梁", "冷裸玫瑰缎光唇，不用暖橘或深紫抢焦点，唇形不变"],
    hair: "low-chignon", colors: ["#a0bed7", "#bd8caa", "#a47289"], placements: ["innerLight", "lift", "outerBlend"], query: "冰蓝霜感妆 冰蓝眼影 银蓝内角", international: "icy blue frosted eyeshadow cool rose lip makeup tutorial",
    detail: { base: "中性柔缎薄底，肤色不变白或变冷蓝", linerLash: "深蓝灰窄根线短尾，黑细睫毛不遮冰蓝眼皮", highlight: "银蓝仅眼内角，颧骨透明微光不铺蓝白粉", finish: "浅冰蓝霜光与深根线并存，非全图蓝滤镜", avoid: ["蓝白皮肤", "全眼深钴蓝", "霜粉铺满眉骨"] }, sources: ["frost", "pinterest"], subject: "fictional adult woman, heart face, balanced cheeks, medium warm-neutral complexion"
  },
  {
    id: "pearl-silver", name: "珍珠银白", english: "PEARL SILVER", group: "creative", palette: "cool", intensity: 3,
    description: "米灰托住银白中央光，搭灰玫瑰颊与冷粉缎唇。", occasions: ["camera", "evening"], tags: ["珍珠银白", "米灰过渡", "局部霜光"],
    targets: ["米灰眼窝、珍珠银白活动眼皮中央与内角、灰棕外尾；不是冰蓝眼皮", "中性灰棕毛流眉，眉峰与位置保留", "灰玫瑰颊外侧柔化，高光仅颧骨上缘窄点", "冷粉玫瑰缎光唇，中央轻银粉微闪，非银白实心唇"],
    hair: "low-pony", colors: ["#b9b5b6", "#b689a0", "#a36d8c"], placements: ["innerLight", "lift", "softContour"], query: "珍珠银白眼妆 霜感 米灰眼窝", international: "pearl silver frosted eyes taupe transition makeup tutorial",
    detail: { base: "柔缎薄底，自然肤色保留，不铺白色霜粉整脸", linerLash: "灰黑短根线与细密上翘睫毛，深线与银中央分开", highlight: "珍珠仅眼中央、内角和颧骨窄点，无长银鼻梁线", finish: "银白有米灰过渡，不是灰白蒙版", avoid: ["冰蓝替代银白", "白实心唇", "全脸金属反光"] }, sources: ["frost"], subject: "fictional adult woman, long face, balanced cheeks, deep neutral skin"
  },
  {
    id: "jade-green", name: "翡翠绿光", english: "JADE GREEN", group: "creative", palette: "neutral", intensity: 3,
    description: "玉绿到墨绿的眼皮层次、低饱和杏棕颊和玫裸唇。", occasions: ["camera", "evening"], tags: ["玉绿眼影", "墨绿根线", "色彩创意"],
    targets: ["玉绿缎光铺眼皮、墨绿外眼尾根部、中央浅绿金细光，下眼睑外段轻呼应", "深棕毛流眉，不染成绿色", "低饱和杏棕外颧骨窄幅柔化，不用艳红争焦点", "中性玫裸半哑光唇沿原唇缘完整填色，不用深绿唇"],
    hair: "sleek-side", colors: ["#618877", "#b18a75", "#986f71"], placements: ["outerBlend", "lift", "softContour"], query: "翡翠绿眼妆 玉绿 墨绿眼线", international: "jade green emerald eyeshadow neutral rose lips tutorial",
    detail: { base: "半哑光自然薄底，不加绿色全脸滤镜", linerLash: "墨绿细根短翼，黑棕细睫毛留出绿眼皮", highlight: "浅绿金限眼中央，颧骨中性微光", finish: "浅玉中央到深墨绿外段，有深浅而非荧光块", avoid: ["绿色皮肤", "荧光绿整片", "绿色眉唇"] }, sources: [], subject: "fictional adult woman, square face, softly lean cheeks, medium olive skin"
  },
  {
    id: "holographic-lilac", name: "极光偏光", english: "AURORA DUOCHROME", group: "creative", palette: "cool", intensity: 3,
    description: "紫蓝偏光在眼中央，灰紫外段与淡莓唇保留层次，不改环境光。", occasions: ["camera", "evening"], tags: ["紫蓝偏光", "局部反射", "极光"],
    targets: ["灰紫眼窝、中央紫蓝双色偏光、外段根部深灰紫、内角细光，不画全脸紫反光", "灰棕毛流眉，位置与眉峰不改", "冷淡莓颊沿颧骨上缘透明过渡，不画暖橘", "淡莓紫缎光唇，保留莓色底，非金属实心紫唇"],
    hair: "textured-bun", colors: ["#8c79b4", "#b683a5", "#a2698f"], placements: ["innerLight", "outerBlend", "centerFocus"], query: "极光偏光妆 紫蓝双偏光眼影", international: "lilac blue duochrome aurora eye makeup tutorial",
    detail: { base: "自然柔缎薄底，原摄影光不变，不以霓虹灯伪造偏光", linerLash: "深灰紫根线短翼与细密睫毛，露出中央偏光", highlight: "紫蓝反射限眼中央，颧骨透明微光，无星星贴片", finish: "中央紫到蓝细光与外尾哑光深度同时可见", avoid: ["全场景紫蓝霓虹", "全脸闪片", "普通紫灰替代偏光"] }, sources: ["frost"], subject: "fictional adult woman, round face, balanced cheeks, medium-light neutral skin"
  },
  {
    id: "graphic-cobalt", name: "钴蓝几何", english: "GRAPHIC COBALT", group: "creative", palette: "cool", intensity: 3,
    description: "钴蓝实色短翼加外侧折线，眼窝留白，与蓝灰晕染明确区分。", occasions: ["camera", "evening"], tags: ["钴蓝实色", "几何眼线", "眼窝留白"],
    targets: ["米灰活动眼皮留白，钴蓝实色上根短上扬翼，外侧加一段小钴蓝折线，线间留皮肤，不铺蓝灰烟熏", "干净灰棕毛流，不抬眉骨或漂白", "低饱和冷粉颊在内颧骨淡过渡，蓝色不迁移脸颊", "冷玫瑰裸粉半哑光唇，边缘清楚，不改原唇形"],
    hair: "high-pony", colors: ["#3158b6", "#b38c9f", "#a5768c"], placements: ["lift", "outerBlend", "innerLight"], query: "钴蓝几何眼线 图形眼线 创意妆", international: "cobalt blue graphic liner negative space makeup tutorial",
    detail: { base: "均匀半哑光薄底，皮肤原深浅保留，不冷色全图统一", linerLash: "实色短翼与小折线边界清楚，睫毛自然上翘，几何线不移动眼角", highlight: "眼内角透明微光，眼窝留白，无银蓝整眼霜光", finish: "几何实色与皮肤留白都可见，不换普通蓝灰眼影", avoid: ["大面积蓝灰烟熏", "长翼移动眼角", "全脸变蓝"] }, sources: [], subject: "fictional adult woman, diamond face, softly lean cheeks, deep warm-neutral skin"
  },
];

export function trendSourcesFor(ids: readonly string[] = []) {
  return TREND_SOURCES.filter((source) => ids.includes(source.id));
}

export function makeupExecutionDetails(style: MakeupStyle): string[] {
  const detail = style.detail;
  return detail ? [
    `底妆：${detail.base}`, `眼线与睫毛：${detail.linerLash}`,
    `局部光泽：${detail.highlight}`, `质地验收：${detail.finish}`,
    `避免偏离：${detail.avoid.join("、")}`,
  ] : [
    `底妆：薄层均匀原肤色，按需遮瑕，保留毛孔和原有标记；${style.intensity === 1 ? "遮盖轻透" : "局部遮盖可叠加，但不做全脸磨皮"}`,
    `眼线与睫毛：按本款眼妆目标安排根线方向；睫毛根根分明，露出眼皮配色，不改眼裂`,
    `局部光泽：以本款眼、颊、唇质地为准，不以提高全图曝光或暖化背景制造变化`,
    `质地验收：核对${style.tags.join("、")}，眼、颊、唇分别有目标颜色，不只换唇色`,
    "避免偏离：通用美颜、整脸换肤色、模特五官移植、修改背景与衣服",
  ];
}
