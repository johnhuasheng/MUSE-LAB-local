import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { EXPLORE_RECIPES } from "../lib/makeup-explore.ts";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, filterMakeupCatalog } from "../lib/makeup-catalog.ts";
import { TREND_SOURCES, makeupExecutionDetails } from "../lib/makeup-trends.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const { HAIR_PRESETS } = await import("../lib/look-details.ts");
const planFor = (style, more = {}) => createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考", ...more });

test("40新增款绑定80目录，独立ID图片区域目标，来源为已核对链接", () => {
  assert.equal(EXPLORE_RECIPES.length, 40); assert.ok(MAKEUP_STYLES.length >= 84);
  assert.equal(MAKEUP_STYLES.filter(style => style.collection === "explore").length, 40);
  assert.equal(new Set(EXPLORE_RECIPES.map(style => style.targets[0])).size, 40);
  assert.equal(new Set(MAKEUP_STYLES.map(style => style.id)).size, MAKEUP_STYLES.length);
  for (const recipe of EXPLORE_RECIPES) {
    const style = MAKEUP_STYLES.find(style => style.id === recipe.id);
    assert.equal(style.image, `/references/${recipe.id}.webp`);
    assert.deepEqual(style.visualTargets, recipe.targets); assert.deepEqual(style.detail, recipe.detail);
    assert.equal(style.hairPreset, recipe.hair);
    for (const source of recipe.sources) assert.ok(TREND_SOURCES.some(item => item.id === source));
    assert.equal(style.advancedSteps.length, 8); assert.equal(style.steps.length, 5);
  }
});

test("40人物图原PNG保存，网页导出完整WebP，原图未被覆盖", async () => {
  for (const recipe of EXPLORE_RECIPES) {
    const raw = await sharp(await readFile(new URL(`../assets/explore-reference-generation/originals/${recipe.id}.png`, import.meta.url))).metadata();
    const web = await sharp(await readFile(new URL(`../public/references/${recipe.id}.webp`, import.meta.url))).metadata();
    assert.equal(raw.format, "png"); assert.equal(web.format, "webp");
    assert.equal(raw.width, 1024); assert.equal(raw.height, 1536);
    assert.equal(web.width, raw.width); assert.equal(web.height, raw.height);
  }
});

test("参考出图与本人编辑共用40配方，妆色质地发型全写入，无虚构模特身份泄漏", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/explore-reference-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.styles.length, 40);
  for (const recipe of EXPLORE_RECIPES) {
    const style = MAKEUP_STYLES.find(style => style.id === recipe.id);
    const brief = manifest.styles.find(item => item.id === recipe.id); const plan = planFor(style);
    for (const target of [...recipe.targets, ...makeupExecutionDetails(style), ...HAIR_PRESETS[recipe.hair].details]) {
      assert.ok(brief.prompt.includes(target), recipe.id); assert.ok(plan.prompt.includes(target), recipe.id);
    }
    assert.ok(!plan.prompt.includes(recipe.subject)); assert.match(plan.prompt, /冲突优先级/);
    assert.match(plan.prompt, /身份保留不等于保留原头发造型/);
    assert.match(plan.prompt, /逐项核对/); assert.match(plan.prompt, /不能遗漏这些识别点/);
    assert.equal(plan.reference.fileName, recipe.id + ".webp");
  }
});

test("婚礼复古中式和新旧批次可准确浏览，筛选不改变目录", () => {
  const ids = MAKEUP_STYLES.map(style => style.id);
  const filter = (query, collection = "all") => filterMakeupCatalog(MAKEUP_STYLES, query, "all", collection, "recommended");
  assert.equal(filter("", "latest").length, 40); assert.equal(filter("", "new").length, 20);
  assert.equal(filter("婚礼").filter(style => !style.referenceBaseId).length, 3); assert.ok(filter("复古").length >= 5); assert.equal(filter("中式").length, 3);
  assert.deepEqual(filter("DENIM WASH", "latest").map(style => style.id), ["denim-wash"]);
  assert.equal(filter("", "trend").length, MAKEUP_STYLES.filter(style => style.sources?.length).length);
  assert.deepEqual(MAKEUP_STYLES.map(style => style.id), ids);
});

test("具体款不退回泛化妆，自选参考和手动无修容保持优先", () => {
  const style = MAKEUP_STYLES.find(style => style.id === "ghost-lash-red");
  const actual = planFor(style).prompt; assert.match(actual, /不要假睫毛和浓密睫毛膏/);
  const own = planFor(style, { reference: { fileName: "my.png", label: "自己的参考", isCustom: true }, includeHair: false });
  assert.doesNotMatch(own.prompt, /不要假睫毛和浓密睫毛膏/); assert.match(own.prompt, /图2实际/);
  assert.match(own.prompt, /本轮未授权换发型/); assert.doesNotMatch(own.prompt, /发型必须执行/);
  const custom = planFor(style, { customName: "自选绿眼线", extraInstructions: "只把眼线换绿，其他按我上传的参考", contourIsManual: true, contourPresetId: "none", faceShape: "square", fullness: "lean" });
  assert.match(custom.prompt, /我的自选名称、参考和补充要求覆盖冲突项/);
  assert.match(custom.prompt, /不额外画鼻影或下颌阴影/); assert.match(custom.prompt, /不通过变胖或变瘦/);
});
