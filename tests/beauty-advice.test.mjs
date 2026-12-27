import assert from "node:assert/strict";
import test from "node:test";
import { createBeautyAdvice, describeFaceStructure, VIDEO_PLATFORMS, videoSearchUrl } from "../lib/beauty-advice.ts";
import { DEFAULT_PREFERENCES, MAKEUP_STYLES, rankMakeupStyles, STYLE_GROUPS, styleGroup, gptStyleCandidates } from "../lib/makeup-catalog.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";

const base = {
  faceRatio: 1.2,
  lowerFace: 0.38,
  eyeSpacing: 0.22,
  eyeSpan: 0.2,
  noseWidth: 0.2,
  mouthWidth: 0.38,
  lipFullness: 0.1,
  jawRatio: 0.75,
};
const reference = { name: "清透玫瑰", steps: ["轻薄底妆", "柔和眉形"], searchTerm: "清透玫瑰妆 日常妆容 教程" };

test("不同面部比例生成不同的妆容、发型和脸周建议", () => {
  const compact = createBeautyAdvice({ ...base, faceRatio: 1.08, eyeSpacing: 0.25 }, reference);
  const elongated = createBeautyAdvice({ ...base, faceRatio: 1.34, lowerFace: 0.42, jawRatio: 0.82 }, reference);

  assert.equal(compact.topics.length, 3);
  assert.deepEqual(compact.topics.map((topic) => topic.id), ["makeup", "hair", "contour"]);
  assert.notEqual(compact.topics[0].title, elongated.topics[0].title);
  assert.notEqual(compact.topics[1].title, elongated.topics[1].title);
  assert.notEqual(compact.topics[2].title, elongated.topics[2].title);
  assert.match(compact.topics[0].reason, /1\.08/);
  assert.match(elongated.topics[2].reason, /42\.0%/);
});

test("轮廓描述只使用可测比例，并在不同脸型方向间变化", () => {
  assert.deepEqual(describeFaceStructure({ ...base, faceRatio: 1.08, jawRatio: 0.82 }), {
    vertical: "纵向较紧凑", jaw: "下颌相对较宽",
  });
  assert.deepEqual(describeFaceStructure({ ...base, faceRatio: 1.35, jawRatio: 0.65 }), {
    vertical: "纵向较修长", jaw: "下颌相对收窄",
  });
});

test("平台链接携带建议搜索词，不携带照片", () => {
  const query = "清透玫瑰 发型 教程";
  const internationalQuery = "soft rose makeup tutorial";
  assert.equal(VIDEO_PLATFORMS.length, 12);
  for (const platform of VIDEO_PLATFORMS) {
    const url = new URL(videoSearchUrl(platform.id, query, internationalQuery));
    assert.equal(url.protocol, "https:");
    assert.ok(url.href.includes(encodeURIComponent(platform.language === "en" ? internationalQuery : query)));
    assert.ok(!url.href.includes("blob:"));
  }
});

test("妆容目录超过三种，场合与浓淡会改变推荐顺序", () => {
  assert.ok(MAKEUP_STYLES.length >= 84);
  const everyday = rankMakeupStyles(base, DEFAULT_PREFERENCES);
  const evening = rankMakeupStyles(base, { ...DEFAULT_PREFERENCES, occasion: "evening", intensity: "bold" });
  assert.equal(everyday.length, MAKEUP_STYLES.length);
  assert.notEqual(everyday[0].id, evening[0].id);
  assert.ok(everyday[0].reasons.some((reason) => reason.includes("日常")));
  assert.ok(evening[0].reasons.some((reason) => reason.includes("晚间")));
  assert.ok(everyday.every((style) => style.advancedSteps.length >= 5));
});

test("同样偏好下比例会改变候选顺序，但不强迫每张照片第一名都不同", () => {
  const compact = rankMakeupStyles({ ...base, faceRatio: 1.08 }, DEFAULT_PREFERENCES);
  const elongated = rankMakeupStyles({ ...base, faceRatio: 1.34 }, DEFAULT_PREFERENCES);
  assert.notDeepEqual(compact.slice(0, 3).map((item) => item.id), elongated.slice(0, 3).map((item) => item.id));
  assert.ok(compact[0].reasons.some((reason) => reason.includes("1.08")));
  assert.ok(elongated.slice(0, 3).some((style) => style.reasons.some((reason) => reason.includes("1.34"))));
});

test("全目录独立原创参考，配方图片与目标按同一个风格ID绑定", () => {
  assert.equal(MAKEUP_STYLES.filter((style) => style.image).length, MAKEUP_STYLES.length);
  assert.equal(new Set(MAKEUP_STYLES.map((style) => style.image)).size, MAKEUP_STYLES.length);
  const recipes = MAKEUP_STYLES.filter((style) => style.visualTargets);
  assert.equal(recipes.length, MAKEUP_STYLES.length - 8);
  const independentRecipes = recipes.filter(style => !style.referenceBaseId);
  assert.equal(new Set(independentRecipes.map((style) => style.visualTargets[0])).size, independentRecipes.length);
  for (const group of STYLE_GROUPS) assert.ok(MAKEUP_STYLES.some((style) => styleGroup(style) === group.id));
  for (const style of recipes) { assert.equal(style.image, `/references/${style.id}.webp`); assert.equal(style.visualTargets.length, 4); assert.ok(style.hairPreset); assert.ok(style.searchTerm); assert.ok(style.internationalQuery); }
});

test("可选GPT动态预选新目录候选，优先自选且缺少测量时不伪造比例", () => {
  const daily = gptStyleCandidates(base, DEFAULT_PREFERENCES);
  const night = gptStyleCandidates(base, { ...DEFAULT_PREFERENCES, occasion: "evening", intensity: "bold" });
  assert.equal(daily.length, 8);
  assert.ok(daily.some((style) => style.visualTargets));
  assert.notDeepEqual(daily.map((style) => style.id), night.map((style) => style.id));
  const chosen = gptStyleCandidates(null, DEFAULT_PREFERENCES, "editorial-blue");
  assert.equal(chosen[0].id, "editorial-blue");
  assert.equal(new Set(chosen.map((style) => style.id)).size, 8);
  assert.ok(chosen.every((style) => !style.reasons.some((reason) => /脸长|下颌|眼尾外侧|眼头附近/.test(reason))));
});

test("视频只按标题关键词排序，缺少主题词的不作为直达推荐", () => {
  const candidates = [
    { title: "普通日常化妆教程", author: "A", url: "https://www.bilibili.com/video/BV1234567890" },
    { title: "玫瑰妆详细画法教程", author: "B", url: "https://www.bilibili.com/video/BV1234567891" },
    { title: "玫瑰色口红测评", author: "C", url: "https://www.bilibili.com/video/BV1234567892" },
  ];
  const ranked = rankTutorialVideos(candidates, "玫瑰妆 教程");
  assert.equal(ranked[0].author, "B");
  assert.ok(ranked.every((video) => video.matchReason.includes("玫瑰妆")));
  assert.ok(!ranked.some((video) => video.author === "A"));
});
