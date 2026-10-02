import type { FaceMetrics } from "./beauty-advice.ts";
import { combineFaceFit, type FaceFullnessChoice } from "./face-fullness-fit.ts";
import type { FaceShapeId } from "./face-shape-fit.ts";
import { matchPlacementNotes, type MatchContext } from "./makeup-match.ts";
import { getMakeupVisualTargets, type MakeupVisualRecipe } from "./makeup-visual-targets.ts";
import type { MakeupDetail } from "./makeup-trends.ts";
import { makeupTutorialTargets } from "./makeup-tutorial-targets.ts";
import { eyeSpacingEvidence, featurePlacementNotes } from "./face-geometry.ts";
import { personalHairFit } from "./hair-placement-fit.ts";
import { personalEyeTechniqueFit } from "./eye-technique-fit.ts";
import { personalLipTechniqueFit } from "./lip-technique-fit.ts";
import { personalCheekTechniqueFit } from "./cheek-technique-fit.ts";

export type PersonalizableMakeup = MakeupVisualRecipe & {
  name: string; steps: string[]; advancedSteps?: string[]; detail?: MakeupDetail; hairPreset?: string;
};

export function createPersonalizedMakeup(
  style: PersonalizableMakeup, metrics: FaceMetrics, faceShape?: FaceShapeId | null,
  fullness: FaceFullnessChoice = "unspecified", context: MatchContext = {},
  level: "starter" | "advanced" = "starter",
) {
  const fit = combineFaceFit(faceShape, fullness);
  const reliable = context.geometryReliable !== false;
  const contourReliable = reliable && context.contourReliable !== false;
  const eyeFit = personalEyeTechniqueFit(style, metrics, context);
  const lipFit = personalLipTechniqueFit(style, metrics, context);
  const cheekFit = personalCheekTechniqueFit(style, metrics, context, faceShape, fullness);
  let eyePlacement = context.eyelid === "limited"
    ? "按你确认的睁眼可见空间定位：根线先窄后加，折线放在睁眼可见处；保留本款色相与质地，不扩大眼睛或修改眼皮结构"
    : context.eyelid === "open"
      ? "按你确认的睁眼可见空间分层，沿本人活动眼皮与眼窝安排，不复制参考模特的眼窝深度或改变眼形"
      : eyeSpacingEvidence(metrics, reliable).direction === "wide"
        ? "本次横向留白可先比较短眼尾；原有眼间距不变，提亮只按本款眼妆质地局部处理，不自动加白色高光"
        : "沿本人实际活动眼皮与睫毛根摆放，线条粗细从本人睁眼可见空间试起；不改变眼裂、眼睛大小或眼距";
  const eyeTechnique = makeupTutorialTargets(style.id)?.eyeTechniqueId;
  if (eyeTechnique === "fineSpark") eyePlacement = "西柚粉珊瑚薄铺本人活动上眼皮，细闪只点中央虹膜上方的可见小区；先睁眼核对再轻按补色，空间较少时收窄中央闪区，不照搬固定毫米数。内角与最外三分之一不加闪，下眼皮裸肤；不把闪移到眼头、下睑或眉骨，不用大金属片补面积，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "lowerSketch") eyePlacement = "按本人真实下睫根外半旁外侧皮肤起笔，细棕笔触短、分离、向外下渐细；约四枚是参考图数量不是本人硬性数量，皮肤不足时先减少笔触，保持笔触间皮肤。内半留白，正视核对与原眼缘相接但不另画新眼缘，不复制模特睫毛密度，不进入黏膜，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "innerWash") eyePlacement = "粉色细缎光按本人内角旁的外侧皮肤小范围落色，向上眼皮最内端短接；可用皮肤较少时先减小色块，眼距紧时仍保持两眼之间自然皮肤留白，不移动眼角或扩眼距。其余上眼皮裸米、外半留白，下眼皮裸肤，不加白银提亮替代粉色，不涂泪阜或黏膜，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "lowerRidge") eyePlacement = "米杏细缎光沿本人原有下睑中央窄凸面，灰棕极浅软影顺自然下缘，两端在内外眼角前渐淡；微笑与放松分别找自然落点，没有明确凸面时只保留少量局部光，不新画影线或卧蚕。上眼皮仍裸米，不据眼皮空间改变下睑范围，不进黏膜，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "rootGradient") eyePlacement = "沿本人上睫根与外三分之一小范围先落可可柔棕，向上渐淡至米棕；正视镜子按本人睁眼可见范围接边，眉下保持皮肤留白，不用参考眼窝深度或固定毫米数。" + (context.eyelid === "limited" ? "你确认露出较少：保留一层睁眼仍可见的窄棕层，不为露色上移褶皱或加粗黑线；" : "") + "下根只按本款外三分之一浅米棕，不新画褶皱、截断或大翼，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "lowerTriangle") eyePlacement = "灰棕柔哑光只沿本人外下眼尾皮肤小范围铺成软楔形，贴外侧下睫根、下缘渐淡，止于真实眼角附近；下根中央和内半留白，上眼皮仍是裸米和细灰棕根线。上眼皮露出多少不改变本款下眼尾重点，不进黏膜，不改成上眼皮外V、满下烟熏，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "minimal") eyePlacement = "本人实际活动眼皮保持本款裸肤留白，细根线与自然睫按原配方；眼皮露出较多也不自动增加分层眼影，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "puppyLiner") eyePlacement = "红茶棕窄线沿本人上睫根中外段分短段连接，真实外眼角之后短伸，只有末端轻微向下并渐细；下根自然，上眼皮裸米留白。" + (context.eyelid === "limited" ? "你确认露出较少：收窄根线、缩短微垂尾，睁眼检查仍有裸肤留白；" : "") + "不下移真实眼角，不用平翼、上挑长翼或实心下垂三角代替，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "horizontalLiner") eyePlacement = "灰棕细根线沿本人上睫根中外段分短段连接，真实外眼角之后水平短拉，末端渐细；不改变本人眼角坐标，不改成上扬或下垂方向。" + (context.eyelid === "limited" ? "你确认露出较少，收窄根线与缩短平翼，睁眼检查灰米裸眼留白；" : "") + "不扩大眼睛或修改眼皮结构";
  if (style.id === "peach-underlash-satin") eyePlacement = "杏桃缎光只按本人下睫根旁皮肤中外三分之二窄铺，外段渐细、下边缘柔化，保留眼下皮肤留白；上眼皮仍是裸米哑光和细棕根线，不借杏桃色，不进入黏膜、不染睫毛。上眼皮露出多少不改变本款下根重点，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "innerArc") eyePlacement = "按本人内眼角旁外侧皮肤的自然弧度安排小米白哑光短弧，分短段落线并留住裸肤边界；不复制参考坐标，不延伸入泪阜、黏膜或眼球，不向内拉尖真实眼头，不把米白哑光改成珠光提亮。上眼皮保持灰米裸肤和细棕根线，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "sideSplit") eyePlacement = "在本人活动上眼皮内半段定位铜缎光、外半段定位藏蓝哑光，中间窄接缝沿实际皮肤柔化；下根保持棕色，不照搬参考的眼窝深度，不改成上下分色。" + (context.eyelid === "limited" ? "你确认露出较少：同时缩小内外两区，睁眼检查两色仍可辨，不抬高原褶皱；" : "") + "不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "forked") eyePlacement = "沿本人上下睫根外段各画一枚短墨黑翼，两枚线之间保留可见原皮肤小楔形；线距按本人眼尾可用范围缩放，不复制模特毫米数或向外改造眼角。" + (context.eyelid === "limited" ? "你确认上眼皮露出较少，缩窄上根线、缩短两翼，睁眼检查间隙，不移动褶皱；" : "") + "不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "lowerInner") eyePlacement = "银底灰粉反光仅放在本人下睫根内三分之一和下内角小范围，窄边止于瞳孔中央之前，不进眼球或黏膜；上眼皮仍留白，不画成白色下眼袋，不用曝光代替局部妆光。" + (context.eyelid === "limited" ? "你确认上眼皮露出较少，本款下内根重点不因此变成粗上眼线；" : "") + "不扩大眼睛或修改眼皮结构";
  if (style.id === "caramel-inner-glow") eyePlacement = "焦糖金缎光只按本人实际内眼角小范围定位，止于虹膜内缘之前，其余棕色眼皮留白；不画成整片金色眼皮、不拉宽眼头，不改变眼距，不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "split") eyePlacement = "沿本人活动眼皮放琥珀铜金，下睫根外侧三分之二放窄梅紫，两区分开，颜色不得借到另一眼区；下线按本人眼尾范围柔化，不进黏膜。" + (context.eyelid === "limited" ? "你确认上眼皮露出较少，收窄上金色范围并睁眼核对，不加高眼窝或移动褶皱；" : "") + "不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "stacked") eyePlacement = "在本人上根外半段可用空间内画短蓝翼，再沿蓝线上缘紧贴更细白线；蓝下白上相接但不混色，两层合计宽度不得盖满睁眼可见眼皮。" + (context.eyelid === "limited" ? "你确认眼皮露出较少，缩窄两层并缩短翼，睁眼核对两色，不浮到眼窝或加粗来补偿；" : "") + "不改变眼角坐标或拉长眼形";
  if (eyeTechnique === "lowerMascara") eyePlacement = "赭红仅着色本人实际下睫毛，上睫棕黑保持；按真实下睫数量、长度与间隔逐根分开，外段略清楚，不凭空增加长密假下睫、不把颜色涂在下眼皮或黏膜。" + (context.eyelid === "limited" ? "你确认上眼皮露出较少，主重点在下睫，不因此改成粗上眼线；" : "") + "不修改眼周结构";
  if (eyeTechnique === "glossySmoky") eyePlacement = "先核对本人睁眼可见的活动眼皮：透明湿光只放在中央、底下炭灰仍可见；外眼窝柔哑光保留，不用银粉或改变摄影光代替湿光，不把光泽铺到眉骨与眼下。" + (context.eyelid === "limited" ? "你确认眼皮露出较少，先缩小湿光区域并核对睁眼反射；" : "") + "不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "dotted") eyePlacement = "按本人下睫毛根外半段的外侧皮肤安排每眼三枚分离赤陶小圆点，外点略小；点距和大小按本人眼尾可用范围缩放，不复制模特坐标，不落入眼球或黏膜、不延伸到面颊画成雀斑。" + (context.eyelid === "limited" ? "你确认上眼皮露出较少，但本款点线位于下根旁，不因此改成粗上眼线；" : "") + "不扩大眼睛或修改眼皮结构";
  if (eyeTechnique === "stacked" || eyeTechnique === "lowerMascara") eyePlacement += "；不扩大眼睛或修改眼皮结构";
  const featureNotes = featurePlacementNotes(metrics, reliable);
  if (featureNotes[0]?.startsWith("眼间距")) eyePlacement += `；${featureNotes[0]}`;
  eyePlacement += `；${eyeFit.notes.join("；")}`;
  let cheekPlacement = fit?.blush || (!reliable
    ? "本次比例证据受限，先沿本人实际颧骨比较本款布局，不自动套用圆脸、长脸或方脸修饰"
    : !contourReliable
      ? "自动轮廓尚未确定，先沿本人实际颧骨比较本款原有走向，不自动套用相邻候选的专属布局；无需先选脸型即可试妆，判断不对时再校正"
    : metrics.faceRatio < 1.16
      ? "可先比较颧骨中段向耳前斜上收束的摆放，保留真实面颊与下颌，不以瘦脸代替腮红位置变化"
      : metrics.faceRatio > 1.27
        ? "可先比较颧骨中段横向展开的摆放，保留真实脸长，不把全部色块向太阳穴拉高"
        : "沿本人颧骨比较本款原有走向，先在镜子中核对正面与侧面边界，不复制参考人物的脸型");
  if (style.id === "peach-rose-dual-blush") cheekPlacement += "；本款必须保留杏内玫外两个色区：本人颧骨中内段杏桃、外侧上缘灰玫，按以上走向缩放两区面积并柔化接边，不混成单色、不跨鼻梁，不以改变面颊体积代替位置调整";
  if (cheekFit.placement) cheekPlacement = [cheekFit.placement, ...cheekFit.notes.filter(note => !cheekFit.placement!.includes(note))].join("；");
  const regions = getMakeupVisualTargets(style).map((item, index) => ({
    ...item,
    id: ["eyes", "brows", "cheeks", "lips"][index],
    placement: [eyePlacement, "眉色按本款，毛流沿本人原眉峰、眉尾与眉骨，不移动眉毛位置", cheekPlacement, "沿本人原唇峰与唇缘完成本款着色与质地，不扩唇、不把缎光、雾面和透明唇油互相替代；" + lipFit.notes.join("；") + (featureNotes.find(note => note.includes("张口／微笑")) ? `；${featureNotes.find(note => note.includes("张口／微笑"))}` : "")][index],
  }));
  const selectedSteps = level === "advanced" ? style.advancedSteps || style.steps : style.steps;
  const hasRegionalRecipe = Boolean(style.id || style.visualTargets);
  const details = level === "advanced" ? style.detail ? [style.detail.linerLash, style.detail.highlight, style.detail.finish] : selectedSteps.slice(1).filter(step => !regions.some(region => region.target === step)) : [];
  const steps = hasRegionalRecipe ? [
    style.detail?.base || selectedSteps[0] || "按需遮瑕并保留原肤色与皮肤纹理",
    ...regions.map(item => item.target),
    ...details,
    "以上本款配色与质地保持；以下本人摆放位置优先于参考中原有走向，不复制参考模特的五官坐标",
    cheekPlacement, eyePlacement, ...lipFit.notes, ...featureNotes.filter(note => !note.startsWith("眼间距")),
  ] : [...selectedSteps, cheekPlacement, eyePlacement, ...featureNotes.filter(note => !note.startsWith("眼间距"))];
  return {
    title: `${style.name} · 本人位置适配`, regions, steps, hairFit: personalHairFit(style, faceShape, fullness), eyeFit, lipFit, cheekFit,
    preferenceNotes: matchPlacementNotes(context, eyeFit),
    boundary: "参考图提供本款配色与质地，轮廓和面颊只调整摆放位置。保留本人五官、骨相与面颊体积；这些是可比较的建议，不是已验证的最佳妆容。出图工作室里的手动选择和自选参考优先。",
  };
}
