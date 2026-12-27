import type { FaceMetrics } from "./beauty-advice.ts";
import type { MatchContext } from "./makeup-match.ts";
import { makeupTutorialTargets } from "./makeup-tutorial-targets.ts";

export type EyeTechniqueFit = { area: "upper-detail" | "upper-surface" | "lower" | "inner" | "lashes" | "minimal" | "unknown"; label: string; source: string; notes: string[]; ruleBonus: number };
// Technique footprint is authored recipe metadata. Do NOT detect eyelid fold,
// eye depth, ethnicity or real lash density from a landmark/photo.
export function personalEyeTechniqueFit(style: { id?: string }, metrics: FaceMetrics, context: MatchContext = {}): EyeTechniqueFit {
  const technique = makeupTutorialTargets(style.id)?.eyeTechniqueId;
  const area: EyeTechniqueFit["area"] = !technique ? "unknown" : ["lowerSketch", "lowerRidge", "lowerInner", "lowerSmudge", "lowerMascara", "lowerTriangle", "dotted"].includes(technique) ? "lower"
    : ["innerWash", "innerCorner", "innerArc"].includes(technique || "") ? "inner"
    : ["upperMascara", "coloredMascara", "mascara", "lashes"].includes(technique) ? "lashes"
    : ["liner", "horizontalLiner", "puppyLiner", "metallicLiner", "forked", "stacked", "graphic", "halfCut", "crease"].includes(technique) ? "upper-detail"
    : technique === "minimal" ? "minimal" : "upper-surface";
  const labels = { "upper-detail": "上根线条与可见留白", "upper-surface": "活动眼皮的分层空间", lower: "下根或下睫局部范围", inner: "内眼角局部而非整片眼皮", lashes: "实际睫毛而非眼皮面积", minimal: "裸眼留白与细根线", unknown: "未声明技法，按本款原配方" };
  const source = context.eyelid === "limited" ? "你确认睁眼时眼皮露出较少" : context.eyelid === "open" ? "你确认睁眼时眼皮露出较多" : "眼皮空间未补充，不猜测眼皮类型";
  const notes: string[] = [];
  let ruleBonus = 0;
  if (area === "upper-detail") {
    const rootLine = ["liner", "horizontalLiner", "puppyLiner", "metallicLiner", "forked", "stacked"].includes(technique || "");
    // A short, fine root line and a multi-line/cut-crease recipe do not need
    // the same visible workspace. This is authored technique scope, never a
    // diagnosis of an eyelid type from a face/photo.
    const fineRootLine = ["horizontalLiner", "puppyLiner", "metallicLiner"].includes(technique || "");
    if (technique === "puppyLiner") notes.push("红茶棕微垂仅在本人真实外眼角后的短末端，按本人眼宽缩放，先试眼宽约5%的短尾再睁眼核对；这不是固定毫米数，不下移真实眼角，不改平翼、上挑线或实心下垂三角。");
    if (technique === "horizontalLiner") notes.push("本款灰棕短翼沿本人外眼角向外水平短拉，只缩放线宽与长度，不改成上扬猫眼、下垂狗狗线或靠提拉眼角获得方向。");
    notes.push(rootLine ? "沿本人实际上睫根定位，先用短细线；睁眼核对线条与裸肤间隙，不按参考人物毫米数照搬，不抬高眼角或移动褶皱。"
      : technique === "halfCut" ? "半截断按本人活动眼皮前半段与外半段分界安排，保留内侧亮色和外侧深色分区；不把截断边界当成新的双眼皮，不移动褶皱或凭空加深眼窝。"
        : "本款眼窝弧线或几何折线按本人睁眼可见范围保留原有形状与负空间，不一律压到睫毛根变成普通眼线，不移动褶皱或抬高眼角。");
    if (context.eyelid === "limited") { ruleBonus = fineRootLine ? .4 : technique === "liner" ? -.4 : -1.5; notes.push(fineRootLine ? "你确认眼皮露出较少：本款短细根线占用的可见眼皮较少，可先比较这种小范围画法；仍须睁眼检查线尾与褶皱，不保证线条不会被遮挡，不因此加粗。" : rootLine ? "你确认眼皮露出较少：缩窄线宽、缩短外翼，保留本款颜色与负空间；不靠粗线盖满活动眼皮。" : "你确认眼皮露出较少：收窄本款分区或线宽，睁眼核对截断边界及负空间仍可见；不移动原褶皱、不把颜色盖满整片活动眼皮。"); }
    if (context.eyelid === "open") { ruleBonus = fineRootLine ? 0 : .8; notes.push("你确认露出较多：可检查本款分区和线间留白，但不因此加粗、拉长或替换本款形状。"); }
  } else if (area === "upper-surface") {
    notes.push("本款眼影按本人活动眼皮分区，内外段与中央质地区分；不复制参考眼窝深度，不用改眼睛大小获得更大画布。");
    if (technique === "sideSplit") notes.push("本款内铜外藏蓝均在本人活动上眼皮，只接中间窄缝；空间少时缩小两区，不改成上铜下蓝、不删其中一色。");
    if (technique === "fineSpark") notes.push("西柚底色在本人活动上眼皮，细闪仅点中央虹膜上方可见小区；眼皮露出较少时减小点闪范围，不移到内角、下眼皮或眉骨补面积，不用大亮片取代细闪。");
    if (technique === "glossySmoky") notes.push("湿光范围仅在本人活动眼皮中央，炭灰底与哑光外缘仍可辨；不越过褶皱或用银粉、摄影曝光代替透明湿光。");
    if (context.eyelid === "limited") { ruleBonus = technique === "rootGradient" ? .8 : -1; notes.push(technique === "rootGradient" ? "你确认露出较少：本款从睫根向上渐淡，正视镜子找仍可见的窄棕层，外三分之一局部接边；这只是配方施工的规则优先，不代表识别出单眼皮或科学适配率，不新增褶皱。" : "你确认露出较少：先缩小活动眼皮铺色面积，睁眼检查本款颜色与中央质地是否仍可见，不把眼窝画得更高。"); }
    if (context.eyelid === "open") ruleBonus = .8;
    if (technique === "rootGradient") notes.push("深色只在本人上睫根和外三分之一窄层，向上渐淡到米棕，眉下留白；不能照搬参考眼窝高度、用黑翼代替渐层或画新眼皮褶皱。");
  } else if (area === "lower") {
    if (technique === "lowerSketch") notes.push("本人下根外半旁外侧皮肤先试一枚短细棕笔触，约四枚只是参考数量，皮肤范围不够时减少，不画第二条眼缘或假长睫；不用上眼皮露出面积、参考人物睫毛密度或固定毫米数决定笔触数。");
    if (technique === "lowerRidge") notes.push("米杏细光只顺本人原有下睑中央窄凸面，灰棕软影仅顺自然下缘；微笑与放松分别核对，找不到自然落点时不新造卧蚕或下移粗影线。上眼皮露出多少不为这项下睑技法加减分。");
    if (technique === "lowerTriangle") notes.push("灰棕小楔形只在本人外下眼尾皮肤，止于真实眼角附近，下根中央与内半留白；上眼皮外V不能代替此区域，不以移眼角、伪造卧蚕或粗黑满下线获得效果。");
    notes.push("本款重点在下根附近或下睫毛，不占用上眼皮面积；上眼皮露出多少都不为这项技法加减空间分。范围按本人下睫根与眼尾定位，颜色不进入眼球或黏膜。");
    if (technique === "dotted") notes.unshift("本款重点在下根外侧的三枚分离圆点，点距按本人眼尾附近可用皮肤缩放，不因上眼皮露出多少加减空间分，不改成连续粗上眼线。");
    if (technique === "lowerSmudge") notes.push("下根晕染维持窄边和渐细末端，不外扩成眼袋色块；上眼皮仍按原配方留白，不因眼距建议把下根颜色搬到内眼角或上眼皮。");
  } else if (area === "inner") {
    if (technique === "innerWash") notes.push("粉晕在本人内角旁外侧皮肤短接到上眼皮内端；眼距较紧或可用皮肤少时先减小粉色范围，不改本人眼距，不加白色提亮，也不将粉色搬去外眼尾充面积。");
    notes.push(technique === "innerArc"
      ? "本款米白哑光短弧只沿本人内角旁外侧皮肤定位，不从上眼皮面积加减分；不涂泪阜、眼球或黏膜，不拉尖眼头，不将哑光线改成珠光提亮或铺满上眼皮。"
      : "本款内眼角微光按本人实际内角小范围放置，不从上眼皮面积加减分；不拉宽眼头、不新增白色高光、不将局部色彩铺满上眼皮。");
  } else if (area === "lashes") {
    notes.push("睫毛技法沿本人实际毛发执行，不以眼皮露出面积加减分；不据照片推断睫毛数量或可粘贴空间，不凭空加长加密或改变眼睛大小。");
    if (technique === "coloredMascara" || technique === "upperMascara") notes.push("彩色睫毛膏只着色本款明确指定的上睫或下睫与原有根梢，眼皮、眼线和另一排睫毛不能借色；不因为眼皮露出较少改成粗彩色眼线。");
  } else if (area === "minimal") {
    notes.push("保留本款裸眼与短细根线；眼皮露出较多也不自动添加满眼影、浮空线或长翼。");
    if (context.eyelid === "limited") ruleBonus = .8;
  }
  if (context.geometryReliable !== false && Number.isFinite(metrics.eyeSpan) && metrics.eyeSpan > .12 && metrics.eyeSpan < .185 && area === "upper-detail") notes.push("本次眼部横向占比较小，精细线条按本人眼宽缩放；这只改变摆放边界，不扩大眼裂或改动本款色相。");
  // Use only the eye-width-normalised measurement. The old eyeGap / faceWidth
  // proxy is not enough to score a tightly bounded inner-corner recipe.
  const gap = metrics.eyeGapToEyeWidth;
  if (context.geometryReliable !== false && Number.isFinite(gap) && gap! >= .2 && gap! <= 3) {
    if (gap! < .8 && area === "inner") {
      ruleBonus -= .6;
      notes.push("本次眼间距相对本人眼宽较紧：本款内角色块或短弧需要缩小边界，保留两眼内侧自然皮肤；因此增加少量施工提醒，不代表这款不适合，不靠挪动眼角或改眼距获得空间。");
    } else if (gap! > 1.2 && ["forked", "stacked", "horizontalLiner"].includes(technique || "")) {
      ruleBonus -= .6;
      notes.push("本次眼间距相对本人眼宽较宽：本款外翼的长度先收短再核对，分叉或平直的原方向仍保留；因此增加少量施工提醒，不自动添加内眼角提亮，也不把两眼改近。");
    }
  }
  if (area === "unknown") notes.push("没有明确区域技法时不自动给眼皮空间加分；按原配方核对本人位置，不由妆容名称猜测范围。");
  return { area, label: labels[area], source, notes, ruleBonus };
}
