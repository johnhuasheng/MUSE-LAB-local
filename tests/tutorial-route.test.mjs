import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { MAKEUP_STYLES } from "../lib/makeup-catalog.ts";
import { createTutorialSearchPlans } from "../lib/tutorial-plan.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/lib/")) return nextResolve(new URL(`../lib/${specifier.slice(6)}.ts`, import.meta.url).href, context);
  return nextResolve(specifier, context);
} });
const { POST } = await import("../app/api/tutorial-videos/route.ts");
const plansFor = () => createTutorialSearchPlans(MAKEUP_STYLES.find(style => style.id === "cool-smoky"), "oval");
const requestFor = plans => new Request("http://localhost/api/tutorial-videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ queries: plans.map(plan => plan.scopes[0].query), searchPlans: plans }) });
const titles = ["冷调灰棕烟熏妆容 眼妆详细教程", "铜金日晒烟熏眼妆教程", "鹅蛋脸脸周层次发型打理教程", "圆脸方脸全脸型层次发型教程", "鹅蛋脸腮红位置与柔和修容教程", "腮红甲晕染教程", "高层次剪发基础教程", "灰玫瑰半哑光唇妆教程", "灰棕调烟熏玫瑰口红 每日一试色"];
const payload = () => ({ code: 0, data: { result: titles.map((title, index) => ({ title: `<em>${title}</em>`, author: "合成接口测试（非真实创作者）", bvid: `BV123456789${index}` })) } });

test("真实路由返回7组独立筛选结果，不混入暖色、美甲、试色或剪发", async () => {
  const originalFetch = globalThis.fetch;
  const requested = [];
  globalThis.fetch = async url => { requested.push(new URL(url).searchParams.get("keyword")); return Response.json(payload()); };
  try {
    const response = await POST(requestFor(plansFor()));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result.scopeResults.map(scopes => scopes.length), [3, 2, 2]);
    const all = result.scopeResults.flat().flatMap(scope => scope.videos);
    assert.ok(all.length);
    assert.ok(all.every(video => !/铜金|腮红甲|口红.*试色|高层次剪发/.test(video.title)));
    assert.ok(all.every(video => !video.title.includes("<em>")));
    assert.ok(result.scopeResults[1][0].videos.every(video => video.title.includes("鹅蛋")));
    for (const scope of result.scopeResults.flat()) {
      assert.equal(scope.retrieval.candidateCount, titles.length);
      assert.equal(scope.retrieval.shownCount, scope.videos.length);
      assert.ok(Number.isFinite(Date.parse(scope.retrieval.checkedAt)));
    }
    assert.ok(!JSON.stringify(requested).includes("data:image"));
  } finally { globalThis.fetch = originalFetch; }
});

test("接口拒绝无效范围和过长词，不进行外部请求", async () => {
  const originalFetch = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error("must not call"); };
  try {
    const plans = plansFor(); plans[0].scopes[0].query = "x".repeat(120);
    assert.equal((await POST(requestFor(plans))).status, 400);
    assert.equal(calls, 0);
  } finally { globalThis.fetch = originalFetch; }
});
test("外深内浅五项必要证据可通过真实路由，歧义名称与反向唇心不能入选", async () => {
  const originalFetch = globalThis.fetch;
  const good = "深雾玫 浅灰玫 外深内浅 缎光唇 妆容 教程";
  const wrong = ["深雾玫 浅灰玫 Reverse ombre 缎光唇妆容 tutorial", "深雾玫 浅灰玫 内深外浅 缎光唇 妆容 教程"];
  globalThis.fetch = async () => Response.json({ code: 0, data: { result: [good, ...wrong].map((title, i) => ({ title, author: "合成路由测试，非真实视频", bvid: `BV123456789${i}` })) } });
  try {
    const plans = createTutorialSearchPlans(MAKEUP_STYLES.find(item => item.id === "mauve-reverse-ombre"), "oval");
    const response = await POST(requestFor(plans)); assert.equal(response.status, 200);
    const result = await response.json();
    for (const scope of result.scopeResults[0].filter(scope => ["whole", "lips"].includes(scope.id))) assert.deepEqual(scope.videos.map(video => video.title), [good]);
  } finally { globalThis.fetch = originalFetch; }
});

test("合法搜索没有结果时只尝试一次短主题召回，仍严格过滤", async () => {
  const originalFetch = globalThis.fetch; const calls = [];
  const plans = plansFor();
  for (const [index, scope] of plans.flatMap(plan => plan.scopes).entries()) { scope.query = `空结果主主题 ${index}`; scope.fallbackQuery = `短主题 ${index}`; }
  globalThis.fetch = async url => { const query = new URL(url).searchParams.get("keyword"); calls.push(query); return Response.json(query.startsWith("短主题") ? payload() : { code: 0, data: { result: [] } }); };
  try {
    const result = await (await POST(requestFor(plans))).json();
    assert.equal(calls.length, 14);
    assert.ok(result.scopeResults[0][0].videos.length > 0);
    assert.ok(result.scopeResults[0][0].videos.every(video => video.title.includes("冷调")));
    assert.ok(result.scopeResults.flat().every(scope => scope.retrieval.fallbackUsed && scope.retrieval.candidateCount === titles.length));
  } finally { globalThis.fetch = originalFetch; }
});

test("平台拒绝时不换词重试、不绕过限制，返回不可用并保留搜索入口", async () => {
  const originalFetch = globalThis.fetch; let calls = 0;
  const plans = plansFor();
  for (const [index, scope] of plans.flatMap(plan => plan.scopes).entries()) { scope.query = `拒绝请求 ${index}`; scope.fallbackQuery = `不得重试 ${index}`; }
  globalThis.fetch = async () => { calls++; return new Response("blocked", { status: 412 }); };
  try {
    const result = await (await POST(requestFor(plans))).json();
    assert.equal(calls, 7); assert.equal(result.available, false);
    assert.ok(result.scopeResults.flat().every(scope => !scope.available && !scope.videos.length));
    assert.ok(result.scopeResults.flat().every(scope => scope.retrieval === undefined));
  } finally { globalThis.fetch = originalFetch; }
});
