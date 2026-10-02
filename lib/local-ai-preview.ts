import type { ImageSegmenter, NormalizedLandmark } from "@mediapipe/tasks-vision";
import type { FaceMetrics } from "./beauty-advice";

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("无法准备本地预览图片。")), type, quality);
  });
}

export function recommendedHairStyle(metrics: FaceMetrics) {
  if (metrics.faceRatio < 1.16) return "crown-layers";
  if (metrics.faceRatio > 1.27) return "side-volume";
  if (metrics.jawRatio >= 0.79) return "jaw-layers";
  return "natural-layers";
}

export function makeupMaskFromLandmarks(width: number, height: number, points: NormalizedLandmark[]) {
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("浏览器无法建立妆容区域蒙版。");
  context.fillStyle = "#000";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#fff";
  const point = (index: number) => ({ x: points[index].x * width, y: points[index].y * height });
  const faceWidth = Math.abs(point(454).x - point(234).x);
  const nose = point(1);
  const ellipse = (x: number, y: number, rx: number, ry: number, angle = 0) => {
    context.beginPath();
    context.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    context.fill();
  };
  for (const [edgeIndex, eyeIndex, side] of [[234, 33, -1], [454, 263, 1]]) {
    const edge = point(edgeIndex);
    const eye = point(eyeIndex);
    ellipse(edge.x * .54 + nose.x * .46, eye.y * .48 + nose.y * .52,
      faceWidth * .24, faceWidth * .15, side * -.15);
  }
  for (const [outer, inner, upper] of [[33, 133, 159], [263, 362, 386]]) {
    const first = point(outer);
    const second = point(inner);
    const eyeWidth = Math.abs(first.x - second.x);
    ellipse((first.x + second.x) / 2, point(upper).y - eyeWidth * .13,
      eyeWidth * .72, eyeWidth * .29);
  }
  const lipOutline = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
  const lipOpening = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
  context.beginPath();
  for (const outline of [lipOutline, lipOpening]) {
    outline.forEach((index, position) => {
      const current = point(index);
      if (position === 0) context.moveTo(current.x, current.y);
      else context.lineTo(current.x, current.y);
    });
    context.closePath();
  }
  context.fill("evenodd");
  return canvas;
}

export function hairMaskFromSegmenter(
  image: HTMLCanvasElement,
  points: NormalizedLandmark[],
  segmenter: ImageSegmenter,
) {
  const result = segmenter.segment(image);
  try {
    const categoryMask = result.categoryMask;
    if (!categoryMask) throw new Error("没有取得头发区域，请先只生成妆容图。");
    const categories = categoryMask.getAsUint8Array();
    const raw = makeCanvas(categoryMask.width, categoryMask.height);
    const rawContext = raw.getContext("2d");
    if (!rawContext) throw new Error("浏览器无法建立头发区域蒙版。");
    const pixels = rawContext.createImageData(raw.width, raw.height);
    let hairPixels = 0;
    for (let index = 0; index < categories.length; index += 1) {
      const shade = categories[index] === 1 ? 255 : 0;
      if (shade) hairPixels += 1;
      const offset = index * 4;
      pixels.data[offset] = shade;
      pixels.data[offset + 1] = shade;
      pixels.data[offset + 2] = shade;
      pixels.data[offset + 3] = 255;
    }
    if (hairPixels < categories.length * .008) throw new Error("头发区域不够清晰，请先只生成妆容图。");
    rawContext.putImageData(pixels, 0, 0);

    const scaled = makeCanvas(image.width, image.height);
    const scaledContext = scaled.getContext("2d");
    if (!scaledContext) throw new Error("浏览器无法处理头发区域。");
    scaledContext.imageSmoothingEnabled = true;
    scaledContext.drawImage(raw, 0, 0, image.width, image.height);

    // Give the inpainting model a little room to change the hair silhouette.
    const expanded = makeCanvas(image.width, image.height);
    const context = expanded.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("浏览器无法扩展头发区域。");
    context.fillStyle = "#000";
    context.fillRect(0, 0, image.width, image.height);
    context.filter = `blur(${Math.max(12, Math.round(image.width * .027))}px)`;
    context.drawImage(scaled, 0, 0);
    context.filter = "none";
    const expandedPixels = context.getImageData(0, 0, image.width, image.height);
    for (let index = 0; index < expandedPixels.data.length; index += 4) {
      const shade = expandedPixels.data[index] > 22 ? 255 : 0;
      expandedPixels.data[index] = shade;
      expandedPixels.data[index + 1] = shade;
      expandedPixels.data[index + 2] = shade;
      expandedPixels.data[index + 3] = 255;
    }
    context.putImageData(expandedPixels, 0, 0);

    // Protect the person's facial identity even when the hair mask expands.
    const left = points[234].x * image.width;
    const right = points[454].x * image.width;
    const top = points[10].y * image.height;
    const bottom = points[152].y * image.height;
    context.fillStyle = "#000";
    context.beginPath();
    context.ellipse((left + right) / 2, (top + bottom) / 2,
      Math.abs(right - left) * .59, Math.abs(bottom - top) * .56, 0, 0, Math.PI * 2);
    context.fill();
    return expanded;
  } finally {
    result.close();
  }
}
