import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { EASTASIA_EXPANDED_RECIPES } from "../lib/makeup-eastasia-expanded.ts";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles } from "../lib/makeup-catalog.ts";
import { createPersonalizedMakeup } from "../lib/personalized-makeup.ts";
import { personalLipTechniqueFit } from "../lib/lip-technique-fit.ts";
import { additionalMatchEvidence } from "../lib/makeup-match.ts";
import { createBeautyAdvice } from "../lib/beauty-advice.ts";
import { createTutorialSearchPlans, validTutorialPlan } from "../lib/tutorial-plan.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";
import { techniqueVideosFor } from "../lib/technique-videos.ts";
import { HAIR_PRESETS } from "../lib/look-details.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const metrics = { faceRatio: 1.2, lowerFace: .36, eyeSpacing: .21, eyeSpan: .17, eyeGapToEyeWidth: 1.02, noseWidth: .2, mouthWidth: .36, lipFullness: .14, mouthOpenRatio: .03, jawRatio: .75 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);

test("两款独立原创参考保留1024×1536源图、完整实际提示与不合格尝试，不借旧图", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/eastasia-expanded-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.userPhotosUsed, false); assert.equal(manifest.fictionalAdultsOnly, true);
  assert.equal(manifest.styles.length, 2); assert.equal(new Set(manifest.styles.map(item => item.generatedPath)).size, 2);
  for (const recipe of EASTASIA_EXPANDED_RECIPES) {
    const item = style(recipe.id), saved = manifest.styles.find(entry => entry.id === recipe.id);
    assert.equal(item.collection, "eastasia"); assert.deepEqual(item.visualTargets, recipe.targets);
    assert.ok(saved.prompt.length > 900); assert.match(saved.prompt, /fictional/i);
    for (const [folder, ext] of [["assets/eastasia-expanded-generation/originals", "png"], ["public/references", "webp"]]) {
      const meta = await sharp(await readFile(new URL(`../${folder}/${recipe.id}.${ext}`, import.meta.url))).metadata();
      assert.equal(meta.width, 1024); assert.equal(meta.height, 1536);
    }
    for (const [index] of saved.attempts.entries()) assert.ok((await readFile(new URL(`../assets/eastasia-expanded-generation/attempts/${recipe.id}-${index + 1}.png`, import.meta.url))).length > 0);
  }
});
test("七轮廓×三面颊×三眼皮空间共用四区配方、本款发型与可复算规则，不以模特长相匹配", () => {
  for (const recipe of EASTASIA_EXPANDED_RECIPES) for (const shape of ["round", "square", "oval", "long", "heart", "diamond", "pear"]) for (const fullness of ["full", "balanced", "lean"]) for (const eyelid of ["limited", "open", "unknown"]) {
    const item = style(recipe.id), plan = createPersonalizedMakeup(item, metrics, shape, fullness, { eyelid });
    assert.deepEqual(plan.regions.map(region => region.target), recipe.targets); assert.equal(plan.hairFit.presetId, recipe.hair);
    const prompt = createChatGPTMakeupPlan({ style: item, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考", placementSteps: [...plan.steps, ...plan.preferenceNotes] }).prompt;
    for (const target of recipe.targets) assert.ok(prompt.includes(target));
    for (const note of plan.lipFit.notes) assert.ok(prompt.includes(note));
    for (const note of HAIR_PRESETS[recipe.hair].details) assert.ok(prompt.includes(note));
    assert.ok(!prompt.includes(recipe.subject)); assert.doesNotMatch(prompt, /East Asian|age 3[24]/);
    const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, [item], shape, fullness, { eyelid })[0];
    assert.ok(Math.abs(ranked.contributions.reduce((sum, part) => sum + part.value, 0) - ranked.ruleScore) < .000001);
  }
});
test("短微垂线按眼宽缩放且有独立方向动作，裸眼/上根线的偏好末尾不添加眼窝分层", () => {
  for (const eyelid of ["limited", "open"]) {
    const plan = createPersonalizedMakeup(style("tea-puppy-wing"), metrics, "round", "full", { eyelid });
    assert.match(plan.regions[0].placement, /真实外眼角之后短伸.*末端轻微向下/);
    assert.match(plan.regions[0].placement, /眼宽.*5%.*不下移真实眼角/);
    assert.doesNotMatch(plan.preferenceNotes.join("；"), /分层眼影沿本人实际眼窝定位/);
    const bare = createPersonalizedMakeup(style("mauve-reverse-ombre"), metrics, "oval", "lean", { eyelid });
    assert.match(bare.regions[0].placement, /裸肤留白.*不自动增加分层眼影/);
    const advice = createBeautyAdvice(metrics, style("tea-puppy-wing"), "starter", "round", "full", true, { eyelid });
    assert.match(advice.topics[0].practice[2].action, /5%.*轻微向下.*红茶棕/);
    assert.match(advice.topics[0].practice[2].boundary, /不变平翼、猫眼或实心下垂三角/);
  }
});
test("闭口可见唇面小只提醒双区收窄，不扩唇；较大也不主动加深或加厚", () => {
  const item = style("mauve-reverse-ombre");
  const small = personalLipTechniqueFit(item, metrics);
  assert.equal(small.workspace, "narrow"); assert.equal(small.ruleBonus, -.8); assert.match(small.notes.join("；"), /两区需收窄.*不把唇缘画到皮肤上/);
  const bigger = personalLipTechniqueFit(item, { ...metrics, lipFullness: .28 });
  assert.equal(bigger.workspace, "available"); assert.equal(bigger.ruleBonus, 0); assert.match(bigger.notes.join("；"), /不自动加深、加亮或加厚/);
  assert.equal(personalLipTechniqueFit(style("tea-puppy-wing"), metrics).ruleBonus, 0);
});
test("张口、未知与不可靠测量不把动态唇厚当静态唇形、不为双调分区加减分", () => {
  for (const [patch, context, workspace] of [[{ mouthOpenRatio: .2 }, {}, "expression-limited"], [{ mouthOpenRatio: undefined }, {}, "unknown"], [{ lipFullness: NaN }, {}, "unknown"], [{ mouthOpenRatio: -.1 }, {}, "unknown"], [{}, { geometryReliable: false }, "unknown"]]) {
    const fit = personalLipTechniqueFit(style("mauve-reverse-ombre"), { ...metrics, ...patch }, context);
    assert.equal(fit.workspace, workspace); assert.equal(fit.ruleBonus, 0); assert.doesNotMatch(fit.notes.join("；"), /纵横比约/);
  }
});
test("嘴宽加分与双调空间提醒是分开的规则，张口时两者均不使用静态几何", () => {
  const item = style("mauve-reverse-ombre"), closed = additionalMatchEvidence(item, { ...metrics, mouthWidth: .4 }, {});
  const open = additionalMatchEvidence(item, { ...metrics, mouthWidth: .4, mouthOpenRatio: .2 }, {});
  // .5 static-width opportunity minus .8 narrow-band execution reminder.
  assert.ok(Math.abs(closed.score - open.score - (.5 - .8)) < .000001);
  assert.ok(closed.cautions.some(note => note.includes("两区需收窄")));
  assert.ok(open.cautions.some(note => note.includes("不把此时嘴宽")));
  assert.ok(!open.cautions.some(note => note.includes("两区需收窄")));
});
test("推荐提醒、卡片方案、本人出图和文字步骤保留完全相同的唇部分区限制", () => {
  const item = style("mauve-reverse-ombre"), plan = createPersonalizedMakeup(item, metrics, "long", "lean");
  const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, [item], "long", "lean")[0];
  const advice = createBeautyAdvice(metrics, item, "starter", "long", "lean");
  for (const note of plan.lipFit.notes) {
    assert.ok(ranked.cautions.includes(note)); assert.ok(plan.regions[3].placement.includes(note)); assert.ok(plan.steps.includes(note));
    assert.ok(JSON.stringify(advice.topics[0].practice).includes(note));
  }
  const lip = advice.topics[0].practice.find(step => step.region === "lips");
  assert.match(lip.action, /第一步.*深雾玫.*第二步.*浅灰玫.*第三步.*外深、内浅/);
  assert.match(lip.action, /不反转为深唇心咬唇/);
});
test("双调唇检索同时要求两色、方向、缎光与部位，歧义reverse名称与相反方向不能入选", () => {
  const plans = createTutorialSearchPlans(style("mauve-reverse-ombre"), "oval"); assert.ok(plans.every(validTutorialPlan));
  const scope = plans[0].scopes.find(item => item.id === "lips"); assert.equal(scope.requiredGroups.length, 5);
  const good = "深雾玫 浅灰玫 外深内浅 缎光唇 教程";
  const wrong = ["深雾玫 浅灰玫 reverse ombre 缎光唇 tutorial", "深雾玫 浅灰玫 外深内浅 哑光唇 教程", "深雾玫 浅灰玫 内深外浅 缎光唇 教程", "深雾玫 外深内浅 缎光唇 教程", "深雾玫眼影 搭配 浅灰玫外深内浅缎光唇 教程"];
  const result = rankTutorialVideos([good, ...wrong].map((title, i) => ({ title, author: "synthetic, not watched", url: `https://example.test/${i}` })), scope.query, scope);
  assert.deepEqual(result.map(item => item.title), [good]);
  assert.equal(validTutorialPlan({ topicId: "makeup", scopes: [{ ...scope, requiredGroups: Array.from({ length: 6 }, () => ["x"]) }] }), false);
});
test("微垂线与本款发型检索拒绝同色平翼猫眼、高马尾、盘发和未声明中分的波浪", () => {
  const fixtures = [
    ["tea-puppy-wing", "eyes", "Brown short downturned puppy eyeliner tutorial", ["Brown cat eye puppy eyeliner tutorial", "Brown straight horizontal eyeliner tutorial"]],
    ["tea-puppy-wing", "hair-technique", "Low ponytail hair styling tutorial", ["High ponytail hair styling tutorial", "Low ponytail low bun hair tutorial"]],
    ["mauve-reverse-ombre", "hair-technique", "Center part loose waves hair styling tutorial", ["Loose waves hair styling tutorial", "Center part loose waves ponytail tutorial"]],
  ];
  for (const [id, scopeId, good, wrong] of fixtures) {
    const plans = createTutorialSearchPlans(style(id)); assert.ok(plans.every(validTutorialPlan));
    const scope = plans.flatMap(plan => plan.scopes).find(item => item.id === scopeId);
    const ranked = rankTutorialVideos([good, ...wrong].map((title, i) => ({ title, author: "synthetic fixture", url: `https://example.test/${i}` })), scope.query, scope);
    assert.deepEqual(ranked.map(item => item.title), [good]);
  }
});
test("四条实读来源只显示同技法练习，写明差异与未观看，不填完整整妆或脸型认证", () => {
  const videos = [techniqueVideosFor("tea-puppy-wing", "eyes")[0], techniqueVideosFor("tea-puppy-wing", "hair-technique", "low-pony")[0], techniqueVideosFor("mauve-reverse-ombre", "lips")[0], techniqueVideosFor("mauve-reverse-ombre", "hair-technique", "soft-waves")[0]];
  assert.deepEqual(videos.map(video => video.author), ["peachushi", "Alex Gaboury", "Jennifer Chiu", "Alex Gaboury"]);
  for (const video of videos) { assert.match(video.evidence, /未观看/); assert.ok(video.mismatch.length > 30); }
  for (const recipe of EASTASIA_EXPANDED_RECIPES) for (const scope of ["whole", "layout", "shape-hair"]) assert.deepEqual(techniqueVideosFor(recipe.id, scope, recipe.hair), []);
});
