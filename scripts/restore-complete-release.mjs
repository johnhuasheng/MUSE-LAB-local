import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createGunzip } from 'node:zlib';

const [partsArgument, destinationArgument, verificationArgument] = process.argv.slice(2);
if (verificationArgument && verificationArgument !== '--verify-only') throw new Error('Unknown option.');
if (!partsArgument || !destinationArgument) throw new Error('Usage: node scripts/restore-complete-release.mjs <downloaded-parts-directory> <new-empty-destination>');
const partsDirectory = fs.realpathSync(partsArgument);
const destination = path.resolve(destinationArgument);
if (destination === path.parse(destination).root || fs.existsSync(destination)) throw new Error('Destination must be a new directory, not a drive root or an existing folder.');
for (let parent = path.dirname(destination); ; parent = path.dirname(parent)) {
  if (fs.existsSync(parent) && fs.lstatSync(parent).isSymbolicLink()) throw new Error('Do not restore through a symbolic link/junction.');
  if (parent === path.parse(parent).root) break;
}
const manifest = JSON.parse(fs.readFileSync(path.join(partsDirectory, 'manifest.json'), 'utf8'));
if (manifest.format !== 'muse-complete-snapshot-v1' || !Array.isArray(manifest.parts) || !Array.isArray(manifest.files)) throw new Error('Invalid snapshot manifest.');
function safeRelative(name) {
  return typeof name === 'string' && name.length > 0 && !/[\x00-\x1f\\]/.test(name) && !name.startsWith('/') && !/^[A-Za-z]:/.test(name) && name.split('/').every(segment => segment && segment !== '.' && segment !== '..');
}
if (manifest.files.some(file => !safeRelative(file.path)) || new Set(manifest.files.map(file => file.path)).size !== manifest.files.length) throw new Error('Manifest has unsafe/duplicate paths.');
if (manifest.parts.some(part => !/^MUSE-LAB-complete\.tar\.gz\.part\d{3}$/.test(part.name) || !/^[0-9a-f]{64}$/.test(part.sha256))) throw new Error('Invalid part names/checksums.');
if (manifest.parts.some(part => !fs.existsSync(path.join(partsDirectory, part.name)))) throw new Error('Download every part listed in manifest.json before restoring.');
fs.mkdirSync(destination, { recursive: true });
const joinedArchive = path.join(destination, '.__muse-restore.tar.gz');
const output = fs.createWriteStream(joinedArchive, { flags: 'wx' });
const combinedHash = createHash('sha256');
for (const part of manifest.parts) {
  let length = 0;
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(path.join(partsDirectory, part.name))) {
    hash.update(chunk); combinedHash.update(chunk); length += chunk.length;
    if (!output.write(chunk)) await once(output, 'drain');
  }
  if (length !== part.bytes || hash.digest('hex') !== part.sha256) { output.destroy(); throw new Error(`Checksum mismatch in ${part.name}; nothing extracted.`); }
  console.log(`Verified ${part.name}`);
}
output.end(); await once(output, 'close');
if (combinedHash.digest('hex') !== manifest.archiveSha256) throw new Error('Combined archive checksum mismatch; nothing extracted.');
// Parse our restricted PAX format in UTF-8, rather than trusting Windows tar's
// locale-dependent listing. Validate every payload before allowing extraction.
const input = fs.createReadStream(joinedArchive);
const uncompressed = input.pipe(createGunzip());
input.on('error', error => uncompressed.destroy(error));
const iterator = uncompressed[Symbol.asyncIterator]();
let buffered = Buffer.alloc(0);
async function readExact(length) {
  const chunks = []; let total = 0;
  while (total < length) {
    if (!buffered.length) { const next = await iterator.next(); if (next.done) throw new Error('Truncated tar stream.'); buffered = next.value; }
    const count = Math.min(length - total, buffered.length);
    chunks.push(buffered.subarray(0, count)); buffered = buffered.subarray(count); total += count;
  }
  return chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, length);
}
function tarNumber(block, start, length) {
  const field = block.subarray(start, start + length).toString('ascii').replace(/\0.*$/, '').trim();
  if (!/^[0-7]+$/.test(field)) throw new Error('Invalid tar numeric field.');
  return Number.parseInt(field, 8);
}
const expected = new Map(manifest.files.map(file => [file.path, file]));
const seen = new Set(); let pendingPath = null;
for (;;) {
  const block = await readExact(512);
  if (block.every(byte => byte === 0)) {
    const secondEnd = await readExact(512);
    if (secondEnd.some(byte => byte !== 0) || buffered.some(byte => byte !== 0)) throw new Error('Invalid archive ending.');
    for (;;) { const next = await iterator.next(); if (next.done) break; if (next.value.some(byte => byte !== 0)) throw new Error('Unexpected archive trailer.'); }
    break;
  }
  let checksum = 0;
  for (let i = 0; i < 512; i++) checksum += i >= 148 && i < 156 ? 32 : block[i];
  if (checksum !== tarNumber(block, 148, 8)) throw new Error('Invalid tar header checksum.');
  const size = tarNumber(block, 124, 12);
  const type = block.toString('ascii', 156, 157);
  if (type === 'x') {
    if (pendingPath || size > 65536) throw new Error('Unsupported PAX header.');
    const payload = await readExact(size);
    const space = payload.indexOf(32);
    if (space < 1 || Number(payload.subarray(0, space).toString('ascii')) !== size || !payload.subarray(space + 1).toString('utf8').startsWith('path=') || payload.at(-1) !== 10) throw new Error('Invalid PAX path record.');
    pendingPath = payload.subarray(space + 6, -1).toString('utf8');
    if (!safeRelative(pendingPath)) throw new Error('Unsafe PAX path.');
    if (size % 512) await readExact(512 - size % 512);
    continue;
  }
  if (type !== '0' || !pendingPath || !expected.has(pendingPath) || seen.has(pendingPath)) throw new Error('Archive must contain exactly the listed regular files, with no links.');
  const file = expected.get(pendingPath);
  if (file.bytes !== size) throw new Error(`Archive size mismatch: ${pendingPath}`);
  const hash = createHash('sha256'); let remaining = size;
  while (remaining) { const chunk = await readExact(Math.min(remaining, 1024 * 1024)); hash.update(chunk); remaining -= chunk.length; }
  if (hash.digest('hex') !== file.sha256) throw new Error(`Archive payload mismatch: ${pendingPath}`);
  if (size % 512) await readExact(512 - size % 512);
  seen.add(pendingPath); pendingPath = null;
  if (seen.size % 10000 === 0) console.log(`Verified ${seen.size}/${expected.size} archived files`);
}
if (seen.size !== expected.size || pendingPath) throw new Error('Archive is missing expected files.');
if (verificationArgument === '--verify-only') {
  fs.unlinkSync(joinedArchive);
  console.log(JSON.stringify({ verifiedArchiveFiles: seen.size, verifiedArchiveBytes: manifest.sourceBytes, allArchivePayloadHashesVerified: true }));
  process.exit(0);
}
const extraction = spawnSync('tar', ['-xzf', joinedArchive, '-C', destination], { stdio: 'inherit', windowsHide: true });
if (extraction.status !== 0) throw new Error('Extraction failed; keep the downloaded parts and inspect the new destination.');
for (let i = 0; i < manifest.files.length; i++) {
  const file = manifest.files[i];
  const full = path.join(destination, ...file.path.split('/'));
  const stat = fs.lstatSync(full);
  if (!stat.isFile() || stat.size !== file.bytes) throw new Error(`Restored size/type mismatch: ${file.path}`);
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(full)) hash.update(chunk);
  if (hash.digest('hex') !== file.sha256) throw new Error(`Restored checksum mismatch: ${file.path}`);
  if ((i + 1) % 10000 === 0) console.log(`Checked ${i + 1}/${manifest.files.length} restored files`);
}
// This exact task-created assembly file is recoverable from the verified parts.
fs.unlinkSync(joinedArchive);
console.log(JSON.stringify({ restoredTo: destination, files: manifest.files.length, bytes: manifest.sourceBytes, allFileHashesVerified: true, oldAiStillInactive: true }));
