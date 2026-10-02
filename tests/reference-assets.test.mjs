import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { MAKEUP_STYLES } from "../lib/makeup-catalog.ts";

test("全目录参考均为真实独立WebP文件，没有空图、重复图或错误的ID链接", async () => {
  const hashes = new Set();
  assert.ok(MAKEUP_STYLES.length >= 84);
  for (const style of MAKEUP_STYLES) {
    assert.equal(style.image, "/references/" + style.id + ".webp");
    const bytes = await readFile(new URL("../public" + style.image, import.meta.url));
    assert.equal(bytes.subarray(0, 4).toString(), "RIFF", style.id);
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP", style.id);
    const metadata = await sharp(bytes).metadata();
    assert.ok(metadata.width >= 512 && metadata.height >= 768, style.id);
    hashes.add(createHash("sha256").update(bytes).digest("hex"));
  }
  assert.equal(hashes.size, MAKEUP_STYLES.length);
});

test("新增12款保留完整PNG源图，网页WebP导出尺寸一致", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/reference-generation/2026-09-30-prompts.json", import.meta.url), "utf8"));
  for (const { id } of manifest.styles) {
    const source = new URL("../assets/reference-generation/originals/" + id + ".png", import.meta.url);
    const exported = new URL("../public/references/" + id + ".webp", import.meta.url);
    const raw = await sharp(await readFile(source)).metadata();
    const web = await sharp(await readFile(exported)).metadata();
    assert.equal(raw.format, "png", id);
    assert.equal(web.width, raw.width, id);
    assert.equal(web.height, raw.height, id);
    assert.equal(raw.width, 1024, id);
    assert.equal(raw.height, 1536, id);
  }
});
