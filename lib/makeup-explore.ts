import type { TrendRecipe } from "./makeup-trends";

// Original execution recipes. Editorial sources support directions, not heat ranks.
type ExploreInput = {
  id: string; name: string; english: string; group: TrendRecipe["group"];
  tags: string[]; colors: TrendRecipe["colors"]; hair: string;
  targets: TrendRecipe["targets"]; liner: string; light: string; finish: string; avoid: string[];
  palette?: TrendRecipe["palette"]; intensity?: TrendRecipe["intensity"];
  sources?: TrendRecipe["sources"]; base?: string;
};
const portraits = [
  "adult East Asian woman, age 28, round face, naturally full cheeks, light-medium neutral skin",
  "adult Black woman, age 34, square face, balanced cheeks, deep brown skin",
  "adult South Asian woman, age 30, oval face, balanced cheeks, medium brown skin",
  "adult East Asian woman, age 36, long face, gently lean cheeks, medium neutral skin",
  "adult Latina woman, age 27, heart face, full natural cheeks, tan warm skin",
  "adult East Asian woman, age 32, diamond face, gently lean cheeks, light-medium skin",
  "adult Black woman, age 29, pear face, full natural cheeks, deep warm skin",
  "adult woman, age 38, square face, balanced cheeks, medium olive skin",
];
function expand(input: ExploreInput, index: number): TrendRecipe {
  const { liner, light, finish, avoid, base, ...fields } = input;
  const cheek = input.targets[2].split(/[，；]/)[0];
  const placements: TrendRecipe["placements"] = [];
  if (/斜上|向耳|外颧|上缘/.test(cheek)) placements.push("lift");
  if (/横向|中段|内侧|中内|苹果肌/.test(cheek)) placements.push("horizontal");
  if (/内角|眼头/.test(light)) placements.push("innerLight");
  if (/外尾|眼尾|翼|外半/.test(input.targets[0].split(/[；]/)[0])) placements.push("outerBlend");
  if (/红唇|棕唇|牛血|莓|冻粉|颊影|气色/.test(`${input.name} ${input.tags.join(" ")}`)) placements.push("centerFocus");
  if (/柔散|融肤|柔化|低对比|淡晕|柔颊/.test(input.targets[2])) placements.push("softContour");
  if (!placements.length) placements.push("softContour");
  return {
    ...fields,
    description: `${input.tags.join("、")}；重点是${finish}。`,
    palette: input.palette || "neutral", intensity: input.intensity || 2,
    occasions: input.group === "natural" ? ["daily", "work", "date"] : input.tags.includes("婚礼") ? ["camera", "evening", "date"] : input.group === "soft" ? ["date", "camera", "daily"] : ["evening", "camera", "date"],
    placements,
    query: `${input.name} ${input.tags.join(" ")}`, international: `${input.english.toLowerCase()} makeup tutorial`,
    detail: {
      base: base || (input.group === "natural" ? "薄层局部遮瑕，保留自然肤色、毛孔与原痣，不用全脸磨皮" : "薄层均匀原肤色，面颊真实纹理保留，T区定妆但不增加苍白遮盖"),
      linerLash: liner, highlight: light, finish, avoid,
    },
    sources: input.sources || [], subject: `fictional ${portraits[index % portraits.length]}`,
  };
}

export const EXPLORE_RECIPES: TrendRecipe[] = [
  { id: "glass-kbeauty", name: "韩系水光", english: "GLASS K BEAUTY", group: "natural", tags: ["韩系", "局部水光", "裸桃唇"], colors: ["#b89980", "#cd998d", "#c3887b"], hair: "sleek-side", intensity: 1,
    targets: ["浅米杏缎光眼皮，浅棕眼尾短过渡，不铺厚珠光", "自然灰棕疏松毛流，保留眉峰", "浅裸桃乳霜颊集中颧骨内侧，润光在颧骨上缘而非鼻翼", "裸桃透亮唇，桃色底清楚、中央水润，不变白嘴唇"], liner: "细棕短根线、轻量自然睫毛，不厚簇", light: "透明润光在颧骨高点、少量鼻梁中段，额头不油亮", finish: "水光颊、清淡米杏眼与有色裸桃唇", avoid: ["全脸汗水油光", "漂白肤色", "大金属亮片"] },
  { id: "espresso-matte", name: "浓缩咖啡", english: "ESPRESSO MATTE", group: "natural", tags: ["深咖眼尾", "哑光", "咖啡棕唇"], colors: ["#6f4b3a", "#b18370", "#865544"], hair: "curtain-layers", palette: "warm", sources: ["fall-allure"],
    targets: ["浅咖哑光眼窝、深咖在外半眼皮和根部柔散，下眼睑外段呼应，非金铜眼皮", "深棕毛流眉尾干净、眉头不画方块", "淡肉桂棕在外颧骨柔散，不用粉色苹果肌", "咖啡棕柔哑光唇均匀覆盖、原唇峰清楚，不用奶茶粉唇"], liner: "深咖贴根细线融入眼影，外段自然稍密睫毛", light: "米棕缎光仅内角一点，眼皮主体哑光", finish: "深咖眼尾与咖啡棕唇保持哑光层次", avoid: ["古铜珠光", "粉色果冻唇", "全脸变深"] },
  { id: "olive-latte", name: "橄榄拿铁", english: "OLIVE LATTE", group: "natural", tags: ["橄榄灰棕", "卡其眼窝", "茶棕唇"], colors: ["#817b50", "#b49577", "#967154"], hair: "jaw-layers", palette: "warm", sources: ["fall-allure"],
    targets: ["低饱和橄榄卡其铺活动眼皮，灰棕加深外尾，下眼睑仅外段，必须能辨绿灰而非普通棕", "中性灰棕原眉形轻补毛流", "柔茶杏颊在颧骨中外段晕散", "中性茶棕缎唇完整填色，不荧光橘或冷粉"], liner: "橄榄深棕细根短尾，自然上卷细睫毛", light: "眼中央细卡其缎光，不用翡翠金属", finish: "橄榄灰棕眼与茶棕唇温和但可识别", avoid: ["荧光绿", "铜金眼皮", "绿色肤色"] },
  { id: "mushroom-wash", name: "矿石灰米", english: "MUSHROOM MINERAL WASH", group: "natural", tags: ["矿物单色", "蘑菇灰", "半透眼影"], colors: ["#928882", "#ae8f91", "#a0787f"], hair: "air-bob", sources: ["fall-allure"],
    targets: ["半透蘑菇灰米单色覆盖活动眼皮，根部稍浓向上柔散，不做多层黑烟熏", "灰棕轻毛流沿原眉弧补空隙", "低饱和玫灰颊窄范围融肤", "灰玫瑰柔缎唇，保留明确底色"], liner: "灰棕细根线隐在单色中，睫毛轻量不压眼皮", light: "眼皮无大亮片，内角少量米色微光", finish: "半透单色矿石眼皮，不是浓烟熏或裸眼", avoid: ["黑色大眼窝", "暖铜珠光", "灰色全图滤镜"] },
  { id: "anti-blush", name: "冷裸克制", english: "ANTI BLUSH NUDE", group: "natural", tags: ["低饱和冷裸颊", "克制腮红", "灰裸唇"], colors: ["#95827b", "#a38b84", "#997871"], hair: "low-pony", intensity: 1, sources: ["fall-cosmo"],
    targets: ["浅灰米眼窝过渡，外段窄灰棕、活动眼皮留白", "轻棕毛流不过粗，原眉峰保留", "冷裸灰棕颊薄层沿颧骨外段，低对比但不画出凹陷", "灰裸玫棕半哑光唇，嘴唇有色、不涂遮瑕白"], liner: "淡灰棕细根短线，自然睫毛", light: "颧骨不加大片粉金光，自然缎光", finish: "克制冷裸颊与低对比眼唇，不能擅自加艳粉腮红", avoid: ["艳粉圆点颊", "深修容坑", "白色嘴唇"] },
  { id: "balmy-taupe", name: "润缎灰棕", english: "BALMY TAUPE", group: "natural", tags: ["局部膏感光", "灰棕眼", "润缎唇"], colors: ["#978676", "#b9968d", "#ac8178"], hair: "natural-layers", intensity: 1, sources: ["fall-allure"],
    targets: ["灰棕薄眼皮，浅米中央留透感，无大珠光", "中性灰棕自然毛流眉", "裸玫乳霜颊外侧融肤，颧骨高点有膏感光", "润缎裸玫唇，底色均匀，光泽不溢出原唇缘"], liner: "棕色窄根线轻量睫毛，不画长翼", light: "透明膏感光只在颧骨外高点与太阳穴，鼻翼眼下定妆", finish: "局部膏感光与干净T区同时存在", avoid: ["全脸水膜", "金属高光", "改变摄影光"] },
  { id: "grey-office", name: "冷灰职场", english: "COOL GREY OFFICE", group: "natural", tags: ["通勤", "石灰眼窝", "冷豆沙唇"], colors: ["#858183", "#ad858b", "#966675"], hair: "low-chignon", palette: "cool",
    targets: ["浅石灰眼窝过渡、深灰外尾窄范围、中央柔哑光，不变成黑烟熏", "灰棕毛流前虚后实，不提高眉骨", "冷粉棕沿颧骨斜上边缘柔化，面中留白", "冷豆沙半哑光唇，原唇峰清楚、完整着色"], liner: "灰棕细根短尾，睫毛根根分明", light: "内角米白细光、颧骨透明缎光", finish: "石灰眼窝与冷豆沙唇干净利落", avoid: ["紫色全脸", "大黑烟熏", "暖珊瑚唇"] },
  { id: "cinnamon-monochrome", name: "肉桂同色", english: "CINNAMON MONOCHROME", group: "natural", tags: ["同色系", "肉桂眼颊", "砖棕唇"], colors: ["#a66c51", "#b8775d", "#a15b45"], hair: "soft-waves", palette: "warm",
    targets: ["肉桂哑光眼皮、砖棕外尾、下眼睑窄呼应，同色层次清楚", "暖棕轻毛流，原眉形保留", "肉桂杏棕横向柔颊，色彩与眼妆同系", "砖肉桂半哑光唇、沿原唇缘着色，不能换粉豆沙"], liner: "砖深棕贴根短线、轻簇睫毛", light: "眼中央浅肉桂缎光，不铺金属", finish: "眼颊唇肉桂同色但深浅各异", avoid: ["金铜大亮片", "冷粉颊", "全图橘色滤镜"] },
  { id: "mocha-liner", name: "摩卡细翼", english: "MOCHA MICRO WING", group: "natural", tags: ["微翼眼线", "通勤", "摩卡奶茶"], colors: ["#71574c", "#b59085", "#a4786b"], hair: "sleek-side",
    targets: ["浅米眼皮留白，深摩卡短细翼沿原外眼角收束，必须能辨细尾", "中性棕眉尾精细、眉头疏松", "奶茶杏玫颊沿颧骨中段淡晕", "摩卡奶茶缎唇完整有色，不换无色唇油"], liner: "细翼只延出原眼尾短段，不拉长真实眼裂，外睫毛稍卷", light: "内角淡米色、眼中央无金属亮片", finish: "短摩卡细翼是主角，其他区域保持奶茶缎感", avoid: ["黑色长粗翼", "粉紫眼影", "修改眼角"] },
  { id: "ginger-carrot", name: "姜橘元气", english: "GINGER CARROT", group: "natural", tags: ["姜橘眼", "杏橘颊", "胡萝卜唇"], colors: ["#ba8050", "#d28a62", "#c3764b"], hair: "curtain-layers", palette: "warm",
    targets: ["姜橘哑光眼皮，焦姜棕在外尾柔化、中央细杏光", "暖棕轻毛流原眉峰", "杏橘乳霜颊在中颧骨柔晕、鼻梁不跨色", "低饱和胡萝卜橘缎唇，橘色可辨不荧光"], liner: "焦姜棕短贴根线，清晰自然上卷睫毛", light: "浅杏细光仅中央与颧骨", finish: "姜橘眼、杏橘颊、胡萝卜唇三段区别", avoid: ["棕黑烟熏", "金铜跨鼻妆", "冷莓唇"] },
  { id: "bridal-champagne", name: "香槟新娘", english: "CHAMPAGNE BRIDAL", group: "soft", tags: ["婚礼", "香槟眼", "玫豆沙唇"], colors: ["#b9a078", "#c3959b", "#ad7082"], hair: "low-chignon",
    targets: ["浅米棕眼窝、香槟细缎光活动眼皮、深棕外尾微收束，内角提亮", "精细中性棕毛流眉，原眉峰与眉间距不变", "玫豆沙颊在颧骨中外段斜上柔散，不白面具", "玫豆沙柔缎唇完整填色、原唇缘精细"], liner: "深棕细根短翼、长短自然簇睫，不厚重舞台扇", light: "香槟细光限眼中央、内角和颧骨窄点", finish: "婚礼柔缎皮肤、香槟眼、玫豆沙唇细致可见", avoid: ["自动婚纱头纱", "大金片", "瓷白换肤"] },
  { id: "bridal-rose", name: "玫金新娘", english: "ROSE GOLD BRIDAL", group: "soft", tags: ["婚礼", "玫金眼", "玫瑰缎唇"], colors: ["#b78682", "#c88495", "#b5637d"], hair: "textured-bun", palette: "warm",
    targets: ["玫金细缎光眼皮、玫棕外尾与下睑窄呼应，不换金铜", "柔中性棕毛流，原眉弧保持", "玫瑰粉颊在颧骨上缘斜向柔化", "玫瑰红缎唇完整填色、唇峰清楚、非深酒红"], liner: "玫深棕短根翼，扇形轻簇睫毛", light: "玫金光在中央眼皮与颧骨上缘，不满脸珠光", finish: "玫金眼与玫瑰红缎唇相互呼应", avoid: ["自动换礼服", "暗梅烟熏", "金铜代替玫金"] },
  { id: "bridal-pearl", name: "珍珠清雅", english: "PEARL BRIDAL", group: "soft", tags: ["婚礼", "珍珠米白眼", "清雅粉唇"], colors: ["#b9b0a8", "#c59ca9", "#b68196"], hair: "low-chignon", palette: "cool",
    targets: ["珍珠米白活动眼皮，冷灰米外段轻加深，内角小点珠光不整眼银白", "灰棕柔毛流，不漂眉", "淡冷玫瑰乳霜颊局限颧骨上缘，脸中留白", "低饱和清雅玫粉缎唇，清楚粉底色、原唇形"], liner: "灰棕细根线短收尾，细密上卷轻睫毛", light: "米白细珠光内角与中央，皮肤高光透明", finish: "米白珍珠眼与清雅粉唇，不是冷银烟熏", avoid: ["白色皮肤", "贴珍珠首饰", "银灰整眼金属"] },
  { id: "ballet-rose", name: "芭蕾柔粉", english: "BALLET ROSE", group: "soft", tags: ["芭蕾", "玫粉颊", "淡粉眼"], colors: ["#c1a0ac", "#cd8f9f", "#b8778c"], hair: "low-chignon", palette: "cool",
    targets: ["柔粉哑光活动眼皮、灰玫外段、内角细粉缎光，非紫烟熏", "浅灰棕纤细毛流，不缩眉", "玫粉乳霜颊沿苹果肌上缘柔圆弧、鼻梁留白", "淡玫粉柔缎唇完整有色，原唇边自然不改唇体积"], liner: "灰玫短根线、自然扇开轻睫毛", light: "内角粉缎点、颧骨柔光不金属", finish: "柔粉眼与乳霜玫粉颊均可见、无舞台重影", avoid: ["自动换芭蕾衣服", "硬黑眼线", "艳红唇"] },
  { id: "lavender-milk", name: "薰衣草奶雾", english: "LAVENDER MILK", group: "soft", tags: ["淡薰衣草", "冷粉颊", "奶雾"], colors: ["#b6a0c4", "#c49aac", "#ae7797"], hair: "half-up", palette: "cool",
    targets: ["低饱和奶紫哑光活动眼皮、灰紫眼尾柔化，不画深紫长翼", "冷灰棕轻眉毛流，保持原眉骨", "浅冷粉颊小范围横向柔雾，不涂紫整脸", "灰莓粉半哑光唇完整填色、边缘自然"], liner: "灰紫棕细短根线，轻量细密睫毛", light: "内角浅珍珠微光，眼皮主体奶紫哑光", finish: "奶紫哑光区别于紫雾眼线和紫蓝偏光", avoid: ["深紫长翼", "偏光蓝", "紫色肤色"] },
  { id: "lychee-jelly", name: "荔枝冻粉", english: "LYCHEE JELLY", group: "soft", tags: ["荔枝粉", "果冻颊", "水润粉唇"], colors: ["#c7adb0", "#d6989e", "#c86f83"], hair: "soft-waves",
    targets: ["浅荔枝粉缎眼皮、玫粉外段窄过渡，中央少量湿感细光", "浅中性棕毛流眉，原位置不变", "荔枝粉果冻乳霜颊集中内颧骨，透明有色不跨鼻", "荔枝玫粉水润唇，有色亮泽覆盖原唇，不变无色唇油"], liner: "玫棕短贴根线，轻上卷睫毛", light: "中央眼皮与颧骨内高点细润光", finish: "荔枝粉颊比眼部更明显，透亮粉唇不紫不橘", avoid: ["跨鼻草莓红", "粗黑簇睫", "无色唇油"] },
  { id: "cranberry-flush", name: "蔓越莓气色", english: "CRANBERRY FLUSH", group: "soft", tags: ["蔓越莓颊", "莓色染唇", "气色"], colors: ["#9f7c89", "#b2617b", "#a14b68"], hair: "low-pony", palette: "cool", sources: ["fall-allure"],
    targets: ["灰玫薄眼皮、莓棕根部小范围晕染，眼窝留白", "中性深棕轻眉头毛流", "蔓越莓乳霜腮红在颧骨上缘外扩，鲜明但不画凹陷", "蔓越莓染色唇心略浓、原唇缘半透、不做实心黑莓"], liner: "莓棕根线柔散、自然轻睫毛", light: "颧骨透明微光，不加银色全脸", finish: "鲜明蔓越莓颊搭配半透莓唇而非深色实心唇", avoid: ["暗黑实心唇", "修容凹陷", "全图酒红"] },
  { id: "apricot-drape", name: "杏色颊影", english: "APRICOT DRAPING", group: "soft", tags: ["腮红晕染", "杏色颊影", "斜上颊色"], colors: ["#b89678", "#ce986f", "#bb805f"], hair: "side-volume", palette: "warm", sources: ["fall-allure"],
    targets: ["浅杏哑光眼皮，颧骨方向杏棕眼尾轻呼应", "暖棕毛流沿原眉弧不抬眉骨", "杏色腮红从颧骨上缘向太阳穴软延伸形成连续颊影，不用深褐修容削脸", "杏茶柔缎唇均匀着色，眼颊更突出"], liner: "浅棕细根短尾、轻量睫毛", light: "颧骨高点透明缎光，不盖住杏色颊影", finish: "杏色颊影斜上连续、边界柔散，而非鼻梁日晒条", avoid: ["硬深修容线", "全脸橘滤镜", "跨鼻古铜"] },
  { id: "new-chinese-vermilion", name: "新中式朱砂", english: "VERMILION CHINESE", group: "defined", tags: ["中式", "朱砂红唇", "细墨眼线"], colors: ["#73655b", "#b48679", "#bd4134"], hair: "low-chignon", intensity: 3, palette: "warm",
    targets: ["灰米眼窝留白，细墨棕沿上根形成短收尾，原眼角不改", "自然深棕毛流眉保留原峰，不能削成古装细眉", "暖裸杏颊集中颧骨上缘，红色唇为重点", "朱砂红丝绒唇清楚填色、原唇峰保留，红中有橘而非莓紫"], liner: "墨棕细根短尾、根根分明自然睫毛，不拉伸眼裂", light: "米白细光内角一小点，颧骨柔缎", finish: "细墨眼线与朱砂丝绒唇，不换古装人物", avoid: ["自动汉服首饰", "换脸骨相", "紫莓唇"] },
  { id: "ink-orchid", name: "水墨兰灰", english: "INK ORCHID", group: "defined", tags: ["中式", "兰灰眼窝", "冷梅唇"], colors: ["#86748c", "#ad8399", "#975b77"], hair: "sleek-side", palette: "cool",
    targets: ["兰灰紫哑光眼窝、墨灰根部窄幅加深，中央灰紫缎光，眼形保留", "灰棕疏松毛流，不画另一人眉型", "冷梅玫灰颊沿外颧骨斜上柔化", "低饱和冷梅半哑光唇，原唇峰清楚、不黑紫"], liner: "墨灰贴根细短尾，细睫毛不遮兰灰眼皮", light: "冷缎光局限眼中央，面颊不过亮", finish: "兰灰眼与冷梅唇，水墨指晕染而非灰色皮肤", avoid: ["改变背景成水墨画", "黑紫实心唇", "全脸灰白"] },
  { id: "osmanthus-gold", name: "桂花鎏金", english: "OSMANTHUS GOLD", group: "defined", tags: ["中式", "桂花金眼", "桂茶唇"], colors: ["#c3a154", "#bd946c", "#a96546"], hair: "textured-bun", palette: "warm", intensity: 3,
    targets: ["桂花淡金细缎光中央，茶棕外段柔化、深棕根线，不铺铜棕全眼", "暖棕自然眉毛流，保留本人眉峰", "桂杏颊沿中颧骨上缘柔晕、鼻梁不连色", "桂茶橘棕丝绒唇，底色明确、原唇缘保持"], liner: "深茶棕细根短翼、轻簇睫毛", light: "淡桂金眼中央与颧骨窄点，不加真实金箔", finish: "浅桂金眼与桂茶丝绒唇，无铜金日晒大片颊", avoid: ["贴花金箔头饰", "整脸晒黑", "粉莓唇"] },
  { id: "retro-hongkong", name: "港风浓颜", english: "HONG KONG RETRO", group: "defined", tags: ["复古", "港风", "砖红唇"], colors: ["#896d5d", "#aa7067", "#9f3d36"], hair: "side-volume", intensity: 3, palette: "warm",
    targets: ["哑光深棕眼窝外段立体晕染、内侧米棕，黑棕细上根线", "深棕清楚毛流原眉形，前虚后实不硬方", "红棕腮红沿外颧骨斜上收束、不削窄脸", "浓砖红半哑光唇完整着色、精细原唇缘"], liner: "黑棕细翼短向上、睫毛外段稍密，原眼形不改", light: "无大珠光，颧骨微缎光", finish: "棕哑光眼、原形清楚眉、浓砖红唇配大侧分波浪", avoid: ["改变年龄脸型", "亮粉果冻唇", "现代彩色眼线"] },
  { id: "hollywood-ruby", name: "好莱坞红宝石", english: "HOLLYWOOD RUBY", group: "defined", tags: ["复古", "红毯", "宝石红唇"], colors: ["#b19a82", "#ae7a80", "#a62c45"], hair: "side-volume", intensity: 3, palette: "cool",
    targets: ["浅香槟缎光眼皮、深棕外尾，黑色精细短上翼，眼窝不大黑烟熏", "精细深棕毛流，原眉峰不抬高", "冷玫颊集中外颧骨上缘不抢唇", "宝石冷红缎唇精细完整填色，原唇峰清楚、不扩大厚度"], liner: "黑细短翼、外段轻簇上卷睫毛，眼角原位", light: "浅香槟眼中央与颧骨小点", finish: "冷红宝石缎唇与精细黑翼，比港风砖红更冷亮", avoid: ["粉莓淡唇", "换红毯礼服", "修成明星脸"] },
  { id: "nineties-brown", name: "九零棕唇", english: "NINETIES BROWN LIP", group: "defined", tags: ["复古", "90年代", "深棕唇缘"], colors: ["#8b7567", "#a98778", "#876454"], hair: "sleek-side", sources: ["fall-www"],
    targets: ["灰米棕哑光眼皮，深灰棕根线窄范围，不加大金闪", "自然深棕毛流，眉毛不拔细或重画", "低饱和裸棕颊柔散不浓粉", "原唇缘深棕细描线，向内晕成奶棕唇心，棕色深浅区别可见但不扩大唇形"], liner: "深棕贴根线与自然细睫毛", light: "内角米色微光，颊唇主体半哑光", finish: "深棕原唇缘到奶棕唇心的渐层辨识清楚", avoid: ["过度外描丰唇", "冷粉果冻唇", "拔细眉"] },
  { id: "pinup-wing", name: "复古细翼", english: "PINUP WING", group: "defined", tags: ["复古", "黑色细翼", "番茄红唇"], colors: ["#948374", "#c38a7c", "#cb4438"], hair: "soft-waves", intensity: 3, palette: "warm",
    targets: ["米色哑光留白眼皮，黑色上根细翼清楚外扬，棕色眼窝轻过渡", "深棕原眉形有毛流、不人为抬眉峰", "浅杏玫颊在苹果肌外上缘柔化", "番茄正红柔哑光唇完整填色，原唇峰清楚不改唇厚"], liner: "黑色精细上扬短翼、外段稍长睫毛，不画满大黑眼窝", light: "米白微光内角，不加金属眼皮", finish: "留白米眼皮、精细黑翼、暖番茄红唇三点", avoid: ["莓紫唇", "浓烟熏", "换复古服装"] },
  { id: "sixties-mod", name: "六零摩登", english: "SIXTIES MOD", group: "defined", tags: ["复古", "弧形眼窝线", "分明下睫毛"], colors: ["#8b8581", "#ba9692", "#ad827e"], hair: "air-bob", intensity: 3, sources: ["fall-allure"],
    targets: ["米白哑光活动眼皮、灰棕细弧沿本人眼窝外半段，皮肤留白、不能移动眼窝", "灰棕原弧毛流、不改眉骨", "浅裸玫颊轻柔横向，小范围不抢眼窝线", "裸玫半哑光唇完整有色、不抹白嘴唇"], liner: "细黑贴根上线、上下长短簇睫分明，眼皮留空隙不放大眼裂", light: "眼中央无大闪光、内角细米白", finish: "外半段眼窝弧线与下睫毛可见，但五官尺寸不变", avoid: ["放大眼睛", "巨大假卧蚕", "遮瑕白唇"] },
  { id: "stained-glass-berry", name: "莓色彩玻", english: "STAINED GLASS BERRY", group: "defined", tags: ["半透染唇", "莓棕亮泽", "彩玻唇"], colors: ["#9b8583", "#b28391", "#923f63"], hair: "low-chignon", palette: "cool", sources: ["fall-cosmo"],
    targets: ["浅灰玫薄眼皮、深棕短根线，活动眼皮留白", "中性棕疏松毛流原位", "低饱和莓玫颊小范围融肤，嘴唇主导", "深莓棕半透染色底加细亮泽，原唇纹透出、唇心明确有色，不实心漆黑"], liner: "细棕短根线、轻量自然睫毛", light: "光泽集中唇中央和颧骨微点", finish: "高色彩半透明莓棕唇，有染色底而非厚漆光", avoid: ["实心黑莓唇", "无色唇油", "粉色眼皮抢重点"] },
  { id: "ghost-lash-red", name: "裸睫红唇", english: "GHOST LASH RED", group: "defined", tags: ["裸睫", "主角红唇", "眼部留白"], colors: ["#b2a395", "#bf9186", "#bd3e40"], hair: "natural-layers", sources: ["fall-cosmo", "fall-allure"],
    targets: ["薄米色眼皮保留肌理，不画粗眼线或烟熏，眼窝留白", "疏松自然毛流眉，眉形不改", "裸杏乳霜颊轻量上缘，不抢红唇", "明确石榴红缎唇均匀填色，沿本人原唇缘、不扩大"], liner: "本款不要假睫毛和浓密睫毛膏，保留天然睫毛，只极少量外梢梳理", light: "皮肤局部润缎光，眼中央无亮片", finish: "近裸眼和天然裸睫衬明确红唇，不能自动加浓睫毛", avoid: ["厚假睫毛", "黑翼", "无色嘴唇"] },
  { id: "oxblood-velvet", name: "牛血丝绒", english: "OXBLOOD VELVET", group: "defined", tags: ["深红棕唇", "丝绒", "深色唇主角"], colors: ["#8b7370", "#9e6f75", "#6f2832"], hair: "low-pony", intensity: 3, sources: ["fall-www"],
    targets: ["灰棕薄眼窝、深棕细根线，眼皮不铺深梅紫", "深棕原眉弧毛流精细", "低饱和红棕颊外上缘淡晕，脸中留白", "深牛血红棕丝绒唇，原唇峰边缘清楚、完整填色，不换黑紫"], liner: "深棕贴根短线、细量睫毛让嘴唇主导", light: "眼内角米色细光，唇哑光无油膜", finish: "深牛血红棕丝绒唇区别于紫莓漆光和浓梅眼", avoid: ["黑紫唇", "浓梅紫整眼", "灰白脸"] },
  { id: "soft-smoke-chocolate", name: "巧克力柔烟", english: "SOFT CHOCOLATE SMOKE", group: "defined", tags: ["柔烟熏", "巧克力根线", "焦糖玫唇"], colors: ["#7c5848", "#b2847c", "#a77269"], hair: "jaw-layers", palette: "warm", sources: ["fall-allure", "fall-cosmo"],
    targets: ["巧克力棕从睫毛根向外柔散、眼窝浅咖过渡、下根外段窄呼应，不画黑色厚环", "中性棕原眉形自然毛流", "裸棕玫颊沿外颧骨柔化不深修容", "焦糖玫半哑光唇有色完整，略浅于眼部"], liner: "巧克力贴根线晕到看不见硬边，自然细密上卷睫毛", light: "眼中央米棕缎光，不金属亮片", finish: "近根巧克力柔烟熏比大黑烟熏更轻、根部深度仍可见", avoid: ["大黑圆圈", "铜金大片", "削空面颊"] },
  { id: "denim-wash", name: "丹宁薄蓝", english: "DENIM WASH", group: "creative", tags: ["丹宁蓝", "粉雾单色", "淡蓝眼皮"], colors: ["#809ab4", "#b9919e", "#ac8090"], hair: "curtain-layers", palette: "cool", sources: ["fall-cosmo"],
    targets: ["褪色丹宁蓝半透哑光铺活动眼皮，根部略浓外侧柔散，不画钴蓝折线或银霜", "灰棕自然毛流，眉形不改", "冷粉裸颊小范围横向柔化", "冷裸玫缎唇完整有色、颜色低于眼影"], liner: "蓝灰细根短线、细量睫毛，显露蓝眼皮", light: "眼中央无金属，内角少量米白微光", finish: "粉雾单色丹宁蓝区别于钴蓝几何与冰蓝金属", avoid: ["钴蓝实心几何", "银蓝金属", "蓝色肤色"] },
  { id: "blue-lash", name: "宝蓝睫光", english: "BLUE LASH LIGHT", group: "creative", tags: ["宝蓝睫毛", "蓝色细线", "眼窝留白"], colors: ["#2856a6", "#b58d9b", "#a67687"], hair: "high-pony", palette: "cool", intensity: 3, sources: ["fall-www"],
    targets: ["米灰眼皮留白，宝蓝贴根细线，蓝色主要在睫毛不是整片眼窝", "灰棕轻毛流保留原眉形", "低饱和冷粉颊外上缘柔化", "冷裸玫半哑光唇、沿原唇缘填色"], liner: "宝蓝睫毛膏根根分明、上下可见蓝色睫毛，短蓝根线不粗长", light: "内角米白细光，眼皮不加蓝色大亮片", finish: "蓝睫毛与细蓝根线清楚、眼窝保持留白", avoid: ["黑睫毛替代", "大蓝色眼影", "蓝色眉唇"] },
  { id: "icy-inner-corner", name: "冰点内角", english: "ICY INNER CORNER", group: "creative", tags: ["冰白内角", "眼部留白", "局部珠光"], colors: ["#c6c3c9", "#b98f9e", "#aa7189"], hair: "half-up", palette: "cool", sources: ["fall-cosmo"],
    targets: ["灰米眼窝留白，珍珠冰白仅眼内角小点、外尾灰棕，不铺银白整眼", "灰棕毛流原位置、原眉峰", "冷裸玫颊在颧骨上缘淡晕", "冷玫缎唇完整底色，原唇峰不改"], liner: "灰棕细根短线，自然上卷睫毛", light: "亮点严格局限内角，眼中央不加银白金属", finish: "可辨的冰白内角亮点与裸眼窝对比", avoid: ["银白整眼", "全脸提亮", "扩大眼头"] },
  { id: "teal-gradient", name: "孔雀蓝绿", english: "TEAL GRADIENT", group: "creative", tags: ["蓝绿渐层", "孔雀眼", "深浅层次"], colors: ["#367c80", "#a98583", "#9d6c69"], hair: "textured-bun", palette: "cool", intensity: 3,
    targets: ["浅青绿眼中央到深孔雀蓝外尾渐层，上根深墨蓝、下睑外段呼应，眼形不改", "中性灰棕毛流眉不画绿", "低饱和裸玫颊局限外颧骨", "玫棕半哑光唇，原形着色，嘴唇不涂蓝绿"], liner: "深孔雀蓝根线短尾，黑棕轻簇睫毛留眼皮", light: "青绿细缎光眼中央、颧骨透明微光", finish: "青绿到孔雀蓝深浅渐层，不是纯翡翠绿或灰蓝", avoid: ["绿色皮肤", "荧光纯绿", "蓝色嘴唇"] },
  { id: "mint-liner", name: "薄荷细线", english: "MINT LINER", group: "creative", tags: ["薄荷绿", "细线留白", "清爽"], colors: ["#8ec6b4", "#bd9995", "#b17d7b"], hair: "air-bob", palette: "cool",
    targets: ["浅米眼皮留白，薄荷绿实色细线沿上根外半段形成短尾，不能铺满绿眼窝", "中性灰棕轻毛流眉", "淡裸粉颊轻横向晕散不抢线条", "低饱和粉茶缎唇完整有色"], liner: "薄荷实色细短线、黑棕自然睫毛，眼角不移动", light: "眼内角透明细光，眼皮不铺绿金属", finish: "薄荷细线在留白眼皮可辨，唇颊粉茶而非绿", avoid: ["绿烟熏", "钴蓝线", "薄荷肤色"] },
  { id: "coral-pop", name: "珊瑚亮跳", english: "CORAL POP", group: "creative", tags: ["珊瑚实色", "鲜橘粉眼", "活力彩妆"], colors: ["#e58473", "#d3857e", "#c75e61"], hair: "high-pony", palette: "warm", intensity: 3,
    targets: ["鲜明珊瑚橘粉哑光活动眼皮、砖玫外尾压深，不能退回暖棕眼", "暖棕原形毛流眉", "浅珊瑚乳霜颊窄范围柔散，比眼影低饱和", "珊瑚红柔缎唇明确有色、原唇缘清楚"], liner: "砖棕细贴根短尾、轻簇睫毛不遮珊瑚色", light: "眼中央仅细缎光，无大片铜金闪", finish: "鲜珊瑚眼是主角，橘粉色差明显而不暖化背景", avoid: ["全图橘滤镜", "铜棕裸眼", "变黄肤色"] },
  { id: "magenta-halo", name: "洋红环晕", english: "MAGENTA HALO", group: "creative", tags: ["洋红眼尾", "环晕", "玫粉缎唇"], colors: ["#b54e8f", "#b87f9e", "#ae5c83"], hair: "side-volume", palette: "cool", intensity: 3,
    targets: ["洋红在活动眼皮内外段，中央浅玫粉细光形成环晕、根部深莓，不画满实心紫", "灰棕原形毛流眉，不漂色", "低饱和莓玫颊外高点柔化", "玫粉缎唇有色但弱于眼部，原唇峰保留"], liner: "深莓细根短尾、轻簇睫毛露出中央浅光", light: "中央浅玫粉亮于内外洋红，颧骨透明微光", finish: "内外洋红与中央浅玫光形成可辨环晕", avoid: ["粉紫普通单色", "洋红肤色", "金铜眼皮"] },
  { id: "copper-rose-chrome", name: "玫铜金属", english: "ROSE COPPER CHROME", group: "creative", tags: ["玫铜金属", "冷暖双层", "棕玫唇"], colors: ["#b88378", "#b58084", "#a56b6c"], hair: "textured-bun", palette: "warm", intensity: 3,
    targets: ["玫铜金属在眼中央与内侧、外尾深玫棕哑光，金属亮面与哑光边界清楚，不纯古铜金", "中性棕原眉形轻毛流", "裸棕玫颊外上缘柔化，不跨鼻日晒", "棕玫半哑光唇完整填色，眼部金属主导"], liner: "深玫棕贴根线细短翼，细密睫毛留金属中央", light: "玫铜反射限眼中央，颧骨透明窄光", finish: "玫铜金属与深玫棕哑光分区，不是全脸亮片", avoid: ["纯金铜日晒", "全脸金属", "金属实心唇"] },
  { id: "lemon-yellow", name: "柠檬轻彩", english: "LEMON YELLOW", group: "creative", tags: ["柠檬黄", "哑光轻彩", "暖裸唇"], colors: ["#dac568", "#cbad8b", "#ba9270"], hair: "low-pony", palette: "warm",
    targets: ["低饱和柠檬黄哑光活动眼皮、浅卡其外段，必须辨黄而非金色珠光", "中性暖棕轻毛流，原眉峰保持", "淡蜜杏颊小范围横向，不涂黄皮肤", "暖裸杏茶半哑光唇，原唇纹与底色可见"], liner: "深卡其棕细短根线、自然细睫毛", light: "眼中央不金属，内角浅米微光", finish: "哑光柠檬黄眼皮与暖裸唇，区别于金眼影", avoid: ["金铜珠光替代", "黄色肤色", "荧光黄全眼"] },
  { id: "pink-graphic", name: "粉色折线", english: "PINK GRAPHIC", group: "creative", tags: ["粉色实线", "几何留白", "冷粉唇"], colors: ["#dc91b7", "#c694a9", "#b66b94"], hair: "half-up", palette: "cool", intensity: 3,
    targets: ["米灰眼皮留白，冷粉实色上根外段短线与外侧小折线，两线间皮肤留白，不涂大片粉烟熏", "灰棕原形毛流眉不漂白", "浅冷粉颊小范围融肤，不与线条同浓", "冷玫粉半哑光唇明确底色、原唇缘不改"], liner: "冷粉细短实线、黑棕细睫毛，线条不穿眼球或移动眼角", light: "内角透明微光，眼皮主体留白", finish: "冷粉几何折线和皮肤留白同时可见", avoid: ["粉色整眼烟熏", "长翼改变眼角", "全脸粉滤镜"] },
].map((input, index) => expand(input as ExploreInput, index));
