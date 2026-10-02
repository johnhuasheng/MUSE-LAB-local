import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { registerHooks } from "node:module";
registerHooks({ resolve(specifier,context,nextResolve) { return nextResolve(specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier) ? `${specifier}.ts` : specifier,context); } });
const { EASTASIA_FINISH_RECIPES } = await import("../lib/makeup-eastasia-finish.ts");
const { MAKEUP_STYLES, DEFAULT_PREFERENCES } = await import("../lib/makeup-catalog.ts");
const { createPersonalizedMakeup } = await import("../lib/personalized-makeup.ts");
const { personalLipTechniqueFit } = await import("../lib/lip-technique-fit.ts");
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const { createBeautyAdvice } = await import("../lib/beauty-advice.ts");
const { createTutorialSearchPlans,validTutorialPlan } = await import("../lib/tutorial-plan.ts");
const { rankTutorialVideos } = await import("../lib/video-relevance.ts");
const { techniqueVideosFor, techniqueSourceLabel } = await import("../lib/technique-videos.ts");
const metrics={faceRatio:1.24,lowerFace:.36,eyeSpacing:.2,eyeSpan:.2,eyeGapToEyeWidth:1,noseWidth:.2,mouthWidth:.36,lipFullness:.3,jawRatio:.75,midfaceSpaceRatio:.11,mouthOpenRatio:.01,lowerLipSurfaceRatio:.07};
const styles=EASTASIA_FINISH_RECIPES.map(recipe=>MAKEUP_STYLES.find(s=>s.id===recipe.id));
const video=title=>({title,author:"Synthetic fixture - not actual footage",url:"https://www.youtube.com/watch?v=fixture"});

test("两款局部质地有独立原图和WebP、实际提示且不移植身份",async()=>{
  const manifest=JSON.parse(await readFile(new URL("../assets/eastasia-finish-generation/prompts.json",import.meta.url),"utf8"));
  assert.equal(manifest.userPhotosUsed,false);assert.equal(manifest.creatorPhotosUsed,false);
  for (const [i,style] of styles.entries()) {
    assert.deepEqual(style.visualTargets,EASTASIA_FINISH_RECIPES[i].targets);
    for(const file of [`assets/eastasia-finish-generation/originals/${style.id}.png`,`public/references/${style.id}.webp`]) { const meta=await sharp(await readFile(new URL(`../${file}`,import.meta.url))).metadata();assert.equal(meta.width,1024);assert.equal(meta.height,1536); }
    const prompt=createChatGPTMakeupPlan({style,preferences:DEFAULT_PREFERENCES,includeHair:true,hairReference:true}).prompt;
    for(const target of style.visualTargets) assert.ok(prompt.includes(target));
    assert.doesNotMatch(prompt,/fictional|East Asian|age 31|age 39/);
  }
});
test("七轮廓三面颊三眼皮空间均保留本款四区、主体发型和独立颊色",()=>{
  for(const style of styles) for(const shape of ["round","square","oval","long","heart","diamond","pear"]) for(const fullness of ["full","balanced","lean"]) for(const eyelid of ["limited","open","unknown"]) {
    const plan=createPersonalizedMakeup(style,metrics,shape,fullness,{eyelid});
    assert.deepEqual(plan.regions.map(r=>r.target),style.visualTargets);
    assert.equal(plan.hairFit.presetId,style.hairPreset);
    assert.match(plan.regions[2].placement,style.id===styles[0].id ? /蜜桃柔缎/ : /玫米柔哑/);
    assert.match(plan.regions[2].placement,/不向内角、鼻梁或下眼皮/);
  }
});
test("下唇局部薄光单独用可见下唇测量，窄空间不扩唇也不加减适配分",()=>{
  const fit=personalLipTechniqueFit(styles[1],metrics);
  assert.equal(fit.area,"local-finish");assert.equal(fit.workspace,"narrow");assert.equal(fit.ruleBonus,0);
  assert.match(fit.notes.join("；"),/7.0%/);assert.match(fit.notes.join("；"),/不为反光加厚唇体/);
  assert.equal(personalLipTechniqueFit(styles[1],{...metrics,lowerLipSurfaceRatio:.12}).workspace,"available");
  assert.equal(personalLipTechniqueFit(styles[1],{...metrics,lowerLipSurfaceRatio:undefined}).workspace,"unknown");
  assert.equal(personalLipTechniqueFit(styles[1],{...metrics,lowerLipSurfaceRatio:NaN}).workspace,"unknown");
});
test("表情或照片受限不使用静态下唇面积，未知不能借总唇高度",()=>{
  assert.equal(personalLipTechniqueFit(styles[1],{...metrics,mouthOpenRatio:.2}).workspace,"expression-limited");
  const limited=personalLipTechniqueFit(styles[1],metrics,{geometryReliable:false});assert.equal(limited.workspace,"unknown");assert.doesNotMatch(limited.notes.join("；"),/7.0%/);
  const unknown=personalLipTechniqueFit(styles[1],{...metrics,lowerLipSurfaceRatio:undefined});assert.match(unknown.notes.join("；"),/不借用上下唇总高度/);
});
test("细闪和下唇薄光有精确动作，图文教程不改为满眼金属或满唇亮泽",()=>{
  const a=createBeautyAdvice(metrics,styles[0],"starter","round","lean",true,{});
  assert.match(a.topics[0].practice[3].action,/仅点中央虹膜上方/);
  assert.match(a.topics[1].practice.map(s=>s.action).join("；"),/分离束感.*主体顺披至肩/);
  const b=createBeautyAdvice(metrics,styles[1],"starter","square","full",true,{});
  assert.match(b.topics[0].practice.find(s=>s.region==="lips").action,/第一步.*第二步.*第三步/);
  assert.match(b.topics[0].practice.find(s=>s.region==="lips").action,/上唇和下唇外缘保持柔哑/);
  for(const topic of [...a.topics,...b.topics]) for(const step of topic.practice) for(const field of ["tools","action","boundary","check"]) assert.ok(step[field].length>5);
});
test("严格整妆检索检查局部技法和唇区，普通水光唇或满眼闪不补数",()=>{
  for(const style of styles) assert.ok(createTutorialSearchPlans(style,"round","","full","starter").every(validTutorialPlan));
  const whole=createTutorialSearchPlans(styles[0])[0].scopes[0];
  assert.equal(rankTutorialVideos([video("西柚粉珊瑚 上眼皮中央细闪 眼妆 西柚粉珊瑚水光唇 全妆教程")],whole.query,whole).length,1);
  assert.equal(rankTutorialVideos([video("西柚粉珊瑚 上眼皮中央细闪 眼妆 奶茶哑光唇 全妆教程")],whole.query,whole).length,0);
  assert.equal(rankTutorialVideos([video("西柚粉珊瑚 上眼皮中央细闪 满眼金属 眼妆 西柚水光唇 全妆教程")],whole.query,whole).length,0);
  const lip=createTutorialSearchPlans(styles[1])[0].scopes.find(s=>s.id==="lips");
  assert.equal(rankTutorialVideos([video("暖玫 下唇中央薄光 上唇哑光 唇妆教程")],lip.query,lip).length,1);
  assert.equal(rankTutorialVideos([video("暖玫 下唇中央薄光 唇妆教程")],lip.query,lip).length,0);
  assert.equal(rankTutorialVideos([video("暖玫 水光唇 上唇哑光 唇妆教程")],lip.query,lip).length,0);
});
test("肩长细束刘海和内弯检索不接受长层次或厚齐刘海",()=>{
  const scope=createTutorialSearchPlans(styles[0])[1].scopes[1];
  assert.equal(rankTutorialVideos([video("shoulder length airy separated fringe inward ends hair styling tutorial")],scope.query,scope).length,1);
  for(const title of ["long layers hair styling tutorial","shoulder length blunt thick bangs inward ends styling tutorial","shoulder length airy separated fringe styling tutorial"]) assert.equal(rankTutorialVideos([video(title)],scope.query,scope).length,0);
  assert.equal(techniqueVideosFor(styles[0].id,"hair-technique","natural-layers").length,0);
});
test("来源按真实平台标注、核对层级和差异，局部不能充当对应整妆",()=>{
  const eye=techniqueVideosFor(styles[0].id,"eyes")[0];assert.equal(techniqueSourceLabel(eye),"哔哩哔哩 · 视频");assert.match(eye.evidence,/412.*未观看/);
  const lip=techniqueVideosFor(styles[1].id,"lips")[0];assert.match(lip.evidence,/官网文字步骤/);assert.match(lip.mismatch,/整体唇光/);
  assert.equal(techniqueVideosFor(styles[0].id,"whole").length,0);assert.equal(techniqueVideosFor(styles[1].id,"whole").length,0);
});
test("图库默认折叠更多筛选，摘要显示已用分组和排序，不触发选妆",async()=>{
  const app=await readFile(new URL("../app/beauty-lab.tsx",import.meta.url),"utf8");
  const more=app.split('<details className="catalog-more-filters">')[1].split('</details>')[0];
  assert.match(more,/catalogGroup.*catalogSort/s);assert.match(more,/aria-label="妆容浏览顺序"/);assert.match(more,/aria-label="妆容分类"/);assert.doesNotMatch(more,/chooseStyle|approve|prepare/);
  assert.doesNotMatch(app,/<details className="catalog-more-filters" open/);assert.match(app,/参考照片肤色深浅分类/);
});
