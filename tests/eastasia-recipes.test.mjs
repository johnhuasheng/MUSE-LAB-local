import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { EASTASIA_RECIPES } from "../lib/makeup-eastasia.ts";
import { EASTASIA_EXPANDED_RECIPES } from "../lib/makeup-eastasia-expanded.ts";
import { EASTASIA_STUDIO_RECIPES } from "../lib/makeup-eastasia-studio.ts";
import { EASTASIA_DETAIL_RECIPES } from "../lib/makeup-eastasia-detail.ts";
import { EASTASIA_ACCENT_RECIPES } from "../lib/makeup-eastasia-accent.ts";
import { EASTASIA_FINISH_RECIPES } from "../lib/makeup-eastasia-finish.ts";
import { EASTASIA_REFERENCE_VARIANTS } from '../lib/eastasia-reference-variants.ts';
import { MAKEUP_STYLES, filterMakeupCatalog, DEFAULT_PREFERENCES, rankMakeupStyles } from "../lib/makeup-catalog.ts";
import { createPersonalizedMakeup } from "../lib/personalized-makeup.ts";
import { personalEyeTechniqueFit } from "../lib/eye-technique-fit.ts";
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
const metrics = { faceRatio: 1.2, lowerFace: .36, eyeSpacing: .21, eyeSpan: .2, eyeGapToEyeWidth: 1.02, noseWidth: .2, mouthWidth: .36, lipFullness: .1, jawRatio: .75 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);

test("四款新参考不借图，源PNG/WebP与完整提示保留，人物属性不进入本人编辑指令", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/eastasia-reference-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.userPhotosUsed, false); assert.equal(manifest.fictionalAdultsOnly, true);
  assert.equal(manifest.styles.length, 4); assert.equal(new Set(manifest.styles.map(item => item.generatedPath)).size, 4);
  for (const recipe of EASTASIA_RECIPES) {
    const item = style(recipe.id), saved = manifest.styles.find(entry => entry.id === recipe.id);
    assert.equal(item.collection, "eastasia"); assert.deepEqual(item.visualTargets, recipe.targets);
    assert.ok(saved.prompt.includes("fictional")); assert.ok(saved.prompt.length > 900);
    for (const [directory, extension] of [["assets/eastasia-reference-generation/originals", "png"], ["public/references", "webp"]]) {
      const meta = await sharp(await readFile(new URL(`../${directory}/${recipe.id}.${extension}`, import.meta.url))).metadata();
      assert.equal(meta.width, 1024); assert.equal(meta.height, 1536);
    }
    const exported = createChatGPTMakeupPlan({ style: item, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考" }).prompt;
    for (const text of [...recipe.targets, ...HAIR_PRESETS[recipe.hair].details]) assert.ok(exported.includes(text));
    assert.ok(!exported.includes(recipe.subject)); assert.doesNotMatch(exported, /East Asian|age 3[138]|age 29/);
  }
});
test("东亚风格分组只筛款式，不判断用户身份，也不替换旧分组", () => {
  assert.deepEqual(filterMakeupCatalog(MAKEUP_STYLES, "", "all", "eastasia", "recommended").map(item => item.id), [...EASTASIA_RECIPES, ...EASTASIA_EXPANDED_RECIPES, ...EASTASIA_STUDIO_RECIPES, ...EASTASIA_DETAIL_RECIPES, ...EASTASIA_ACCENT_RECIPES, ...EASTASIA_FINISH_RECIPES, ...EASTASIA_REFERENCE_VARIANTS].map(item => item.id));
  assert.equal(filterMakeupCatalog(MAKEUP_STYLES, "", "all", "tutorial", "recommended").length, 2);
  assert.equal(new Set(MAKEUP_STYLES.map(item => item.id)).size, MAKEUP_STYLES.length);
});
test("七类轮廓乘三类面颊乘眼皮空间仍保留四区配方、发型主体和可复算权重", () => {
  for (const recipe of EASTASIA_RECIPES) for (const shape of ["round", "square", "oval", "long", "heart", "diamond", "pear"]) for (const fullness of ["full", "balanced", "lean"]) for (const eyelid of ["limited", "open", "unknown"]) {
    const item = style(recipe.id), context = { eyelid };
    const plan = createPersonalizedMakeup(item, metrics, shape, fullness, context);
    assert.deepEqual(plan.regions.map(region => region.target), recipe.targets);
    assert.equal(plan.hairFit.presetId, recipe.hair);
    const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, [item], shape, fullness, context)[0];
    assert.ok(Math.abs(ranked.contributions.reduce((sum, part) => sum + part.value, 0) - ranked.ruleScore) < .000001);
  }
});
test("下根、内角和睫毛不受上眼皮加减分，末尾偏好说明不把局部颜色搬到上眼皮", () => {
  for (const id of ["peach-underlash-satin", "ivory-inner-arc", "cobalt-upper-mascara", "burgundy-lash", "rust-lower-lash"]) for (const eyelid of ["limited", "open"]) {
    const item = style(id), plan = createPersonalizedMakeup(item, metrics, "round", "full", { eyelid });
    assert.equal(personalEyeTechniqueFit(item, metrics, { eyelid }).ruleBonus, 0);
    assert.match(plan.preferenceNotes.join("；"), /不按上眼皮面积加减空间分.*不把局部色搬到上眼皮/);
    assert.doesNotMatch(plan.preferenceNotes.join("；"), /分层眼影沿本人实际眼窝定位|创意折线仍须/);
  }
});
test("水平翼和哑光内弧有独立详细动作，而非默认上扬线或内角珠光", () => {
  const taupe = createBeautyAdvice(metrics, style("taupe-horizontal-wing"), "starter", "square", "full", true, { eyelid: "limited" });
  assert.match(taupe.topics[0].practice[2].action, /水平终点.*灰棕.*平拉/);
  assert.match(taupe.topics[0].practice[3].action, /水平走向/);
  const ivory = createBeautyAdvice(metrics, style("ivory-inner-arc"), "starter", "heart", "balanced", true, { eyelid: "open" });
  assert.match(ivory.topics[0].practice[2].action, /哑光米白.*外侧皮肤.*小弧/);
  assert.match(ivory.topics[0].practice[2].boundary, /不画眼球、泪阜或黏膜/);
  assert.doesNotMatch(JSON.stringify(ivory.topics[0].practice), /本款内眼角微光/);
});
test("新款照片受限时不偷用比例、自动单一轮廓或模特肤色", () => {
  for (const recipe of EASTASIA_RECIPES) {
    const item = style(recipe.id), context = { geometryReliable: false, contourReliable: false, eyelid: "unknown" };
    const plan = createPersonalizedMakeup(item, metrics, null, "unspecified", context);
    assert.match(plan.regions[2].placement, /比例证据受限.*不自动套用/);
    const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, [item], null, "unspecified", context)[0];
    assert.equal(ranked.contributions.find(part => part.label === "本次可测比例").value, 0);
    assert.equal(ranked.contributions.find(part => part.label === "已采用的轮廓布局").value, 0);
  }
});
test("颜色加区域加技法与质地召回，拒绝上挑、黏膜、珠光和不透明唇的同色误配", () => {
  const fixtures = [
    ["taupe-horizontal-wing", "eyes", "Taupe straight horizontal eyeliner tutorial", ["Taupe cat eye horizontal eyeliner tutorial", "Taupe eyeshadow tutorial"]],
    ["peach-underlash-satin", "eyes", "Peach lower lash line smudge tutorial", ["Peach upper eyeshadow tutorial", "Peach lower lash mascara smudge tutorial"]],
    ["ivory-inner-arc", "eyes", "Ivory matte inner corner curved eyeliner tutorial", ["White inner corner eyeliner tutorial", "Ivory inner corner curved eyeliner waterline tutorial", "Ivory inner corner highlight tutorial"]],
    ["plum-lip-veil", "lips", "Plum sheer stained lip tutorial", ["Plum matte full coverage lips tutorial", "Plum glossy lips tutorial", "Plum eyeshadow and red stained lips tutorial"]],
  ];
  for (const [id, scopeId, good, wrong] of fixtures) {
    const plans = createTutorialSearchPlans(style(id), "round"); assert.ok(plans.every(validTutorialPlan));
    const scope = plans[0].scopes.find(item => item.id === scopeId);
    const ranked = rankTutorialVideos([good, ...wrong].map((title, i) => ({ title, author: "synthetic fixture, not watched", url: `https://example.test/${i}` })), scope.query, scope);
    assert.deepEqual(ranked.map(item => item.title), [good]);
  }
});
test("字幕局部来源不填整妆，染唇和发型只按相同质地或本款主体显示", () => {
  assert.equal(techniqueVideosFor("plum-lip-veil", "lips")[0].author, "Lisa Eldridge");
  assert.deepEqual(techniqueVideosFor("plum-lip-veil", "eyes"), []);
  assert.deepEqual(techniqueVideosFor("taupe-horizontal-wing", "lips"), []);
  assert.deepEqual(techniqueVideosFor("taupe-horizontal-wing", "eyes"), []);
  assert.equal(techniqueVideosFor("peach-underlash-satin", "eyes")[0].author, "Nina Ubhi");
  assert.equal(techniqueVideosFor("petrol-reverse", "eyes")[0].author, "Bailey Sarian");
  assert.equal(techniqueVideosFor("ivory-inner-arc", "eyes")[0].author, "Smitha Deepak");
  for (const recipe of EASTASIA_RECIPES) for (const scope of ["whole", "layout", "shape-hair", "contour-technique"]) assert.deepEqual(techniqueVideosFor(recipe.id, scope, recipe.hair), []);
  assert.equal(techniqueVideosFor("peach-underlash-satin", "hair-technique", "half-up")[0].author, "Alex Gaboury");
  assert.equal(techniqueVideosFor("plum-lip-veil", "hair-technique", "air-bob")[0].author, "Imogen Lamport");
  assert.deepEqual(techniqueVideosFor("ivory-inner-arc", "hair-technique", "sleek-side"), []);
  assert.ok(techniqueVideosFor("peach-underlash-satin", "eyes").every(item => /未观看/.test(item.evidence)));
});
test("本款发型须含两项结构证据，不能用短侧分、普通短发或全扎发补数", () => {
  const fixtures = [
    ["ivory-inner-arc", "Sleek side part tucked long hair styling tutorial", ["Short side part hair styling tutorial", "Side part hair styling tutorial", "Tucked hair styling tutorial"]],
    ["plum-lip-veil", "Airy inward bob hair styling tutorial", ["Bob hair blow dry tutorial", "Long hair inward styling tutorial"]],
    ["taupe-horizontal-wing", "Root volume long layers hair styling tutorial", ["Root volume short hair styling tutorial", "Long layers hair styling tutorial"]],
    ["peach-underlash-satin", "Half up half down hair styling tutorial", ["Half up bun hair styling tutorial", "High ponytail hair styling tutorial"]],
  ];
  for (const [id, good, wrong] of fixtures) {
    const plans = createTutorialSearchPlans(style(id), "oval"); assert.ok(plans.every(validTutorialPlan));
    const scope = plans[1].scopes[1]; assert.equal(scope.requiredGroups.length, 4);
    assert.deepEqual(rankTutorialVideos([good, ...wrong].map((title, i) => ({ title, author: "synthetic", url: `https://example.test/hair/${i}` })), scope.query, scope).map(item => item.title), [good]);
    assert.ok(scope.fallbackQuery);
  }
});
