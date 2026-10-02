import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { PRECISION_RECIPES } from "../lib/makeup-precision.ts";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles, filterMakeupCatalog } from "../lib/makeup-catalog.ts";
import { personalEyeTechniqueFit } from "../lib/eye-technique-fit.ts";
import { additionalMatchEvidence } from "../lib/makeup-match.ts";
import { createPersonalizedMakeup } from "../lib/personalized-makeup.ts";
import { createTutorialSearchPlans, validTutorialPlan } from "../lib/tutorial-plan.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const metrics = { faceRatio: 1.2, jawRatio: .74, eyeGapToEyeWidth: 1.3, eyeSpacing: .25, eyeSpan: .2, lowerFace: .38, mouthWidth: .38, mouthOpenRatio: .05, noseWidth: .2, lipFullness: .15 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);
const videos = titles => titles.map((title, index) => ({ title, author: "Synthetic unit fixture", url: `https://www.bilibili.com/video/BV123456789${index}` }));

test("新增两款原图与配方完整，区域不同于旧上下蓝睫，不能仅用新名称充数", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/precision-reference-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.userPhotosUsed, false); assert.equal(manifest.fictionalAdultsOnly, true);
  assert.equal(PRECISION_RECIPES.length, 2); assert.ok(MAKEUP_STYLES.length >= 106);
  assert.deepEqual(filterMakeupCatalog(MAKEUP_STYLES, "", "all", "precision", "recommended").map(item => item.id), PRECISION_RECIPES.map(item => item.id));
  for (const recipe of PRECISION_RECIPES) {
    assert.deepEqual(style(recipe.id).visualTargets, recipe.targets);
    assert.equal(style(recipe.id).hairPreset, recipe.hair);
    assert.ok(manifest.styles.find(item => item.id === recipe.id)?.prompt.includes("fictional adult"));
    for (const [folder, ext] of [["assets/precision-reference-generation/originals", "png"], ["public/references", "webp"]]) {
      const meta = await sharp(await readFile(new URL(`../${folder}/${recipe.id}.${ext}`, import.meta.url))).metadata();
      assert.equal(meta.width, 1024); assert.equal(meta.height, 1536);
    }
    assert.ok(createTutorialSearchPlans(style(recipe.id), "square").every(validTutorialPlan));
  }
  assert.match(style("blue-lash").detail.linerLash, /上下/);
  assert.match(style("cobalt-upper-mascara").visualTargets[0], /下睫自然棕/);
  assert.notEqual(style("blue-lash").hairPreset, style("cobalt-upper-mascara").hairPreset);
});

test("下根、上下睫及内角技法不借上眼皮空间加减分，未知也不制造面积证据", () => {
  for (const id of ["petrol-lower-smudge", "rust-lower-lash", "silver-rose-lower", "terracotta-dots", "blue-lash", "cobalt-upper-mascara", "caramel-inner-glow"]) for (const eyelid of ["limited", "open", "unknown"]) {
    const item = style(id); assert.ok(item, id);
    const fit = personalEyeTechniqueFit(item, metrics, { eyelid });
    assert.equal(fit.ruleBonus, 0, id + eyelid);
    assert.equal(additionalMatchEvidence(item, metrics, { eyelid, geometryReliable: false }).score, 0, id + eyelid);
  }
  assert.equal(personalEyeTechniqueFit({ id: "unknown-custom" }, metrics, { eyelid: "limited" }).ruleBonus, 0);
});

test("上根精细线与满眼影才核对活动眼皮，窄线留白与铺色调整不同", () => {
  const liner = personalEyeTechniqueFit(style("olive-fine-wing"), metrics, { eyelid: "limited" });
  assert.equal(liner.area, "upper-detail"); assert.equal(liner.ruleBonus, -1.5);
  assert.match(liner.notes.join(" "), /缩窄线宽.*负空间/);
  const surface = personalEyeTechniqueFit(style("periwinkle-satin"), metrics, { eyelid: "limited" });
  assert.equal(surface.area, "upper-surface"); assert.equal(surface.ruleBonus, -1);
  assert.match(surface.notes.join(" "), /缩小活动眼皮铺色面积/);
  assert.equal(personalEyeTechniqueFit(style("olive-fine-wing"), metrics, { eyelid: "unknown" }).ruleBonus, 0);
  const half = personalEyeTechniqueFit(style("champagne-half-cut"), metrics, { eyelid: "limited" });
  assert.match(half.notes.join(" "), /半截断.*分界.*截断边界/);
  assert.doesNotMatch(half.notes.join(" "), /沿本人实际上睫根定位/);
  const graphic = personalEyeTechniqueFit(style("pink-graphic"), metrics, { eyelid: "limited" });
  assert.match(graphic.notes.join(" "), /几何折线.*不一律压到睫毛根/);
});

test("推荐权重、本人眼部摆放和出图共用全部技法约束，不推断眼皮类型或挪用颜色", () => {
  for (const recipe of PRECISION_RECIPES) for (const eyelid of ["limited", "open", "unknown"]) {
    const item = style(recipe.id), context = { eyelid, focus: "eyes" };
    const personal = createPersonalizedMakeup(item, metrics, "round", "full", context);
    const fit = personalEyeTechniqueFit(item, metrics, context);
    assert.deepEqual(personal.eyeFit, fit);
    const plan = createChatGPTMakeupPlan({ style: item, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考", placementSteps: personal.steps, faceShape: "round", fullness: "full" });
    for (const note of fit.notes) { assert.ok(personal.regions[0].placement.includes(note)); assert.ok(plan.prompt.includes(note)); }
    for (const target of recipe.targets) assert.ok(plan.prompt.includes(target));
    assert.ok(!plan.prompt.includes(recipe.subject));
    const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, [item], "round", "full", context)[0];
    assert.ok(Math.abs(ranked.ruleScore - ranked.contributions.reduce((sum, part) => sum + part.value, 0)) < 1e-9);
    assert.equal(additionalMatchEvidence(item, metrics, context).score, 4 + fit.ruleBonus);
  }
});

test("小眼部占比只调整精细线宽，受限测量不强加横向限制，不加密真实睫毛", () => {
  const small = { ...metrics, eyeSpan: .17 };
  assert.match(personalEyeTechniqueFit(style("olive-fine-wing"), small).notes.join(" "), /横向占比较小/);
  assert.doesNotMatch(personalEyeTechniqueFit(style("olive-fine-wing"), small, { geometryReliable: false }).notes.join(" "), /横向占比较小/);
  assert.doesNotMatch(personalEyeTechniqueFit(style("cobalt-upper-mascara"), small).notes.join(" "), /横向占比较小/);
  assert.match(personalEyeTechniqueFit(style("cobalt-upper-mascara"), small).notes.join(" "), /不凭空加长加密/);
});

test("本款钴蓝上睫检索同时匹配色彩、上睫和睫毛膏，不拿下睫或眼影补数", () => {
  const [whole, eyes] = createTutorialSearchPlans(style("cobalt-upper-mascara"))[0].scopes;
  const good = "Cobalt blue upper lash mascara full face makeup tutorial";
  const wrong = ["Blue lower lash mascara makeup tutorial", "Blue upper lid eyeshadow makeup tutorial", "Blue eyeshadow with black upper lash mascara makeup tutorial"];
  for (const scope of [whole, eyes]) assert.deepEqual(rankTutorialVideos(videos([good, ...wrong]), scope.query, scope).map(item => item.title), [good]);
});

test("本款橄榄细翼检索核对眼线区域，拒绝绿色眼影或橄榄口红借色", () => {
  const eyes = createTutorialSearchPlans(style("olive-fine-wing"))[0].scopes[1];
  const good = "Olive khaki fine eyeliner short wing tutorial";
  assert.deepEqual(rankTutorialVideos(videos([good, "Olive eyeshadow makeup tutorial", "Black eyeliner with olive lips makeup tutorial"]), eyes.query, eyes).map(item => item.title), [good]);
});
