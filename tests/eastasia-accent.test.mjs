import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { registerHooks } from "node:module";
registerHooks({ resolve(specifier,context,nextResolve) { return nextResolve(specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier) ? `${specifier}.ts` : specifier,context); } });
const { EASTASIA_ACCENT_RECIPES } = await import("../lib/makeup-eastasia-accent.ts");
const { MAKEUP_STYLES, DEFAULT_PREFERENCES } = await import("../lib/makeup-catalog.ts");
const { createPersonalizedMakeup } = await import("../lib/personalized-makeup.ts");
const { personalEyeTechniqueFit } = await import("../lib/eye-technique-fit.ts");
const { personalCheekTechniqueFit } = await import("../lib/cheek-technique-fit.ts");
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const { createBeautyAdvice } = await import("../lib/beauty-advice.ts");
const { createTutorialSearchPlans,validTutorialPlan } = await import("../lib/tutorial-plan.ts");
const { rankTutorialVideos } = await import("../lib/video-relevance.ts");
const { techniqueVideosFor } = await import("../lib/technique-videos.ts");
const metrics={faceRatio:1.24,lowerFace:.36,eyeSpacing:.2,eyeSpan:.2,eyeGapToEyeWidth:1,noseWidth:.2,mouthWidth:.36,lipFullness:.1,jawRatio:.75,midfaceSpaceRatio:.11};
const styles=EASTASIA_ACCENT_RECIPES.map(recipe=>MAKEUP_STYLES.find(s=>s.id===recipe.id));
const video=title=>({title,author:"fixture",url:"https://www.youtube.com/watch?v=fixture"});
test("两款独立原图、WebP、实际提示及本人指令保持一致",async()=>{
  const manifest=JSON.parse(await readFile(new URL("../assets/eastasia-accent-generation/prompts.json",import.meta.url),"utf8"));
  assert.equal(manifest.userPhotosUsed,false);assert.equal(manifest.creatorPhotosUsed,false);assert.equal(manifest.specs.length,2);
  for (const [i,style] of styles.entries()) {
    assert.deepEqual(style.visualTargets,EASTASIA_ACCENT_RECIPES[i].targets);
    for(const file of [`assets/eastasia-accent-generation/originals/${style.id}.png`,`public/references/${style.id}.webp`]) { const meta=await sharp(await readFile(new URL(`../${file}`,import.meta.url))).metadata();assert.equal(meta.width,1024);assert.equal(meta.height,1536); }
    const prompt=createChatGPTMakeupPlan({style,preferences:DEFAULT_PREFERENCES,includeHair:true,hairReference:true}).prompt;
    for(const target of style.visualTargets) assert.ok(prompt.includes(target));
    assert.doesNotMatch(prompt,/fictional|East Asian|age 28|age 35/);
  }
});
test("七轮廓三面颊三眼皮空间保持区域目标，局部眼妆不借上眼皮空间分",()=>{
  for(const style of styles) for(const shape of ["round","square","oval","long","heart","diamond","pear"]) for(const fullness of ["full","balanced","lean"]) for(const eyelid of ["limited","open","unknown"]) {
    const plan=createPersonalizedMakeup(style,metrics,shape,fullness,{eyelid});
    assert.deepEqual(plan.regions.map(r=>r.target),style.visualTargets);
    assert.equal(personalEyeTechniqueFit(style,metrics,{eyelid}).ruleBonus,0);
  }
});
test("手绘下睫可减少笔触，内角粉晕不改眼距或借白银提亮",()=>{
  const lower=createPersonalizedMakeup(styles[0],metrics).regions[0].placement;
  const inner=createPersonalizedMakeup(styles[1],metrics).regions[0].placement;
  assert.match(lower,/参考图数量不是本人硬性数量/);assert.match(lower,/皮肤不足时先减少/);
  assert.match(inner,/不移动眼角或扩眼距/);assert.match(inner,/不加白银提亮/);
});
test("眼颊间隔只控制色区留白，受限或张口不按静态比例收窄",()=>{
  const compact=personalCheekTechniqueFit(styles[0],metrics,{},"round","full");assert.match(compact.placement,/较紧凑.*缩小腮红/);assert.equal(compact.ruleBonus,0);
  const limited=personalCheekTechniqueFit(styles[0],metrics,{geometryReliable:false});assert.doesNotMatch(limited.placement,/本次可测.*紧凑/);
  const smiling=personalCheekTechniqueFit(styles[1],{...metrics,mouthOpenRatio:.2},{},"square","lean");assert.match(smiling.placement,/张口／微笑/);assert.match(smiling.placement,/不往原面颊凹陷加深色/);
  assert.match(compact.placement,/杏玫柔缎腮红/);assert.doesNotMatch(compact.placement,/冷玫/);
  assert.match(smiling.placement,/冷玫缎光腮红/);assert.doesNotMatch(smiling.placement,/杏玫/);
});
test("短半扎图、指令与文字教程一致，手选其他预设优先",()=>{
  const native=createChatGPTMakeupPlan({style:styles[0],preferences:DEFAULT_PREFERENCES,includeHair:true,hairReference:true});
  assert.match(native.hairDetails.join("；"),/下颌至颈部.*短发/);assert.match(native.hairDetails.join("；"),/上半区.*后收/);
  const manual=createChatGPTMakeupPlan({style:styles[0],preferences:DEFAULT_PREFERENCES,includeHair:true,hairDirection:"松弛低马尾",hairPresetId:"low-pony",hairReference:false});assert.doesNotMatch(manual.hairDetails.join("；"),/波波短发/);
  const advice=createBeautyAdvice(metrics,styles[0],"starter","round","full",true,{});
  assert.match(advice.topics[1].practice.map(p=>p.action).join("；"),/下半波波短发.*末端轻内弯/);
});
test("整妆核对各自眼技法和独立唇区，假下睫毛膏与银色眼头不通过",()=>{
  for(const style of styles) assert.ok(createTutorialSearchPlans(style).every(validTutorialPlan));
  const whole=createTutorialSearchPlans(styles[0])[0].scopes[0];
  assert.equal(rankTutorialVideos([video("棕色手绘下睫全妆教程，桃粉哑光唇")],whole.query,whole).length,1);
  for(const title of ["棕色手绘下睫眼妆教程","棕色下睫毛膏全妆，桃粉哑光唇","棕色手绘下睫全妆，桃粉亮泽唇"]) assert.equal(rankTutorialVideos([video(title)],whole.query,whole).length,0,title);
  const pink=createTutorialSearchPlans(styles[1])[0].scopes[0];assert.equal(rankTutorialVideos([video("粉色眼头内角粉色全妆教程，玫棕缎光唇")],pink.query,pink).length,1);
  assert.equal(rankTutorialVideos([video("白色内角提亮全妆，粉色眼影，玫棕缎光唇")],pink.query,pink).length,0);
});
test("短半扎打理不能用长半扎或单短发标题补数",()=>{
  assert.equal(techniqueVideosFor(styles[0].id,"hair-technique","half-up").length,0);
  const scope=createTutorialSearchPlans(styles[0])[1].scopes[1];
  assert.equal(rankTutorialVideos([video("short bob half up half down inward ends hair styling tutorial")],scope.query,scope).length,1);
  for(const title of ["long curls half up half down hair tutorial","short bob hair styling tutorial","short bob half up half down hair tutorial"]) assert.equal(rankTutorialVideos([video(title)],scope.query,scope).length,0,title);
});
test("局部图文和视频明确区分，不填入整妆；文字步骤有工具动作边界自查",()=>{
  assert.equal(techniqueVideosFor(styles[0].id,"eyes")[0].mediaType,"article");
  assert.equal(techniqueVideosFor(styles[1].id,"eyes")[0].reviewLevel,"text");
  for(const style of styles) {
    assert.equal(techniqueVideosFor(style.id,"whole").length,0);
    const advice=createBeautyAdvice(metrics,style,"starter","oval","balanced",true,{});
    assert.equal(advice.topics[0].practice.length,8);
    for(const topic of advice.topics) for(const step of topic.practice) for(const field of ["tools","action","boundary","check"]) assert.ok(step[field].length>5);
  }
});
