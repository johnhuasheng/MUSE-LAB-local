import { writeFile, mkdir } from "node:fs/promises";
import { chromium } from "file:///C:/Users/HJK/AppData/Local/Temp/muse-lab-browser-test/node_modules/playwright/index.mjs";
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" });
try {
  const page = await browser.newPage();
  await page.route("http://127.0.0.1:8766/**", route => route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { connected: false } }));
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
  const result = await page.evaluate(async () => {
    const { FaceLandmarker, FilesetResolver } = await import("/node_modules/@mediapipe/tasks-vision/vision_bundle.mjs");
    const { MAKEUP_STYLES } = await import("/lib/makeup-catalog.ts");
    const { samplePhotoComplexion } = await import("/lib/photo-complexion.ts");
    const model = await FaceLandmarker.createFromOptions(await FilesetResolver.forVisionTasks("/mediapipe/wasm"), { baseOptions: { modelAssetPath: "/models/face_landmarker.task" }, runningMode: "IMAGE", numFaces: 2, minFaceDetectionConfidence: .55, minFacePresenceConfidence: .55 });
    const data = {};
    for (const style of MAKEUP_STYLES) {
      const image = new Image(); image.src = style.image; await image.decode();
      const detection = model.detect(image);
      const sample = samplePhotoComplexion(image, detection.faceLandmarks[0] || [], detection.faceLandmarks.length === 1);
      data[style.id] = { usable: sample.usable, lightness: sample.lightness, patches: sample.patches, spread: Number(sample.spread.toFixed(2)) };
    }
    model.close(); return data;
  });
  await writeFile(new URL("../lib/reference-complexions.json", import.meta.url), JSON.stringify(result, null, 2) + "\n");
  const out = process.env.MUSE_QA_DIR || new URL("../assets/complexion-reference-fit/qa/", import.meta.url);
  await mkdir(out, { recursive: true });
  const report = { checkedAt: new Date().toISOString(), mode: "Local MediaPipe and 3-patch photo colour, fictional references only; not an ethnicity or classification ground-truth dataset.", total: Object.keys(result).length, usable: Object.values(result).filter(item => item.usable).length, unavailable: Object.entries(result).filter(([, item]) => !item.usable).map(([id]) => id) };
  await writeFile(typeof out === "string" ? out.replace(/[\\/]?$/, "/") + "reference-sampling.json" : new URL("reference-sampling.json", out), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally { await browser.close(); }
