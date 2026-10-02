import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { AFTERNOON_RECIPES } from "../lib/makeup-afternoon.ts";
import { createNoonReferencePrompt } from "../lib/makeup-noon.ts";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, filterMakeupCatalog, rankMakeupStyles } from "../lib/makeup-catalog.ts";
import { createTutorialSearchPlans, validTutorialPlan } from "../lib/tutorial-plan.ts";
import { HAIR_PRESETS } from "../lib/look-details.ts";
import { createPersonalizedMakeup } from "../lib/personalized-makeup.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";
import { techniqueVideosFor, TECHNIQUE_VIDEOS } from "../lib/technique-videos.ts";
import { additionalMatchEvidence } from "../lib/makeup-match.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const metrics = { faceRatio: 1.2, jawRatio: .75, lowerFace: .38, eyeSpacing: .22, eyeSpan: .18, mouthWidth: .38, noseWidth: .2, lipFullness: .15 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);
const videos = titles => titles.map((title, index) => ({ title, author: "Synthetic fixture", url: `https://www.bilibili.com/video/BV123456789${index}` }));

test("持续新增2款绑定独立完整参考、四区配方、五项发型和同源出图指令", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/afternoon-reference-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.userPhotosUsed, false);
  assert.deepEqual(filterMakeupCatalog(MAKEUP_STYLES, "", "all", "afternoon", "recommended").map(item => item.id), AFTERNOON_RECIPES.map(item => item.id));
  for (const recipe of AFTERNOON_RECIPES) {
    const item = style(recipe.id);
    assert.deepEqual(item.visualTargets, recipe.targets); assert.equal(item.hairPreset, recipe.hair);
    const prompt = createNoonReferencePrompt(recipe);
    assert.equal(manifest.styles.find(entry => entry.id === recipe.id).prompt, prompt);
    const plan = createChatGPTMakeupPlan({ style: item, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考" });
    for (const text of [...recipe.targets, ...HAIR_PRESETS[recipe.hair].details]) { assert.ok(prompt.includes(text)); assert.ok(plan.prompt.includes(text)); }
    assert.ok(!plan.prompt.includes(recipe.subject));
    for (const [folder, extension] of [["assets/afternoon-reference-generation/originals", "png"], ["public/references", "webp"]]) {
      const meta = await sharp(await readFile(new URL(`../${folder}/${recipe.id}.${extension}`, import.meta.url))).metadata();
      assert.equal(meta.width, 1024); assert.equal(meta.height, 1536);
    }
    assert.ok(createTutorialSearchPlans(item, "round").every(validTutorialPlan));
  }
});

test("双眼色不能漏掉白线、跨区域借白唇或用单色蓝眼影凑数", () => {
  const [whole, eyes] = createTutorialSearchPlans(style("cobalt-white-stack"))[0].scopes;
  const good = "Cobalt blue white stacked double eyeliner full face makeup tutorial";
  const wrong = ["Blue stacked eyeliner full face makeup tutorial", "Blue eye shadow and white lip full face makeup tutorial", "Blue double eyeliner and white matte lips makeup tutorial"];
  for (const scope of [whole, eyes]) {
    assert.equal(scope.requiredGroups.length, 4);
    assert.deepEqual(rankTutorialVideos(videos([good, ...wrong]), scope.query, scope).map(item => item.title), [good]);
  }
  assert.match(eyes.internationalQuery, /blue.*white.*stacked/);
  const personal = createPersonalizedMakeup(style("cobalt-white-stack"), metrics, "round", "full", { eyelid: "limited" });
  assert.match(personal.regions[0].placement, /蓝下白上.*露出较少.*缩窄/);
});

test("下睫检索同时要求色相、下睫范围和睫毛膏，拒绝上睫和红色下眼影", () => {
  const [whole, eyes] = createTutorialSearchPlans(style("rust-lower-lash"))[0].scopes;
  const good = "Rust terracotta brick red lower lash mascara full face makeup tutorial";
  const wrong = ["Burgundy upper lash mascara makeup tutorial", "Terracotta lower lash eyeshadow makeup tutorial", "Brick red eyeshadow and black lower lash mascara makeup tutorial"];
  for (const scope of [whole, eyes]) assert.deepEqual(rankTutorialVideos(videos([good, ...wrong]), scope.query, scope).map(item => item.title), [good]);
  assert.match(createPersonalizedMakeup(style("rust-lower-lash"), metrics, "long", "lean").regions[0].placement, /真实下睫数量.*下眼皮或黏膜/);
  for (const eyelid of ["limited", "open", "unknown"]) assert.equal(additionalMatchEvidence(style("rust-lower-lash"), metrics, { eyelid, geometryReliable: false }).score, 0, "下睫配色不从上眼皮空间得到额外适配分");
});

test("推荐规则可以逐项复算，受限比例及待确认轮廓不偷偷加分", () => {
  for (const shape of [null, "round", "long", "square"]) for (const fullness of ["unspecified", "full", "lean"]) {
    const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, shape, fullness, { geometryReliable: false, contourReliable: false });
    for (const item of ranked) {
      assert.ok(Math.abs(item.contributions.reduce((sum, part) => sum + part.value, 0) - item.ruleScore) < .000001);
      assert.equal(item.contributions.find(part => part.label === "本次可测比例").value, 0);
      if (!shape) assert.equal(item.contributions.find(part => part.label === "已采用的轮廓布局").value, 0);
    }
  }
});

test("公开技术链接只出现在同技法眼妆范围，不充当整妆或唇色结果", () => {
  assert.equal(TECHNIQUE_VIDEOS.length, 25);
  assert.equal(TECHNIQUE_VIDEOS.filter(item => item.mediaType === "article").length, 1);
  assert.equal(new Set(TECHNIQUE_VIDEOS.map(item => item.url)).size, TECHNIQUE_VIDEOS.length);
  assert.equal(techniqueVideosFor("cobalt-white-stack", "eyes")[0].author, "Milli Davison");
  assert.equal(techniqueVideosFor("petrol-reverse", "eyes")[0].author, "Bailey Sarian");
  assert.equal(techniqueVideosFor("cherry-halo", "eyes")[0].author, "TheMakeupChair");
  for (const scope of ["whole", "lips", "hair-technique"]) assert.deepEqual(techniqueVideosFor("cobalt-white-stack", scope), []);
  assert.deepEqual(techniqueVideosFor("ivory-double-wing", "eyes"), []);
  assert.deepEqual(techniqueVideosFor("__proto__", "eyes"), []);
assert.ok(TECHNIQUE_VIDEOS.every(item => (item.mediaType === "article" ? item.url === "https://www.lemon8-app.com/chri5tie/7237066171516928513?region=sg" : item.url === "https://www.bilibili.com/video/BV1ugu36BEXx/" || /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(item.url)) && Number.isFinite(Date.parse(item.checkedAt)) && item.mismatch));
  assert.ok(TECHNIQUE_VIDEOS.filter(item => ["Milli Davison", "Bailey Sarian", "TheMakeupChair"].includes(item.author)).every(item => item.checkedAt === "2026-10-01"));
});
