import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import test from "node:test";
import { verifyChatGPTIdentity } from "../scripts/chatgpt-identity.mjs";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const key = { ...publicKey.export({ format: "jwk" }), kid: "test-key", alg: "RS256", use: "sig" };
const now = Date.now();
const seconds = Math.floor(now / 1000);
const base = { iss: "https://auth.openai.com", aud: "test-client", nonce: "test-nonce", sub: "test-account", iat: seconds, exp: seconds + 3600 };
const options = { clientId: base.aud, nonce: base.nonce, issuer: base.iss, now, getKeys: async () => [key] };
function token(overrides = {}, signingKey = privateKey, headerOverrides = {}) {
  const header = Buffer.from(JSON.stringify({ alg: "RS256", kid: "test-key", ...headerOverrides })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ ...base, ...overrides })).toString("base64url");
  const value = `${header}.${payload}`;
  return `${value}.${sign("RSA-SHA256", Buffer.from(value), signingKey).toString("base64url")}`;
}
test("接受签名和本次交易的身份均有效的 ID token", async () => {
  assert.equal((await verifyChatGPTIdentity(token(), options)).sub, base.sub);
  assert.equal((await verifyChatGPTIdentity(token({ aud: [base.aud] }), options)).sub, base.sub);
});
for (const [code, overrides] of [
  ["issuer_mismatch", { iss: "https://example.invalid" }],
  ["audience_mismatch", { aud: "different-client" }],
  ["nonce_missing", { nonce: undefined }],
  ["nonce_mismatch", { nonce: "another-transaction" }],
  ["token_expired", { exp: seconds - 60 }],
  ["token_time_invalid", { iat: seconds + 60 }],
  ["subject_missing", { sub: "" }],
  ["authorized_party_mismatch", { aud: [base.aud, "another-app"] }],
]) {
  test(`拒绝 ${code}，且错误不泄露身份或令牌`, async () => {
    await assert.rejects(verifyChatGPTIdentity(token(overrides), options), (error) => {
      assert.equal(error.code, code);
      assert.ok(!error.message.includes(base.sub));
      assert.ok(!error.message.includes(base.nonce));
      return true;
    });
  });
}
test("拒绝伪造签名", async () => {
  const other = generateKeyPairSync("rsa", { modulusLength: 2048 });
  await assert.rejects(verifyChatGPTIdentity(token({}, other.privateKey), options), { code: "signature_invalid" });
});
test("遇到新公钥编号时重新读取公钥", async () => {
  const refreshes = [];
  await verifyChatGPTIdentity(token(), { ...options, getKeys: async (refresh) => {
    refreshes.push(refresh); return refresh ? [key] : [];
  } });
  assert.deepEqual(refreshes, [false, true]);
});
