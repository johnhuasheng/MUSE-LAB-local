import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { verifyChatGPTIdentity } from "./chatgpt-identity.mjs";

// The browser never receives OAuth credentials. This service is only reachable on
// this computer and accepts requests from the MUSE LAB page launched alongside it.
const HOST = "127.0.0.1";
const PORT = 8766;
const SITE_ORIGIN = process.env.MUSE_LAB_SITE_ORIGIN;
const RESOURCE = "https://api.openai.com/v1";
const AUTH_ORIGIN = "https://auth.openai.com";
const TOKEN_URL = `${AUTH_ORIGIN}/api/accounts/oauth/token`;
const CONFIG_PATH = join(process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local"), "MUSE-LAB", "chatgpt-client.json");
const MAX_BODY = 6 * 1024 * 1024;
let config;
let session = null;
let pending = null;
let jwksCache = null;
let loginError = null;
let loginStage = "idle";
let refreshPromise = null;

function randomUrlSafe(size = 32) { return randomBytes(size).toString("base64url"); }
function safeUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url.hostname)) return null;
    return url.href;
  } catch { return null; }
}
function json(response, status, payload, extra = {}) {
  const body = JSON.stringify(payload);
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra });
  response.end(body);
}
function errorMessage(error) { return error instanceof Error ? error.message : String(error); }
function originHeaders(request) {
  return request.headers.origin === SITE_ORIGIN
    ? { "Access-Control-Allow-Origin": SITE_ORIGIN, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" }
    : null;
}
async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Error("照片请求太大，请换用更小的照片。");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
async function saveConfig() {
  await mkdir(dirname(CONFIG_PATH), { recursive: true });
  const temporary = `${CONFIG_PATH}.${process.pid}.tmp`;
  await writeFile(temporary, JSON.stringify(config), { mode: 0o600 });
  await rename(temporary, CONFIG_PATH);
}
async function loadConfig() {
  try { config = JSON.parse(await readFile(CONFIG_PATH, "utf8")); } catch { config = null; }
  if (!config || typeof config.hostId !== "string" || !config.hostId.startsWith("urn:uuid:")) {
    config = { hostId: `urn:uuid:${randomUUID()}`, clientId: null, subject: null, email: null };
    await saveConfig();
  }
}
async function loadJwks() {
  const discoveryResponse = await fetch(`${AUTH_ORIGIN}/.well-known/openid-configuration`, { signal: AbortSignal.timeout(10000) });
  if (!discoveryResponse.ok) throw new Error("无法取得 ChatGPT 身份验证配置。");
  const discovery = await discoveryResponse.json();
  const jwksUrl = new URL(discovery.jwks_uri);
  if (jwksUrl.origin !== AUTH_ORIGIN) throw new Error("ChatGPT 身份公钥地址异常。");
  const keyResponse = await fetch(jwksUrl, { signal: AbortSignal.timeout(10000) });
  if (!keyResponse.ok) throw new Error("无法取得 ChatGPT 身份公钥。");
  jwksCache = { keys: (await keyResponse.json()).keys, expires: Date.now() + 3600_000 };
}
async function verifyIdToken(token, clientId, nonce) {
  return verifyChatGPTIdentity(token, { clientId, nonce, issuer: AUTH_ORIGIN, getKeys: async (forceRefresh) => {
    if (forceRefresh || !jwksCache || jwksCache.expires < Date.now()) await loadJwks();
    return jwksCache.keys;
  } });
}
async function exchangeToken(parameters) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(parameters),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`ChatGPT 授权交换失败（${data.error || response.status}）。请重新连接。`);
  return data;
}
function closePending() {
  if (!pending) return;
  clearTimeout(pending.timer);
  pending.listener.close();
  pending = null;
}
async function beginLogin() {
  closePending();
  loginError = null;
  loginStage = "waiting";
  const state = randomUrlSafe();
  const nonce = randomUrlSafe();
  const verifier = randomUrlSafe(48);
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const listener = createServer(async (request, response) => {
    if (!request.url?.startsWith("/auth/callback?")) { response.writeHead(404); response.end(); return; }
    const url = new URL(request.url, `http://${HOST}`);
    if (!pending || pending.state !== state || url.searchParams.get("state") !== state) { response.writeHead(400); response.end("Invalid authorization state"); return; }
    const active = pending;
    clearTimeout(active.timer);
    pending = null;
    loginStage = "exchanging";
    let outcome = "connected";
    try {
      const oauthError = url.searchParams.get("error");
      if (oauthError) throw new Error(oauthError === "access_denied" ? "你没有授权 ChatGPT 方案用量。" : `ChatGPT 授权失败：${oauthError}`);
      const code = url.searchParams.get("code");
      const returnedClientId = url.searchParams.get("client_id");
      const clientId = active.requestedClientId === "dynamic_agent_client" ? returnedClientId : active.requestedClientId;
      if (!code || !clientId || (returnedClientId && active.requestedClientId !== "dynamic_agent_client" && returnedClientId !== clientId)) {
        throw new Error("ChatGPT 授权回调缺少有效的注册信息。");
      }
      // Keep the issued client ID even if this one-time code later expires.
      if (active.requestedClientId === "dynamic_agent_client") { config.clientId = clientId; await saveConfig(); }
      const token = await exchangeToken({ grant_type: "authorization_code", client_id: clientId,
        code, code_verifier: verifier, redirect_uri: active.redirectUri, resource: RESOURCE });
      loginStage = "verifying";
      const claims = await verifyIdToken(token.id_token, clientId, nonce);
      if (config.subject && config.subject !== claims.sub && active.requestedClientId !== "dynamic_agent_client") {
        throw new Error("登录账号与原连接不一致，请先断开旧账号。");
      }
      const scopes = String(token.scope || "").split(/\s+/);
      if (!scopes.includes("chatgpt.tokens.use.direct")) throw new Error("此账号未授予 ChatGPT 方案用量权限。");
      if (typeof token.access_token !== "string") throw new Error("ChatGPT 没有返回访问凭据。");
      config = { ...config, clientId, subject: claims.sub, email: claims.email || null };
      await saveConfig();
      session = { accessToken: token.access_token, refreshToken: token.refresh_token || null,
        expiresAt: Date.now() + Number(token.expires_in || 3600) * 1000, clientId,
        email: claims.email || "已连接", subject: claims.sub, scopes, model: null, models: [] };
      loginStage = "models";
      try { await discoverModels(); }
      catch (error) {
        // A temporary model-catalog failure is not a failed identity. Keep the
        // verified grant, and retry the catalog before the next AI request.
        loginError = `账号已授权，但模型列表暂未取得：${errorMessage(error)} 上传或重试分析时会再次获取。`;
        console.warn(`MUSE LAB ChatGPT models: ${loginError}`);
      }
      loginStage = "connected";
    } catch (error) {
      outcome = "error";
      loginError = errorMessage(error);
      loginStage = "error";
      console.warn(`MUSE LAB ChatGPT sign-in: ${errorMessage(error)}`);
    }
    response.writeHead(302, { Location: `${SITE_ORIGIN}/?chatgpt=${outcome}#analyze`, "Cache-Control": "no-store" });
    response.end();
    listener.close();
  });
  await new Promise((resolve, reject) => listener.once("error", reject).listen(0, HOST, resolve));
  const redirectUri = `http://${HOST}:${listener.address().port}/auth/callback`;
  const requestedClientId = config.clientId || "dynamic_agent_client";
  const timer = setTimeout(() => {
    closePending();
    loginStage = "error";
    loginError = "授权窗口等待超过 5 分钟。请关闭旧授权页，再点击 Continue with ChatGPT。";
  }, 5 * 60_000);
  pending = { listener, state, nonce, verifier, redirectUri, requestedClientId, timer };
  const url = new URL(`${AUTH_ORIGIN}/api/accounts/authorize`);
  const fields = { client_id: requestedClientId, response_type: "code", redirect_uri: redirectUri,
    scope: "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct", resource: RESOURCE,
    state, nonce, code_challenge_method: "S256", code_challenge: challenge, ext_agent_host_id: config.hostId };
  if (requestedClientId === "dynamic_agent_client") fields.agent_name_hint = "MUSE LAB";
  else if (config.email) fields.login_hint = config.email;
  for (const [key, value] of Object.entries(fields)) url.searchParams.set(key, value);
  return url.href;
}
async function ensureToken() {
  if (!session) throw new Error("请先连接 ChatGPT。");
  if (session.expiresAt > Date.now() + 60_000) return session.accessToken;
  if (!session.refreshToken) { session = null; throw new Error("ChatGPT 登录已过期，请重新连接。"); }
  if (!refreshPromise) {
    const refreshing = session;
    refreshPromise = (async () => {
      const token = await exchangeToken({ grant_type: "refresh_token", client_id: refreshing.clientId,
        refresh_token: refreshing.refreshToken, resource: RESOURCE });
      if (session !== refreshing) throw new Error("ChatGPT 连接已改变，请重试。");
      if (!token.access_token || !token.refresh_token) { session = null; throw new Error("ChatGPT 登录已失效，请重新连接。"); }
      session = { ...refreshing, accessToken: token.access_token, refreshToken: token.refresh_token,
        expiresAt: Date.now() + Number(token.expires_in || 3600) * 1000,
        scopes: token.scope ? String(token.scope).split(/\s+/) : refreshing.scopes };
      return session.accessToken;
    })().finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}
async function discoverModels() {
  const response = await fetch(`${RESOURCE}/models`, { headers: { Authorization: `Bearer ${await ensureToken()}` }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`无法取得 ChatGPT 可用模型（${response.status}）。`);
  const payload = await response.json();
  const models = (payload.models || payload.data || []).filter((item) => item.visibility === "list" && typeof (item.slug || item.id) === "string")
    .map((item) => ({ slug: item.slug || item.id, name: item.display_name || item.slug || item.id }));
  if (!models.length) throw new Error("该账号当前没有可用于此应用的模型。");
  session.models = models;
  session.model = ["gpt-6.1-sol", "gpt-6-astra", "gpt-6-sol"].find((slug) => models.some((item) => item.slug === slug)) || models[0].slug;
}
function outputText(response) {
  return (response?.output || []).filter((item) => item.type === "message")
    .flatMap((item) => item.content || []).filter((item) => item.type === "output_text").map((item) => item.text || "").join("\n");
}
function sourcesFromResponse(response) {
  const sources = [];
  for (const item of response?.output || []) {
    for (const content of item.content || []) {
      for (const annotation of content.annotations || []) {
        const url = safeUrl(annotation.url);
        if (annotation.type === "url_citation" && url && !sources.some((source) => source.url === url)) {
          sources.push({ url, title: String(annotation.title || new URL(url).hostname).slice(0, 130) });
        }
      }
    }
  }
  return sources.slice(0, 12);
}
async function responseRequest(input, useWeb = false) {
  if (!session?.model) await discoverModels();
  const payload = { model: session.model, input, store: false, stream: true };
  if (useWeb) { payload.tools = [{ type: "web_search" }]; payload.include = ["web_search_call.results"]; }
  const result = await fetch(`${RESOURCE}/responses`, { method: "POST",
    headers: { Authorization: `Bearer ${await ensureToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(120000) });
  if (!result.ok) {
    const body = await result.json().catch(() => ({}));
    throw new Error(`ChatGPT 请求未完成（${body.error?.code || result.status}）。`);
  }
  const reader = result.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed = null;
  let failure = null;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    buffer = buffer.replace(/\r\n/g, "\n");
    let boundary;
    while ((boundary = buffer.indexOf("\n\n")) >= 0) {
      const chunk = buffer.slice(0, boundary).replace(/\r/g, "");
      buffer = buffer.slice(boundary + 2);
      const dataLine = chunk.split("\n").filter((line) => line.startsWith("data: ")).map((line) => line.slice(6)).join("\n");
      if (!dataLine || dataLine === "[DONE]") continue;
      let event;
      try { event = JSON.parse(dataLine); } catch { continue; }
      if (event.type === "response.completed") completed = event.response;
      if (event.type === "response.failed" || event.type === "response.incomplete") failure = event.response?.error?.code || event.type;
    }
  }
  if (failure) throw new Error(`ChatGPT 请求未完成（${failure}）。`);
  if (!completed) throw new Error("ChatGPT 连接中断，未收到完成结果。");
  return completed;
}
function trimmedList(value, max = 5) {
  return Array.isArray(value) ? value.filter((item) => typeof item === "string").map((item) => item.slice(0, 180)).slice(0, max) : [];
}
function parseAdvice(text, allowedIds) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  const raw = JSON.parse(cleaned.slice(cleaned.indexOf("{"), cleaned.lastIndexOf("}") + 1));
  if (!raw || typeof raw.overview !== "string") throw new Error("GPT 返回的建议格式不完整，请重试。");
  const styles = Array.isArray(raw.styles) ? raw.styles.filter((item) => allowedIds.has(item?.id)).slice(0, 3).map((item) => ({
    id: String(item.id || "").slice(0, 50), reason: String(item.reason || "").slice(0, 220),
    steps: trimmedList(item.steps, 4), query: String(item.query || "").slice(0, 90),
  })) : [];
  if (!styles.length) throw new Error("GPT 没有返回有效的妆容方向，请重试。");
  return { overview: raw.overview.slice(0, 500), observations: trimmedList(raw.observations, 4),
    styles, hair: trimmedList(raw.hair, 3), caveat: String(raw.caveat || "仅供妆发尝试参考，不是准确度或审美评分。").slice(0, 220) };
}
async function analyze(body) {
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.image || "") ||
      !body.metrics || typeof body.metrics !== "object") throw new Error("照片或本地分析数据不完整。");
  const styles = Array.isArray(body.styles) ? body.styles.slice(0, 8).map((item) => ({ id: item.id, name: item.name, description: item.description })) : [];
  const prompt = `你是妆容与发型学习助手。观察照片；如果提供了本地关键点比例，可以作为粗略参考，若比例为空则仅依据可见内容给保守建议。不要声称能科学判断最适合、颜值、年龄、种族、疾病或肤质。照片本身可能已经化妆；只描述可见特征和不确定性。不要改变人物身份。请用中文严格返回 JSON 对象，不要 Markdown：{ "overview": "一段综合建议", "observations": ["最多3条可见观察"], "styles": [{"id":"从提供的风格id中选","reason":"为何可尝试","steps":["具体上妆步骤"],"query":"中文视频教程搜索词"}], "hair": ["最多3条可尝试发型或脸周修饰"], "caveat": "局限性" }。styles 给出 3 个不同风格，按照片和用户偏好排序，不要给百分比。用户偏好：${JSON.stringify(body.preferences || {})}。本地相对比例（非诊断，可为空）：${JSON.stringify(body.metrics)}。可选风格：${JSON.stringify(styles)}。`;
  const response = await responseRequest([{ role: "user", content: [{ type: "input_text", text: prompt }, { type: "input_image", image_url: body.image, detail: "auto" }] }]);
  return { advice: parseAdvice(outputText(response), new Set(styles.map((style) => style.id))), model: session.model };
}
async function searchTutorials(body) {
  const queries = trimmedList(body.queries, 3).filter((query) => query.length <= 90);
  if (!queries.length) throw new Error("请先生成妆容建议。");
  const response = await responseRequest([{ role: "user", content: [{ type: "input_text", text:
    `请联网查找与这些妆发关键词有关的公开视频教程页面，并给出实际来源引用链接。优先教程而非商品页，不要编造链接；未查到就说明。关键词：${queries.join("；")}` }] }], true);
  return { summary: outputText(response).slice(0, 1200), sources: sourcesFromResponse(response), model: session.model };
}
async function handle(request, response) {
  const cors = originHeaders(request);
  if (!cors) { json(response, 403, { error: "仅允许从本机 MUSE LAB 页面访问。" }); return; }
  if (request.method === "OPTIONS") { response.writeHead(204, cors); response.end(); return; }
  const url = new URL(request.url, `http://${HOST}:${PORT}`);
  try {
    if (request.method === "GET" && url.pathname === "/status") {
      json(response, 200, { connected: Boolean(session), email: session?.email || null,
        model: session?.model || null, models: session?.models || [], clientRegistered: Boolean(config.clientId),
        loginPending: ["waiting", "exchanging", "verifying", "models"].includes(loginStage),
        loginStage: { waiting: "请在新窗口完成账号选择和授权…", exchanging: "已收到授权，正在交换本次凭据…",
          verifying: "正在核验 ChatGPT 返回的身份…", models: "身份已核验，正在取得可用模型…" }[loginStage] || null,
        loginError }, cors);
    } else if (request.method === "POST" && url.pathname === "/login") {
      json(response, 200, { url: await beginLogin() }, cors);
    } else if (request.method === "POST" && url.pathname === "/disconnect") {
      closePending();
      session = null;
      loginError = null;
      loginStage = "idle";
      json(response, 200, { connected: false }, cors);
    } else if (request.method === "POST" && url.pathname === "/analyze") {
      json(response, 200, await analyze(await readJson(request)), cors);
    } else if (request.method === "POST" && url.pathname === "/search") {
      json(response, 200, await searchTutorials(await readJson(request)), cors);
    } else {
      json(response, 404, { error: "未找到接口。" }, cors);
    }
  } catch (error) { json(response, 400, { error: errorMessage(error) }, cors); }
}

if (!SITE_ORIGIN || !/^http:\/\/localhost:\d+$/.test(SITE_ORIGIN)) throw new Error("MUSE_LAB_SITE_ORIGIN is required.");
await loadConfig();
createServer((request, response) => { void handle(request, response); }).listen(PORT, HOST, () => {
  console.log(`MUSE LAB ChatGPT bridge: http://${HOST}:${PORT} (local only)`);
});
