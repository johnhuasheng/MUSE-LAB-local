import { createPublicKey, timingSafeEqual, verify } from "node:crypto";

export class ChatGPTIdentityError extends Error {
  constructor(code, message) {
    super(`${message}（${code}）。`);
    this.code = code;
  }
}

const fail = (code, message) => { throw new ChatGPTIdentityError(code, message); };

// Values from the token are never returned in diagnostics. Do not weaken any
// identity check to recover from a provider-side or integration error.
export async function verifyChatGPTIdentity(token, { clientId, nonce, issuer, getKeys, now = Date.now() }) {
  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 3) fail("id_token_missing", "ChatGPT 没有返回可验证的身份信息");
  let header, claims;
  try {
    header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch { fail("id_token_invalid", "ChatGPT 身份信息格式无效"); }
  if (header?.alg !== "RS256" || typeof header.kid !== "string") fail("signature_algorithm", "ChatGPT 身份签名格式不受支持");
  let keys = await getKeys(false);
  let key = keys?.find((item) => item.kid === header.kid && item.kty === "RSA" && (!item.use || item.use === "sig") && (!item.alg || item.alg === "RS256"));
  if (!key) {
    keys = await getKeys(true);
    key = keys?.find((item) => item.kid === header.kid && item.kty === "RSA" && (!item.use || item.use === "sig") && (!item.alg || item.alg === "RS256"));
  }
  if (!key || !verify("RSA-SHA256", Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey({ key, format: "jwk" }), Buffer.from(parts[2], "base64url"))) {
    fail("signature_invalid", "ChatGPT 身份签名未通过验证");
  }
  if (!claims || claims.iss !== issuer) fail("issuer_mismatch", "ChatGPT 身份发行方不匹配，请重新连接");
  if (claims.aud !== clientId && !(Array.isArray(claims.aud) && claims.aud.includes(clientId))) {
    fail("audience_mismatch", "ChatGPT 身份中的应用编号不匹配，请重新连接");
  }
  if (Array.isArray(claims.aud) && claims.aud.length > 1 && claims.azp !== clientId) fail("authorized_party_mismatch", "ChatGPT 身份中的授权应用不匹配");
  if (typeof claims.nonce !== "string") fail("nonce_missing", "ChatGPT 身份中缺少本次登录校验值，暂不能接受此授权");
  const returnedNonce = Buffer.from(claims.nonce);
  const expectedNonce = Buffer.from(nonce);
  if (returnedNonce.length !== expectedNonce.length || !timingSafeEqual(returnedNonce, expectedNonce)) {
    fail("nonce_mismatch", "ChatGPT 本次登录校验值不匹配，请关闭旧授权页后重新连接");
  }
  const seconds = Math.floor(now / 1000);
  const tolerance = 5; // The small clock-skew tolerance used in OpenAI's example.
  if (!Number.isFinite(claims.exp) || claims.exp <= seconds - tolerance) fail("token_expired", "ChatGPT 身份已过期，请检查本机时间并重新连接");
  if (!Number.isFinite(claims.iat) || claims.iat > seconds + tolerance || (Number.isFinite(claims.nbf) && claims.nbf > seconds + tolerance)) {
    fail("token_time_invalid", "ChatGPT 身份时间无效，请检查本机时间");
  }
  if (typeof claims.sub !== "string" || !claims.sub) fail("subject_missing", "ChatGPT 身份缺少账号标识");
  return claims;
}
