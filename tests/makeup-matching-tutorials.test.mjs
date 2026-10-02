import assert from "node:assert/strict";
import test from "node:test";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles, gptStyleCandidates } from "../lib/makeup-catalog.ts";
import { createBeautyAdvice } from "../lib/beauty-advice.ts";
import { diverseRecommendations, matchPlacementNotes } from "../lib/makeup-match.ts";
import { createTutorialSearchPlans, validTutorialPlan, FACE_SEARCH_TERMS } from "../lib/tutorial-plan.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";
const metrics = { faceRatio: 1.2, lowerFace: .38, eyeSpacing: .22, eyeSpan: .2, noseWidth: .2, mouthWidth: .4, lipFullness: .1, jawRatio: .75 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);
const videos = titles => titles.map((title, index) => ({ title, author: `Test ${index}`, url: `https://www.bilibili.com/video/BV123456789${index}` }));

test("必要范围覆盖全图库，区域特色款不混入通用脸型妆；整妆不混入照片", () => {
  for (const makeup of MAKEUP_STYLES) {
    const plans = createTutorialSearchPlans(makeup, "oval", "自然发型", "full");
    const bounded = ["apricot-under-eye-blush", "grapefruit-fine-spark", "rose-lower-lip-glow"].includes(makeup.id);
    assert.deepEqual(plans.map(plan => plan.scopes.length), [3, 2, bounded ? 1 : 2]);
    assert.ok(plans.every(validTutorialPlan), makeup.id);
    assert.equal(plans[0].scopes[0].faceShape, undefined);
    assert.equal(plans[1].scopes[0].faceShape, "oval");
    assert.ok(plans[2].scopes[0].query.includes(makeup.id === "apricot-under-eye-blush" ? "眼下高颧" : bounded ? "高颧小区" : "饱满面颊"));
    assert.ok(!plans[0].scopes[0].query.includes("鹅蛋脸"));
    assert.ok(plans.every(plan => plan.scopes.every(scope => !/data:image|blob:|BMI|体重/.test(scope.query))));
  }
});

test("冷灰烟熏必须同时核对配色和技法，拒绝暖铜或只有烟熏一词", () => {
  const scope = createTutorialSearchPlans(style("cool-smoky"), "oval")[0].scopes[0];
  const items = videos(["亚洲内双烟熏妆教程 Hooded Eyes", "Bronze Seduction 铜金烟熏妆教程", "普通冷调口红测评", "冷调灰棕烟熏妆容教程", "Soft grey smokey makeup tutorial", "灰紫烟熏妆详细步骤"]);
  const results = rankTutorialVideos(items, scope.query, scope);
  assert.equal(results.length, 3);
  assert.ok(results.every(video => /灰|grey/.test(video.title)));
  assert.ok(!results.some(video => /Seduction|Hooded|测评/.test(video.title)));
});

test("鹅蛋脸发型不混入圆方脸或全脸型泛称，局部技法可单独查", () => {
  const scopes = createTutorialSearchPlans(style("cool-smoky"), "oval")[1].scopes;
  const items = videos(["圆脸方脸别再乱剪了！全脸型层次卷发教程", "化妆师必会的发型分区教程", "鹅蛋脸脸周层次自然侧分打理教程", "Oval face framing layers styling tutorial", "层次发根蓬松打理教学", "蓬松盘发卷碎发打理教学"]);
  const exact = rankTutorialVideos(items, scopes[0].query, scopes[0]);
  assert.equal(exact.length, 2);
  assert.ok(exact.every(item => /鹅蛋|Oval/.test(item.title)));
  const partial = rankTutorialVideos(items, scopes[1].query, scopes[1]);
  assert.ok(partial.some(item => item.title.includes("盘发")));
  assert.ok(!partial.some(item => item.title === "层次发根蓬松打理教学"));
  assert.ok(partial.every(item => item.matchReason.includes("非脸型匹配")));
});

test("每种轮廓要求本人对应词，不把其他轮廓标题凑进专项", () => {
  for (const shape of Object.keys(FACE_SEARCH_TERMS)) {
    const scope = createTutorialSearchPlans(style("rosy-clean"), shape)[2].scopes[0];
    const items = videos(Object.values(FACE_SEARCH_TERMS).map(terms => `${terms[0]}腮红位置与柔和修容教程`));
    const results = rankTutorialVideos(items, scope.query, scope);
    assert.equal(results.length, 1, shape);
    assert.ok(results[0].title.includes(FACE_SEARCH_TERMS[shape][0]));
  }
});

test("入门进阶改变检索词与标题优先项，但不牺牲必要妆色主题", () => {
  const beginner = createTutorialSearchPlans(style("cool-smoky"), "oval", "层次", "unspecified", "starter");
  const advanced = createTutorialSearchPlans(style("cool-smoky"), "oval", "层次", "unspecified", "advanced");
  assert.ok(beginner.every(validTutorialPlan)); assert.ok(advanced.every(validTutorialPlan));
  assert.ok(beginner.every(plan => plan.scopes.every(scope => scope.query.includes("新手") && scope.internationalQuery.includes("beginner"))));
  assert.ok(advanced.every(plan => plan.scopes.every(scope => scope.query.includes("进阶") && scope.optionalTerms.includes("advanced"))));
  assert.deepEqual(beginner[0].scopes[0].requiredGroups, advanced[0].scopes[0].requiredGroups);
});

test("反复切换不污染冻结原配方标签、脸型词和色词，每次范围始终有效", () => {
  const shapesBefore = JSON.stringify(FACE_SEARCH_TERMS);
  for (const makeup of MAKEUP_STYLES) {
    const tagsBefore = [...makeup.tags];
    const frozen = { ...makeup, tags: Object.freeze([...tagsBefore]) };
    const baseline = createTutorialSearchPlans(frozen, "oval", "层次", "unspecified", "starter");
    for (let repeat = 0; repeat < 12; repeat++) {
      const plans = createTutorialSearchPlans(frozen, "oval", "层次", "unspecified", repeat % 2 ? "advanced" : "starter");
      assert.ok(plans.every(validTutorialPlan), makeup.id);
      assert.ok(plans.every(plan => plan.scopes.every(scope => scope.optionalTerms.length === new Set(scope.optionalTerms).size)));
    }
    assert.deepEqual(makeup.tags, tagsBefore);
    const returned = createTutorialSearchPlans(frozen, "oval", "层次", "unspecified", "starter");
    returned[0].scopes[0].requiredGroups[0].push("测试污染词");
    returned[1].scopes[0].requiredGroups[0].push("其他污染词");
    returned[0].scopes[0].optionalTerms.push("结果自有词");
    assert.deepEqual(createTutorialSearchPlans(frozen, "oval", "层次", "unspecified", "starter"), baseline);
  }
  assert.equal(JSON.stringify(FACE_SEARCH_TERMS), shapesBefore);
});

test("缺少必要组、冲突色和测评被拒绝，不在空结果中补通用视频", () => {
  const scope = createTutorialSearchPlans(style("denim-wash"), "round")[0].scopes[1];
  assert.equal(rankTutorialVideos(videos(["普通化妆教程", "棕色眼影教学", "蓝色眼影开箱测评"]), scope.query, scope).length, 0);
  assert.ok(!validTutorialPlan({ topicId: "makeup", scopes: [{ query: "a".repeat(200) }] }));
});

test("真实检索暴露的口红试色、腮红美甲、剪发基础不冒充眼妆和打理教程", () => {
  const plans = createTutorialSearchPlans(style("cool-smoky"), "oval");
  const eyeScope = plans[0].scopes[1], contourScope = plans[2].scopes[1], stylingScope = plans[1].scopes[1];
  assert.equal(rankTutorialVideos(videos(["欧莱雅雾面灰豆沙口红 灰棕调烟熏玫瑰 每日一试色", "水泥灰烟熏盘大佬了？这个粉质我很服气"]), eyeScope.query, eyeScope).length, 0);
  const contour = rankTutorialVideos(videos(["腮红甲 傻瓜式晕染法", "两种腮红晕染方法教程"]), contourScope.query, contourScope);
  assert.equal(contour.length, 1); assert.ok(contour[0].title.includes("两种"));
  const styling = rankTutorialVideos(videos(["手把手教学高层次怎么剪", "剪发基础训练 水平零层次", "层次发根蓬松打理教程", "蓬松盘发脸周碎发打理教程"]), stylingScope.query, stylingScope);
  assert.equal(styling.length, 1); assert.ok(styling[0].title.includes("打理"));
});

test("消除标签数量偏差，相同偏好下专注布局不比泛化四标签吃亏", () => {
  const basic = style("milk-tea-rose");
  const catalog = [{ ...basic, id: "focused", placements: ["lift", "outerBlend"] }, { ...basic, id: "generic", placements: ["lift", "outerBlend", "horizontal", "centerFocus"] }];
  const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, catalog, "round");
  assert.equal(ranked[0].id, "focused");
  assert.ok(ranked[0].ruleScore > ranked[1].ruleScore);
});

test("眼唇气色重点和眼皮手动补充参与排序，不由照片推断眼皮类型", () => {
  const eyes = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, "oval", "unspecified", { focus: "eyes", eyelid: "open" });
  const lips = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, "oval", "unspecified", { focus: "lips", eyelid: "limited" });
  assert.notDeepEqual(eyes.slice(0, 3).map(item => item.id), lips.slice(0, 3).map(item => item.id));
  assert.ok(eyes[0].reasons.some(reason => reason.includes("突出眼妆")));
  assert.ok(lips[0].reasons.some(reason => reason.includes("突出唇妆")));
  const precision = lips.find(item => item.id === "pink-graphic");
  assert.ok(precision.cautions.some(note => note.includes("眼皮")));
  const notes = matchPlacementNotes({ focus: "lips", eyelid: "limited" }).join(" ");
  assert.match(notes, /突出唇妆/); assert.match(notes, /不改变眼裂/);
});

test("弱证据关闭自动几何，不同失真数值不制造不同的高匹配推荐", () => {
  const one = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, null, "unspecified", { geometryReliable: false });
  const two = rankMakeupStyles({ ...metrics, faceRatio: 1.55, lowerFace: .51, eyeSpacing: .3, eyeSpan: .15, jawRatio: .85, mouthWidth: .25 }, DEFAULT_PREFERENCES, MAKEUP_STYLES, null, "unspecified", { geometryReliable: false });
  assert.deepEqual(one.map(item => [item.id, item.ruleScore]), two.map(item => [item.id, item.ruleScore]));
  assert.ok(one.every(item => item.cautions.some(note => note.includes("证据受限") || note.includes("角度"))));
  const manual = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, "round", "lean", { geometryReliable: false });
  assert.ok(manual.every(item => item.reasons[0].includes("圆形")));
});

test("相近候选保留可比较的不同风格，不把所有照片固定成三套", () => {
  const first = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, "round", "full", { focus: "eyes" });
  const second = rankMakeupStyles({ ...metrics, faceRatio: 1.4 }, { ...DEFAULT_PREFERENCES, palette: "warm" }, MAKEUP_STYLES, "long", "lean", { focus: "lips" });
  assert.equal(diverseRecommendations(first)[0].id, first[0].id);
  assert.equal(new Set(diverseRecommendations(first).map(item => item.id)).size, 3);
  assert.notDeepEqual(diverseRecommendations(first).map(item => item.id), diverseRecommendations(second).map(item => item.id));
  assert.equal(first.length, MAKEUP_STYLES.length); assert.equal(second.length, MAKEUP_STYLES.length);
});

test("受限比例也停用发型修容建议，手动轮廓仍有效；GPT候选使用同一匹配上下文", () => {
  const warped = { ...metrics, faceRatio: 1.55, lowerFace: .51, eyeSpacing: .3, eyeSpan: .15, jawRatio: .85, mouthWidth: .25 };
  const one = createBeautyAdvice(metrics, style("cool-smoky"), "starter", null, "unspecified", false);
  const two = createBeautyAdvice(warped, style("cool-smoky"), "starter", null, "unspecified", false);
  assert.deepEqual(one, two);
  assert.ok(one.topics.every(topic => /证据受限/.test(topic.reason) && !/1\.55|85\.0|51\.0/.test(topic.reason)));
  const manual = createBeautyAdvice(warped, style("cool-smoky"), "starter", "round", "full", false);
  assert.ok(manual.topics[1].title.includes("圆形"));
  const context = { geometryReliable: false, focus: "lips", eyelid: "limited" };
  const ranked = rankMakeupStyles(warped, DEFAULT_PREFERENCES, MAKEUP_STYLES, null, "unspecified", context);
  const candidates = gptStyleCandidates(warped, DEFAULT_PREFERENCES, null, null, "unspecified", context);
  assert.deepEqual(candidates.map(item => item.id), ranked.slice(0, 8).map(item => item.id));
});
