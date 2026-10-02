import assert from "node:assert/strict";
import test from "node:test";
import { MAKEUP_STYLES } from "../lib/makeup-catalog.ts";
import { MAKEUP_TUTORIAL_BRIEFS, makeupTutorialTargets } from "../lib/makeup-tutorial-targets.ts";
import { createTutorialSearchPlans, validTutorialPlan, FACE_SEARCH_TERMS } from "../lib/tutorial-plan.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";
const style = id => MAKEUP_STYLES.find(item => item.id === id);
const scopes = (id, shape = "oval", fullness = "unspecified") => createTutorialSearchPlans(style(id), shape, "层次", fullness);
const videos = titles => titles.map((title, index) => ({ title, author: "Synthetic unit fixture", url: `https://www.bilibili.com/video/BV123456789${index}` }));

test("全部妆容有逐款眼唇检索配方，21种手动布局与学习层级不改变妆色技法", () => {
  assert.deepEqual(Object.keys(MAKEUP_TUTORIAL_BRIEFS).sort(), MAKEUP_STYLES.map(item => item.id).sort());
  assert.equal(makeupTutorialTargets("unknown-style"), null);
  assert.equal(makeupTutorialTargets("__proto__"), null);
  for (const makeup of MAKEUP_STYLES) {
    const brief = makeupTutorialTargets(makeup.id);
    assert.ok(brief, makeup.id);
    for (const shape of Object.keys(FACE_SEARCH_TERMS)) for (const fullness of ["full", "lean", "balanced"]) for (const level of ["starter", "advanced"]) {
      const plans = createTutorialSearchPlans(makeup, shape, "层次", fullness, level);
      assert.ok(plans.every(validTutorialPlan), `${makeup.id}/${shape}/${fullness}/${level}`);
      assert.ok(plans.every(plan => plan.scopes.every(scope => !/\s{2}/.test(scope.internationalQuery))));
      const [whole, eye, lip] = plans[0].scopes;
      assert.ok(eye.query.includes(brief.eyeTechnique.query));
      assert.ok(eye.internationalQuery.includes(brief.eyeColor.english));
      assert.ok(lip.internationalQuery.includes(brief.lipColor.english));
      assert.ok(lip.query.includes(brief.lipFinish.query));
      assert.equal(whole.faceShape, undefined);
      assert.deepEqual(lip.requiredGroups[2], brief.lipFinish.terms);
    }
  }
});

test("新增技法的整妆检索也要求本款颜色与画法，不把上眼影、黑睫或普通金色当成对应技法", () => {
  const cases = [
    ["petrol-reverse", "墨蓝下眼线反向晕染妆容教程", "墨蓝上眼影妆容教程"],
    ["champagne-half-cut", "香槟金半截断眼窝妆容教程", "香槟金眼影妆容教程"],
    ["burgundy-lash", "酒红莓棕睫毛膏妆容教程", "酒红眼影、黑色睫毛膏妆容教程"],
  ];
  for (const [id, positive, wrongTechnique] of cases) {
    const [whole, eye] = scopes(id)[0].scopes;
    assert.equal(whole.evidenceRegion, "eyes");
    assert.equal(rankTutorialVideos(videos([positive, wrongTechnique]), whole.query, whole).length, 1, id);
    const selected = rankTutorialVideos(videos([positive, wrongTechnique]), eye.query, eye);
    assert.deepEqual(selected.map(item => item.title), [positive], id);
    assert.ok(whole.fallbackQuery.includes(makeupTutorialTargets(id).eyeTechnique.query));
  }
  const colored = scopes("blue-lash")[0].scopes[0];
  const selected = rankTutorialVideos(videos(["Blue eyeshadow and black mascara full face makeup tutorial", "Blue mascara full face makeup tutorial"]), colored.query, colored);
  assert.deepEqual(selected.map(item => item.title), ["Blue mascara full face makeup tutorial"]);
});

test("湿烟与点线的颜色和技法必须同区域出现，不借普通干烟熏、银金属、雀斑或连续眼线凑数", () => {
  const cases = [
    ["graphite-glaze", ["炭灰湿光烟熏眼妆全妆教程", "Charcoal glossy smoky eye full face makeup tutorial"], ["炭灰哑光烟熏眼妆全妆教程", "银色金属烟熏妆容教程", "Charcoal dry smoky eye full face makeup tutorial"]],
    ["terracotta-dots", ["赤陶砖红三点眼线全妆教程", "Terracotta brick red dotted eyeliner full face makeup tutorial"], ["赤陶砖红连续下眼线全妆教程", "赤陶雀斑全妆教程", "Terracotta freckles and brown dotted eyeliner full face makeup tutorial"]],
  ];
  for (const [id, good, wrong] of cases) {
    const [whole, eyes, lips] = scopes(id)[0].scopes;
    for (const scope of [whole, eyes]) assert.deepEqual(rankTutorialVideos(videos([...good, ...wrong]), scope.query, scope).map(item => item.title).sort(), [...good].sort(), id);
    assert.ok(!/smok|eyeliner|炭灰|点线/.test(lips.internationalQuery));
  }
  assert.match(scopes("graphite-glaze")[0].scopes[2].internationalQuery, /dusty rose.*soft matte lip/);
  assert.match(scopes("terracotta-dots")[0].scopes[2].internationalQuery, /cinnamon.*satin lip/);
});

test("双调唇检索保留两种唇色和渐层技法，单一莓红唇与借用玫瑰眼影颜色均不入选", () => {
  const [whole, , lip] = scopes("berry-core-ombre")[0].scopes;
  assert.equal(whole.evidenceRegion, "lips");
  assert.equal(lip.requiredGroups.length, 4);
  assert.match(lip.query, /莓.*豆沙.*唇心双调/);
  assert.match(lip.internationalQuery, /berry.*dusty rose.*two tone ombre/);
  const titles = [
    "Berry red center dusty rose outer two tone ombre lip and full face makeup tutorial",
    "莓红唇心冷豆沙外缘双调渐层全妆教程",
    "莓红缎光唇妆容教程",
    "Dusty rose eye makeup with berry red ombre lip makeup tutorial",
    "冷豆沙单色唇妆容教程",
  ];
  for (const scope of [whole, lip]) {
    const selected = rankTutorialVideos(videos(titles), scope.query, scope);
    assert.deepEqual(selected.map(item => item.title).sort(), titles.slice(0, 2).sort());
    assert.ok(selected.every(item => item.matchReason.includes("内容需打开确认")));
  }
});

test("下眼线还要有反向或晕染技法，半截断不借用普通半截眼线名称", () => {
  const lower = scopes("petrol-reverse")[0].scopes[1];
  assert.equal(rankTutorialVideos(videos(["墨蓝下眼线硬线教程", "Navy lower eyeliner tutorial", "墨蓝下眼线反向晕染教程", "Navy lower eyeliner smudge tutorial"]), lower.query, lower).length, 2);
  const half = scopes("champagne-half-cut")[0].scopes[1];
  const selected = rankTutorialVideos(videos(["香槟金半截眼线教程", "香槟金半截断眼窝教程", "Champagne half cut crease tutorial"]), half.query, half);
  assert.deepEqual(selected.map(item => item.title).sort(), ["香槟金半截断眼窝教程", "Champagne half cut crease tutorial"].sort());
});

test("整妆区域核对字段不能被附到局部技法，也不接受任意区域名", () => {
  const plans = scopes("burgundy-lash");
  assert.ok(validTutorialPlan(plans[0]));
  const invalidLocal = structuredClone(plans[0]); invalidLocal.scopes[1].evidenceRegion = "eyes";
  assert.ok(!validTutorialPlan(invalidLocal));
  const invalidRegion = structuredClone(plans[0]); invalidRegion.scopes[0].evidenceRegion = "skin";
  assert.ok(!validTutorialPlan(invalidRegion));
});

test("英文局部检索不复制整套妆容的其他区域，日晒铜棕唇色仍是肉桂焦糖", () => {
  const redEyes = scopes("vintage-red")[0].scopes[1];
  assert.match(redEyes.internationalQuery, /brown fine eyeliner/);
  assert.doesNotMatch(redEyes.internationalQuery, /red|lip|vintage/);
  const smokyLips = scopes("cool-smoky")[0].scopes[2];
  assert.match(smokyLips.internationalQuery, /dusty rose mauve soft matte lip/);
  assert.doesNotMatch(smokyLips.internationalQuery, /smok|eye/);
  const bronzeLips = scopes("bronze-terra")[0].scopes[2];
  assert.match(bronzeLips.query, /肉桂.*焦糖棕.*缎光/);
  assert.doesNotMatch(bronzeLips.internationalQuery, /bronze|terracotta|eye/);
  assert.match(scopes("nineties-brown")[0].scopes[2].internationalQuery, /lip liner gradient/);
});

test("基础灰米留白、禁止烟熏与其他区域颜色不覆盖蓝睫、薄荷线、几何线和局部亮点", () => {
  const expected = [["blue-lash", /blue mascara lashes/], ["mint-liner", /mint green fine eyeliner/], ["graphic-cobalt", /blue graphic eyeliner/], ["pink-graphic", /pink graphic eyeliner/], ["magenta-halo", /magenta halo eyeshadow/], ["icy-inner-corner", /inner corner highlight/]];
  for (const [id, expression] of expected) assert.match(scopes(id)[0].scopes[1].internationalQuery, expression, id);
  assert.doesNotMatch(scopes("clean-skin")[0].scopes[1].internationalQuery, /smok/);
  const eye = scopes("blue-lash")[0].scopes[1];
  const results = rankTutorialVideos(videos(["Blue mascara lashes tutorial", "蓝色眼影新手教程", "宝蓝睫毛膏上妆教程"]), eye.query, eye);
  assert.equal(results.length, 2);
  assert.ok(results.every(item => /mascara|睫毛膏/.test(item.title)));
});

test("唇妆缺少或冲突质地不能入选，豆沙不因为一个红字被当成正红唇", () => {
  const matte = scopes("soft-korean")[0].scopes[2];
  const results = rankTutorialVideos(videos(["豆沙口红教程", "豆沙光泽唇教程", "豆沙柔雾唇妆教程", "Dusty rose soft matte lip tutorial", "正红哑光口红教程"]), matte.query, matte);
  assert.equal(results.length, 2);
  assert.ok(results.every(item => /柔雾|matte/.test(item.title)));
  const custom = createTutorialSearchPlans({ name: "自定义豆沙", searchTerm: "豆沙妆", visualTargets: ["棕色眼影，避免烟熏", "原眉形", "玫瑰腮红", "豆沙棕缎光唇，不涂正红哑光"] })[0].scopes;
  assert.doesNotMatch(custom[1].internationalQuery, /smok/);
  assert.match(custom[2].internationalQuery, /brown.*satin lip/);
  assert.doesNotMatch(custom[2].internationalQuery, /red|matte/);
});

test("轮廓结构和本款实际发型技法分开；长脸耳侧、圆脸发根和方脸柔卷不替换已选盘发", () => {
  const long = scopes("cool-smoky", "long", "lean");
  assert.match(long[1].scopes[0].internationalQuery, /side part ear level side volume/);
  assert.match(long[1].scopes[1].internationalQuery, /textured messy bun/);
  assert.ok(long[1].scopes.every(item => !/root volume/.test(item.internationalQuery)));
  assert.match(long[2].scopes[1].internationalQuery, /lean cheeks horizontal blush placement/);
  assert.match(scopes("cool-smoky", "round", "full")[1].scopes[0].internationalQuery, /root volume/);
  assert.match(scopes("cool-smoky", "round", "full")[2].scopes[1].internationalQuery, /full cheeks diagonal lifted blush/);
  assert.match(scopes("cool-smoky", "square")[1].scopes[0].internationalQuery, /jaw framing layers soft waves/);
  assert.match(scopes("cool-smoky", "square")[1].scopes[1].internationalQuery, /textured messy bun/);
});

test("英文局部eye makeup不冒充整妆，Heart-shaped与heart shaped是同一标题别名", () => {
  const whole = scopes("cool-smoky")[0].scopes[0];
  const results = rankTutorialVideos(videos(["Cool grey smoky eye makeup tutorial", "Cool grey smoky eye makeup routine", "Cool grey smoky full face makeup tutorial", "Grey smokey eye makeup and full face makeup tutorial"]), whole.query, whole);
  assert.equal(results.length, 2);
  assert.ok(results.every(item => /full face/.test(item.title)));
  const hair = scopes("cool-smoky", "heart")[1].scopes[0];
  assert.equal(rankTutorialVideos(videos(["Heart-shaped face framing layers styling tutorial"]), hair.query, hair).length, 1);
});

test("明确分段的标题不能借用另一区域的颜色或技法，通过必要主题也仍标注未验证内容", () => {
  const lip = scopes("soft-korean")[0].scopes[2];
  const lipResults = rankTutorialVideos(videos(["玫瑰眼妆，正红哑光口红教程", "Rose eye makeup with red matte lip tutorial", "Rose eye makeup with dusty rose matte lip tutorial", "豆沙哑光唇妆教程"]), lip.query, lip);
  assert.equal(lipResults.length, 2);
  assert.ok(lipResults.every(item => /dusty rose matte lip|豆沙哑光/.test(item.title)));
  const eye = scopes("blue-lash")[0].scopes[1];
  const eyeResults = rankTutorialVideos(videos(["蓝色眼影、黑色睫毛膏教程", "Blue eyeshadow and black mascara tutorial", "Blue eyeshadow and blue mascara tutorial", "蓝色睫毛膏教程"]), eye.query, eye);
  assert.equal(eyeResults.length, 2);
  assert.ok(eyeResults.every(item => /blue mascara|蓝色睫毛膏/.test(item.title)));
  assert.ok([...eyeResults, ...lipResults].every(item => item.matchReason.includes("内容需打开确认")));
});
