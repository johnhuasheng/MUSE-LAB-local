import { spawn, spawnSync } from "node:child_process";
import { createConnection } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readExecutionProfile } from "./execution-profile.mjs";

const [command, ...args] = process.argv.slice(2);
if (!["dev", "build", "open-existing"].includes(command)) {
  throw new Error("Expected dev, build, or open-existing.");
}
const managedLinux = readExecutionProfile() === "managed-linux";
const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function isPortListening(port, host) {
  return new Promise((resolve) => {
    const socket = createConnection({ port, host });
    let settled = false;
    const finish = (listening) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(listening);
    };
    socket.setTimeout(500, () => finish(false));
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

async function findAvailablePort(startPort) {
  for (let port = startPort; port < startPort + 100; port += 1) {
    const [ipv4Listening, ipv6Listening] = await Promise.all([
      isPortListening(port, "127.0.0.1"),
      isPortListening(port, "::1"),
    ]);
    if (!ipv4Listening && !ipv6Listening) return port;
  }
  throw new Error(`No available local port found from ${startPort} to ${startPort + 99}.`);
}

async function findRunningMuseLab() {
  for (let port = 5173; port < 5273; port += 1) {
    const url = `http://localhost:${port}/`;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(600) });
      if (!response.ok) continue;
      const html = await response.text();
      if (html.includes('name="muse-lab-instance"') && html.includes('content="local"')) return url;
    } catch {
      // No compatible MUSE LAB page is running on this port.
    }
  }
  return null;
}

function openBrowser(url) {
  const browser = spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
    detached: true,
    stdio: "ignore",
  });
  browser.unref();
  console.log(`MUSE LAB opened in your browser: ${url}`);
}

async function openBrowserWhenReady(url) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        openBrowser(url);
        return;
      }
    } catch {
      // The local server is still starting.
    }
    await delay(250);
  }
  console.warn(`MUSE LAB did not become ready in time. Open this address manually: ${url}`);
}

if (command === "open-existing") {
  const existingUrl = await findRunningMuseLab();
  if (!existingUrl) process.exit(1);
  console.log(`MUSE LAB is already running: ${existingUrl}`);
  if (process.env.MUSE_LAB_OPEN_BROWSER === "1") openBrowser(existingUrl);
  process.exit(0);
}

if (managedLinux && command === "build") {
  const result = spawnSync("bash", [
    fileURLToPath(new URL("./build-verified.sh", import.meta.url)), ...args,
  ], { stdio: "inherit" });
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}

// Import in this process so the preview owner retains its PID and signals.
const cli = new URL(managedLinux
  ? "../node_modules/vite/bin/vite.js"
  : "../node_modules/vinext/dist/cli.js", import.meta.url);

let localDevArgs = [];
if (!managedLinux && command === "dev") {
  console.log("MUSE LAB IMAGE WORKFLOW: ChatGPT member generation + manual import; local image model disabled.");
  const port = await findAvailablePort(5173);
  const url = `http://localhost:${port}/`;
  if (!await isPortListening(8766, "127.0.0.1")) {
    const chatgptBridge = spawn(process.execPath, [join(projectRoot, "scripts", "chatgpt-bridge.mjs")], {
      cwd: projectRoot,
      env: { ...process.env, MUSE_LAB_SITE_ORIGIN: `http://localhost:${port}` },
      stdio: "inherit",
      windowsHide: true,
    });
    chatgptBridge.once("error", (error) => console.warn(`MUSE LAB ChatGPT bridge could not start: ${error.message}`));
    process.once("exit", () => { if (!chatgptBridge.killed) chatgptBridge.kill(); });
  } else {
    console.warn("MUSE LAB ChatGPT bridge port 8766 is already in use; ChatGPT connection may be unavailable.");
  }
  localDevArgs = ["--port", String(port)];
  console.log(`MUSE LAB URL: ${url}`);
  if (process.env.MUSE_LAB_OPEN_BROWSER === "1") void openBrowserWhenReady(url);
}

process.argv = [process.execPath, fileURLToPath(cli), command, ...localDevArgs, ...args];
await import(cli.href);
