import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, filterMakeupCatalog, rankMakeupStyles, gptStyleCandidates } from "../lib/makeup-catalog.ts";
import { TREND_RECIPES, TREND_SOURCES, makeupExecutionDetails, trendSourcesFor } from "../lib/makeup-trends.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const { HAIR_PRESETS } = await import("../lib/look-details.ts");
const metrics = { faceRatio: 1.2, lowerFace: .38, eyeSpacing: .22, eyeSpan: .2, noseWidth: .2, mouthWidth: .38, lipFullness: .1, jawRatio: .735 };
const makePlan = (style, more = {}) => createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "本款造型", hairReference: true, ...more });

test("上一批20款配方在80款目录中保持独立，来源仅标灵感而非全网热度", () => {
  assert.equal(TREND_RECIPES.length, 20);
  assert.equal(MAKEUP_STYLES.filter(style => style.collection === "expanded").length, 20);
  assert.equal(new Set(MAKEUP_STYLES.map(style => style.id)).size, MAKEUP_STYLES.length);
  assert.equal(new Set(TREND_RECIPES.map(style => style.targets[0])).size, 20);
  for (const recipe of TREND_RECIPES) {
    const style = MAKEUP_STYLES.find(style => style.id === recipe.id);
    assert.deepEqual(style.visualTargets, recipe.targets);
    assert.deepEqual(style.detail, recipe.detail);
    assert.equal(style.hairPreset, recipe.hair);
    for (const id of recipe.sources) assert.ok(TREND_SOURCES.some(source => source.id === id));
  }
  for (const source of TREND_SOURCES) { assert.equal(new URL(source.url).protocol, "https:"); assert.ok(source.published); }
  assert.deepEqual(trendSourcesFor(["missing"]), []);
});

test("图像源提示、本人编辑指令、入门进阶要求来自同一配方，虚构模特属性不泄漏到本人编辑", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/trend-reference-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.styles.length, 20);
  for (const recipe of TREND_RECIPES) {
    const brief = manifest.styles.find(style => style.id === recipe.id);
    const style = MAKEUP_STYLES.find(style => style.id === recipe.id);
    const plan = makePlan(style);
    assert.ok(brief.prompt.includes(recipe.name));
    assert.equal(plan.reference.fileName, `${recipe.id}.webp`);
    for (const target of recipe.targets) {
      assert.ok(brief.prompt.includes(target), recipe.id);
      assert.ok(plan.prompt.includes(target), recipe.id);
      assert.ok(style.steps.includes(target), recipe.id);
      assert.ok(style.advancedSteps.includes(target), recipe.id);
    }
    for (const target of makeupExecutionDetails(style)) { assert.ok(brief.prompt.includes(target)); assert.ok(plan.prompt.includes(target)); }
    for (const target of HAIR_PRESETS[recipe.hair].details) { assert.ok(brief.prompt.includes(target)); assert.ok(plan.prompt.includes(target)); }
    assert.ok(!plan.prompt.includes(recipe.subject));
    assert.match(plan.prompt, /本轮同时完成妆容和发型/);
    assert.match(plan.prompt, /不改变所选妆容的配色|不能用另一款通用棕妆/);
    assert.doesNotMatch(plan.prompt, /本轮只改变妆面|保持原发型、发色和发际线不变/);
    assert.equal(plan.executionDetails.length, 5);
  }
});

test("新20款完整PNG保留且WebP原尺寸导出，无借用或调色同一张图", async () => {
  for (const recipe of TREND_RECIPES) {
    const raw = await sharp(await readFile(new URL(`../assets/trend-reference-generation/originals/${recipe.id}.png`, import.meta.url))).metadata();
    const web = await sharp(await readFile(new URL(`../public/references/${recipe.id}.webp`, import.meta.url))).metadata();
    assert.equal(raw.format, "png"); assert.equal(web.format, "webp");
    assert.equal(raw.width, 1024); assert.equal(raw.height, 1536);
    assert.equal(web.width, raw.width); assert.equal(web.height, raw.height);
  }
});

test("搜索中英文颜色妆效、分组和来源相交，不重排原数组或改变选择", () => {
  const ids = MAKEUP_STYLES.map(style => style.id);
  assert.equal(filterMakeupCatalog(MAKEUP_STYLES, "", "all", "new", "recommended").length, 20);
  assert.equal(filterMakeupCatalog(MAKEUP_STYLES, "", "all", "trend", "recommended").length, MAKEUP_STYLES.filter(style => style.sources?.length).length);
  assert.deepEqual(filterMakeupCatalog(MAKEUP_STYLES, "冰蓝", "creative", "new", "recommended").map(style => style.id), ["icy-blue"]);
  assert.deepEqual(filterMakeupCatalog(MAKEUP_STYLES, " ICY  BLUE ", "all", "new", "recommended").map(style => style.id), ["icy-blue"]);
  assert.equal(filterMakeupCatalog(MAKEUP_STYLES, "冰蓝", "natural", "new", "recommended").length, 0);
  assert.equal(filterMakeupCatalog(MAKEUP_STYLES, "zzz-nonexistent", "all", "all", "recommended").length, 0);
  const light = filterMakeupCatalog(MAKEUP_STYLES, "", "all", "all", "light-first");
  assert.ok(light.every((style, i) => !i || light[i - 1].intensity <= style.intensity));
  const names = filterMakeupCatalog(MAKEUP_STYLES, "", "all", "all", "name");
  assert.ok(names.every((style, i) => !i || names[i - 1].name.localeCompare(style.name, "zh-CN") <= 0));
  assert.deepEqual(MAKEUP_STYLES.map(style => style.id), ids);
});

test("新款也参与21种轮廓面颊组合的规则排序，全部80款仍可自由选", () => {
  for (const shape of ["round", "square", "oval", "long", "heart", "diamond", "pear"]) for (const fullness of ["full", "balanced", "lean"]) {
    const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, shape, fullness);
    assert.equal(ranked.length, MAKEUP_STYLES.length);
    assert.equal(new Set(ranked.map(style => style.id)).size, MAKEUP_STYLES.length);
    assert.equal(gptStyleCandidates(metrics, DEFAULT_PREFERENCES, "graphic-cobalt", shape, fullness)[0].id, "graphic-cobalt");
  }
});

test("自己的参考图覆盖新增精确配方，手动无修容和只换妆不会越界", () => {
  const style = MAKEUP_STYLES.find(style => style.id === "icy-blue");
  const own = makePlan(style, { reference: { fileName: "my.jpg", label: "自己的参考", isCustom: true } });
  for (const target of style.visualTargets) assert.ok(!own.prompt.includes(target));
  assert.ok(!own.prompt.includes(style.detail.base));
  assert.match(own.prompt, /图2实际眼影色相/);
  const manual = makePlan(style, { faceShape: "square", fullness: "lean", contourPresetId: "none", contourIsManual: true, includeHair: false });
  assert.match(manual.prompt, /不额外画鼻影或下颌阴影/);
  assert.match(manual.prompt, /本轮只改变妆面/);
  assert.doesNotMatch(manual.prompt, /【发型必须执行】/);
  const custom = makePlan(style, { customName: "自选薄荷眼线", extraInstructions: "把蓝色换薄荷绿，但保留裸粉唇。" });
  assert.match(custom.prompt, /我的自选名称、参考和补充要求覆盖冲突项/);
});
