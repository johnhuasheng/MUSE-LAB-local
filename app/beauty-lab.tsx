"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
} from "react";
import type { FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  Camera,
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ChatGPTMakeupStudio } from "@/components/chatgpt-makeup-studio";
import { usePhotoSource } from '@/hooks/use-photo-source';
import { useReturnedLook } from '@/hooks/use-returned-look';
import { RecommendationCards } from "@/components/recommendation-cards";
import { TutorialPractice } from "@/components/tutorial-practice";
import { CreatorLibrary } from '@/components/creator-library';
import { groupCatalogFamilies, makeupFamilyKey } from '@/lib/catalog-families';
import { techniqueVideosFor, techniqueSourceLabel } from "@/lib/technique-videos";
import { techniqueArticlesFor } from "@/lib/technique-articles";
import { FaceShapeFit } from "@/components/face-shape-fit";
import { faceShapeProfile, resolveFaceShape, type FaceShapeChoice, type FaceShapeId } from "@/lib/face-shape-fit";
import { combineFaceFit, faceFullnessProfile, type FaceFullnessChoice, type FaceFullnessId } from "@/lib/face-fullness-fit";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { createBeautyAdvice, describeFaceStructure, VIDEO_PLATFORMS, videoSearchUrl, type FaceMetrics } from "@/lib/beauty-advice";
import {
  DEFAULT_PREFERENCES,
  filterMakeupCatalog,
  gptStyleCandidates,
  INTENSITIES,
  MAKEUP_STYLES,
  OCCASIONS,
  PALETTES,
  STYLE_GROUPS,
  rankMakeupStyles,
  type RankedMakeupStyle,
  type MakeupStyle,
  type StylePreferences,
  type StyleGroup,
  type CatalogCollection,
  type CatalogSort,
} from "@/lib/makeup-catalog";
import type { TutorialVideo } from "@/lib/video-relevance";
import { matchPlacementNotes, MAKEUP_FOCUS_OPTIONS, EYELID_SPACE_OPTIONS, type MakeupFocus, type EyelidSpace } from "@/lib/makeup-match";
import { ComplexionFit } from "@/components/complexion-fit";
import { samplePhotoComplexion, resolveComplexion, type PhotoComplexion, type ComplexionChoice, type SkinUndertone } from "@/lib/photo-complexion";
import { CATALOG_COMPLEXIONS, filterCatalogComplexion, catalogComplexionCounts, referenceDepthLabel, type CatalogComplexion } from "@/lib/catalog-complexion";
import { createRecommendationPlan } from "@/lib/recommendation-plan";
import { createPersonalizedMakeup } from "@/lib/personalized-makeup";
import { assessPhotoQuality, type QualityReport } from "@/lib/photo-quality";
import { faceRegion, projectRegionPoints, compareRegionMetrics, type RegionCheck } from "@/lib/face-region";
import { faceSearchRegions, searchViewSize, completeRegionFace, mergeFaceCandidate } from "@/lib/face-search";
import { extractFaceMetrics } from "@/lib/face-geometry";

type AnalysisStatus = "idle" | "ready" | "analyzing" | "result" | "error";

type FeatureVector = FaceMetrics;

type MatchResult = RankedMakeupStyle;
const CHATGPT_BRIDGE_URL = "http://127.0.0.1:8766";
type ChatGPTAdvice = {
  overview: string;
  observations: string[];
  styles: Array<{ id: string; reason: string; steps: string[]; query: string }>;
  hair: string[];
  caveat: string;
};
type ChatGPTSource = { url: string; title: string };
type TutorialScopeResult = { id: string; available: boolean; videos: TutorialVideo[]; retrieval?: { candidateCount: number; shownCount: number; fallbackUsed: boolean; checkedAt: string } };
type ChatGPTConnection = {
  connected: boolean;
  email: string | null;
  model: string | null;
  loginPending?: boolean;
  loginStage?: string;
  loginError?: string | null;
};

async function bridgePost<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${CHATGPT_BRIDGE_URL}${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), signal,
  });
  const payload = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(payload.error || `ChatGPT 本地连接返回 ${response.status}。`);
  return payload;
}

type WebModelContext = {
  registerTool: (
    tool: {
      name: string;
      title: string;
      description: string;
      inputSchema: Record<string, unknown>;
      annotations: { readOnlyHint: boolean; untrustedContentHint: boolean };
      execute: (input: unknown) => unknown | Promise<unknown>;
    },
    options?: { signal?: AbortSignal },
  ) => void | Promise<void>;
};

const METRIC_INFO: Array<{ key: "faceRatio" | "lowerFace" | "eyeSpacing" | "eyeSpan" | "noseWidth" | "mouthWidth" | "lipFullness" | "jawRatio"; label: string; hint: string }> = [
  { key: "faceRatio", label: "脸部长宽比", hint: "纵向轮廓" },
  { key: "lowerFace", label: "下庭长度占比", hint: "鼻底至下巴" },
  { key: "eyeSpacing", label: "眼间距占脸宽", hint: "内眼角距离" },
  { key: "eyeSpan", label: "平均眼宽占比", hint: "双眼横向" },
  { key: "noseWidth", label: "鼻翼宽度占比", hint: "鼻部横向" },
  { key: "mouthWidth", label: "唇宽占脸宽", hint: "嘴角距离" },
  { key: "lipFullness", label: "唇厚与唇宽比", hint: "唇部体量" },
  { key: "jawRatio", label: "下颌与脸宽比", hint: "下半脸轮廓" },
];

function displayMetric(key: keyof FeatureVector, value: number) {
  return key === "faceRatio" ? `${value.toFixed(2)} 倍` : `${(value * 100).toFixed(1)}%`;
}

const sleep = (milliseconds: number) =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function distance(
  points: NormalizedLandmark[],
  first: number,
  second: number,
  width: number,
  height: number,
) {
  return Math.hypot(
    (points[first].x - points[second].x) * width,
    (points[first].y - points[second].y) * height,
  );
}

function extractFeatures(
  points: NormalizedLandmark[],
  width: number,
  height: number,
): FeatureVector {
  return extractFaceMetrics(points, width, height);
}

function scorePhotoQuality(
  image: HTMLImageElement,
  points: NormalizedLandmark[],
  regional?: { status: RegionCheck; maxDelta: number },
  detection?: { route: "whole" | "search"; regionCount: number },
): QualityReport {
  const sample = document.createElement("canvas");
  sample.width = 96;
  sample.height = 96;
  const context = sample.getContext("2d", { willReadFrequently: true });
  let brightness = 128;
  let contrast = 24;

  if (context) {
    const minX = Math.max(0, Math.min(...points.map(point => point.x))), maxX = Math.min(1, Math.max(...points.map(point => point.x)));
    const minY = Math.max(0, Math.min(...points.map(point => point.y))), maxY = Math.min(1, Math.max(...points.map(point => point.y)));
    // Sample the face rather than a plain wall, hair or screenshot margins.
    context.drawImage(image, minX * image.naturalWidth, minY * image.naturalHeight, Math.max(1, (maxX - minX) * image.naturalWidth), Math.max(1, (maxY - minY) * image.naturalHeight), 0, 0, 96, 96);
    const pixels = context.getImageData(0, 0, 96, 96).data;
    let lightSum = 0;
    let edgeSum = 0;
    let edgeCount = 0;
    const lights: number[] = [];
    for (let index = 0; index < pixels.length; index += 4) {
      const light = pixels[index] * 0.2126 + pixels[index + 1] * 0.7152 + pixels[index + 2] * 0.0722;
      lightSum += light;
      const position = index / 4;
      if (position % 96 > 0) { edgeSum += Math.abs(light - lights[position - 1]); edgeCount++; }
      if (position >= 96) { edgeSum += Math.abs(light - lights[position - 96]); edgeCount++; }
      lights.push(light);
    }
    brightness = lightSum / (pixels.length / 4);
    contrast = edgeSum / Math.max(1, edgeCount);
  }

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const faceArea = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
  const facePixelWidth = distance(points, 234, 454, image.naturalWidth, image.naturalHeight);
  const eyeLineX = (points[263].x - points[33].x) * image.naturalWidth;
  const eyeLineY = (points[263].y - points[33].y) * image.naturalHeight;
  const tilt = Math.abs((Math.atan2(eyeLineY, eyeLineX) * 180) / Math.PI);
  const axisLength = Math.max(1, Math.hypot(eyeLineX, eyeLineY));
  const projectFromNose = (point: NormalizedLandmark) => (point.x - points[1].x) * image.naturalWidth * eyeLineX / axisLength + (point.y - points[1].y) * image.naturalHeight * eyeLineY / axisLength;
  const leftNose = Math.abs(projectFromNose(points[234]));
  const rightNose = Math.abs(projectFromNose(points[454]));
  const perspectiveRatio = Math.min(leftNose, rightNose) / Math.max(.001, leftNose, rightNose);
  const leftEye = distance(points, 33, 133, image.naturalWidth, image.naturalHeight), rightEye = distance(points, 362, 263, image.naturalWidth, image.naturalHeight);
  const eyeWidthBalance = Math.min(leftEye, rightEye) / Math.max(1, leftEye, rightEye);

  return assessPhotoQuality({ width: image.naturalWidth, height: image.naturalHeight, brightness, contrast, faceArea, facePixelWidth, tilt, perspectiveRatio, eyeWidthBalance, ...(regional ? { regionCheck: regional.status, regionDelta: regional.maxDelta } : {}), ...(detection ? { detectionRoute: detection.route, searchRegionCount: detection.regionCount } : {}) });
}

function drawFaceCanvas(
  canvas: HTMLCanvasElement | null,
  image: HTMLImageElement | null,
  points: NormalizedLandmark[] | null,
) {
  if (!canvas || !image || !points || !image.naturalWidth) return;
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) return;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const radius = Math.max(1.1, Math.min(canvas.width, canvas.height) / 620);
  context.fillStyle = "rgba(255, 240, 245, .9)";
  context.strokeStyle = "rgba(165, 45, 78, .84)";
  context.lineWidth = Math.max(0.65, radius * 0.48);
  points.forEach((point, index) => {
    if (index % 2 !== 0 && index < 468) return;
    context.beginPath();
    context.arc(point.x * canvas.width, point.y * canvas.height, radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  });
}

function drawStylePreview(
  canvas: HTMLCanvasElement | null,
  image: HTMLImageElement | null,
  points: NormalizedLandmark[] | null,
  style: MatchResult | null,
  strength: number,
) {
  if (!canvas || !image?.naturalWidth || !points || !style) return;
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0);
  const pixel = (index: number) => ({ x: points[index].x * canvas.width, y: points[index].y * canvas.height });
  const nose = pixel(1);
  const faceWidth = Math.abs(pixel(454).x - pixel(234).x);
  const amount = Math.max(0, Math.min(1, strength / 100));
  const rgba = (hex: string, opacity: number) => {
    const value = hex.replace("#", "");
    const red = Number.parseInt(value.slice(0, 2), 16);
    const green = Number.parseInt(value.slice(2, 4), 16);
    const blue = Number.parseInt(value.slice(4, 6), 16);
    return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
  };
  const softColor = (x: number, y: number, rx: number, ry: number, color: string, opacity: number, angle = 0) => {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.scale(rx, ry);
    const gradient = context.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    gradient.addColorStop(0, rgba(color, opacity));
    gradient.addColorStop(0.58, rgba(color, opacity * 0.52));
    gradient.addColorStop(1, rgba(color, 0));
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, 1, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };
  const blush = (edgeIndex: number, eyeIndex: number, side: number) => {
    const edge = pixel(edgeIndex);
    const eye = pixel(eyeIndex);
    const horizontal = style.placements.includes("horizontal");
    const lifted = style.placements.includes("lift");
    const x = edge.x * (horizontal ? 0.44 : 0.56) + nose.x * (horizontal ? 0.56 : 0.44);
    const y = eye.y * (lifted ? 0.54 : 0.42) + nose.y * (lifted ? 0.46 : 0.58);
    softColor(x, y, faceWidth * (horizontal ? 0.21 : 0.17), faceWidth * (horizontal ? 0.10 : 0.12),
      style.preview.blush, (0.25 + style.intensity * 0.055) * amount, lifted ? side * -0.20 : 0);
  };
  blush(234, 33, -1);
  blush(454, 263, 1);

  for (const [outer, inner, upperA, upperB, side] of [[33, 133, 160, 158, -1], [263, 362, 387, 385, 1]]) {
    const first = pixel(outer);
    const second = pixel(inner);
    const eyeWidth = Math.abs(first.x - second.x);
    const x = (first.x + second.x) / 2;
    const y = (pixel(upperA).y + pixel(upperB).y) / 2 - eyeWidth * 0.08;
    softColor(x, y, eyeWidth * 0.65, eyeWidth * 0.25, style.preview.eye,
      (0.25 + style.intensity * 0.07) * amount);
    if (style.intensity < 2) continue;
    context.save();
    context.strokeStyle = rgba(style.preview.eye, (0.46 + style.intensity * 0.1) * amount);
    context.lineWidth = Math.max(1.2, faceWidth * (style.intensity === 3 ? 0.007 : 0.005));
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(second.x, second.y);
    context.quadraticCurveTo(pixel(upperB).x, pixel(upperB).y, pixel(upperA).x, pixel(upperA).y);
    context.quadraticCurveTo(first.x, first.y, first.x + side * eyeWidth * 0.11, first.y - eyeWidth * 0.055);
    context.stroke();
    context.restore();
  }

  const lipOutline = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
  const lipOpening = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
  context.save();
  context.globalCompositeOperation = "multiply";
  context.fillStyle = rgba(style.preview.lip, (0.32 + style.intensity * 0.09) * amount);
  context.beginPath();
  for (const outline of [lipOutline, lipOpening]) {
    outline.forEach((point, index) => {
      const { x, y } = pixel(point);
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
  }
  context.fill("evenodd");
  context.restore();
}

type BeautyLabProps = {
  presentation?: 'classic' | 'guided';
  isActive?: boolean;
  requestedStyle?: { id: string; requestId: number } | null;
  onBrowse?: () => void;
  onTutorials?: (style?: MakeupStyle) => void;
  onSelectedStyleChange?: (style: MakeupStyle | null) => void;
};

export function BeautyLab({ presentation = 'classic', isActive = true, requestedStyle, onBrowse, onTutorials, onSelectedStyleChange }: BeautyLabProps = {}) {
  const guided = presentation === 'guided';
  const intendedStyleRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const photoImageRef = useRef<HTMLImageElement>(null);
  const analysisCanvasRef = useRef<HTMLCanvasElement>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement>(null);
  const stylePreviewCanvasRef = useRef<HTMLCanvasElement>(null);
  const resultSectionRef = useRef<HTMLElement>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const landmarkerLoadingRef = useRef<Promise<FaceLandmarker> | null>(null);
  const analysisVersionRef = useRef(0);
  const cloudAbortRef = useRef<AbortController | null>(null);
  const cloudLastPhotoRef = useRef<string | null>(null);

  const { photo, reading: photoReading, error: photoInputError, controller: photoSource } = usePhotoSource();
  const previewUrl = photo?.url || null;
  const photoName = photo?.name || 'muse-lab-original.jpg';
  const { result: returnedResult, clear: clearReturnedLook, accept: acceptReturnedLook } = useReturnedLook();
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [workspaceView, setWorkspaceView] = useState<'analysis' | 'discover' | 'studio' | 'tutorials'>('analysis');
  const [showCatalogVariants, setShowCatalogVariants] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("等待照片");
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [landmarks, setLandmarks] = useState<NormalizedLandmark[] | null>(null);
  const [features, setFeatures] = useState<FeatureVector | null>(null);
  const [quality, setQuality] = useState<QualityReport | null>(null);
  const [photoComplexion, setPhotoComplexion] = useState<PhotoComplexion | null>(null);
  const [complexionChoice, setComplexionChoice] = useState<ComplexionChoice>("auto");
  const [skinUndertone, setSkinUndertone] = useState<SkinUndertone>("unknown");
  const [preferences, setPreferences] = useState<StylePreferences>(DEFAULT_PREFERENCES);
  const [faceShapeChoice, setFaceShapeChoice] = useState<FaceShapeChoice>("auto");
  const [faceGuideId, setFaceGuideId] = useState<FaceShapeId | null>(null);
  const [faceFullnessChoice, setFaceFullnessChoice] = useState<FaceFullnessChoice>("unspecified");
  const [fullnessGuideId, setFullnessGuideId] = useState<FaceFullnessId | null>(null);
  const [makeupFocus, setMakeupFocus] = useState<MakeupFocus>("auto");
  const [eyelidSpace, setEyelidSpace] = useState<EyelidSpace>("unknown");
  const [activeStyleId, setActiveStyleId] = useState<string | null>(null);
  const [handledStyleRequest, setHandledStyleRequest] = useState<number | null>(null);
  const [recommendationExpansion, setRecommendationExpansion] = useState({ key: "", count: 3 });
  const [catalogGroup, setCatalogGroup] = useState<StyleGroup | "all">("all");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogCollection, setCatalogCollection] = useState<CatalogCollection>("all");
  const [catalogComplexion, setCatalogComplexion] = useState<CatalogComplexion>("all");
  const [catalogSort, setCatalogSort] = useState<CatalogSort>("recommended");
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogPage, setCatalogPage] = useState({ key: "", count: 12 });
  const [activeTutorialTopic, setActiveTutorialTopic] = useState("makeup");
  const [previewStrength, setPreviewStrength] = useState(70);
  const generatedUrl = returnedResult?.url || null;
  const generatedStyleId = returnedResult?.styleId || null;
  const generatedLookName = returnedResult?.title || null;
  const generatedFileName = returnedResult?.fileName || 'muse-lab-makeup.png';
  const [compareMode, setCompareMode] = useState<"illustration" | "generated">("generated");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [lastActive, setLastActive] = useState(isActive);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [videoResults, setVideoResults] = useState<TutorialVideo[][]>([]);
  const [videoScopeResults, setVideoScopeResults] = useState<TutorialScopeResult[][]>([]);
  const [activeVideoScopes, setActiveVideoScopes] = useState<Record<string, string>>({});
  const [videoAvailability, setVideoAvailability] = useState<boolean[]>([]);
  const [videoStatus, setVideoStatus] = useState<"idle" | "loading" | "ready" | "unavailable">("idle");
  const [videoResultKey, setVideoResultKey] = useState("");
  const [cloudState, setCloudState] = useState<"checking" | "connected" | "disconnected" | "unavailable">(guided ? "disconnected" : "checking");
  const [cloudEmail, setCloudEmail] = useState<string | null>(null);
  const [cloudModel, setCloudModel] = useState<string | null>(null);
  const [cloudLoginPending, setCloudLoginPending] = useState(false);
  const [cloudLoginStage, setCloudLoginStage] = useState<string | null>(null);
  const [cloudLoginError, setCloudLoginError] = useState<string | null>(null);
  const [cloudLoginUrl, setCloudLoginUrl] = useState<string | null>(null);
  const [cloudConsent, setCloudConsent] = useState(() => {
    if (guided) return false;
    try { return typeof window !== "undefined" && window.localStorage.getItem("muse-lab-cloud-consent") === "yes"; }
    catch { return false; }
  });
  const [cloudStatus, setCloudStatus] = useState<"idle" | "analyzing" | "searching" | "done" | "error">("idle");
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudAdvice, setCloudAdvice] = useState<ChatGPTAdvice | null>(null);
  const [cloudSources, setCloudSources] = useState<ChatGPTSource[]>([]);
  const [cloudSearchNote, setCloudSearchNote] = useState<string | null>(null);
  const faceShape = useMemo(() => features && (faceShapeChoice !== "auto" || quality?.geometryReliable !== false) ? resolveFaceShape(features, faceShapeChoice) : null, [features, faceShapeChoice, quality]);
  const faceFit = useMemo(() => combineFaceFit(faceShape, faceFullnessChoice), [faceShape, faceFullnessChoice]);
  const complexion = useMemo(() => resolveComplexion(complexionChoice, photoComplexion), [complexionChoice, photoComplexion]);
  const matchContext = useMemo(() => ({ focus: makeupFocus, eyelid: eyelidSpace, geometryReliable: quality?.geometryReliable, contourReliable: Boolean(faceShape), complexion, undertone: skinUndertone }), [makeupFocus, eyelidSpace, quality, faceShape, complexion, skinUndertone]);
  const matches = useMemo(() => features ? rankMakeupStyles(features, preferences, MAKEUP_STYLES, faceShape, faceFullnessChoice, matchContext) : [], [features, preferences, faceShape, faceFullnessChoice, matchContext]);
  // Viewing more must not change the selected/approved plan. A new photo,
  // preference or personal correction starts a fresh three-item comparison.
  const recommendationKey = JSON.stringify([previewUrl, preferences, faceShapeChoice, faceShape, faceFullnessChoice, makeupFocus, eyelidSpace, complexionChoice, complexion, skinUndertone, quality?.geometryReliable]);
  const recommendationCount = recommendationExpansion.key === recommendationKey ? recommendationExpansion.count : 3;
  const recommendationPlan = useMemo(() => createRecommendationPlan(matches, preferences, matchContext, recommendationCount), [matches, preferences, matchContext, recommendationCount]);
  const recommendedMatches = recommendationPlan.styles;
  const catalogCandidates = useMemo(() => filterMakeupCatalog(matches, catalogQuery, catalogGroup, catalogCollection, catalogSort), [matches, catalogQuery, catalogGroup, catalogCollection, catalogSort]);
  const catalogDepthCounts = useMemo(() => catalogComplexionCounts(catalogCandidates, complexion), [catalogCandidates, complexion]);
  const visibleCatalog = useMemo(() => filterCatalogComplexion(catalogCandidates, catalogComplexion, complexion), [catalogCandidates, catalogComplexion, complexion]);
  const catalogFamilies = useMemo(() => groupCatalogFamilies(visibleCatalog), [visibleCatalog]);
  const catalogDisplay = showCatalogVariants ? visibleCatalog : catalogFamilies.map(group => group.variants.find(item => item.id === activeStyleId) || group.primary);
  const catalogPageKey = JSON.stringify([catalogQuery, catalogGroup, catalogCollection, catalogSort, catalogComplexion, complexion, previewUrl, showCatalogVariants]);
  const catalogPageCount = catalogPage.key === catalogPageKey ? catalogPage.count : 12;
  const pagedCatalog = catalogDisplay.slice(0, catalogPageCount);
  const faceStructure = useMemo(() => features ? describeFaceStructure(features) : null, [features]);
  const selectedMatch = useMemo(
    () => matches.find((match) => match.id === activeStyleId) ?? recommendedMatches[0] ?? matches[0] ?? null,
    [activeStyleId, matches, recommendedMatches],
  );
  const selectedResultStyle = status === 'result' ? selectedMatch : null;
  useEffect(() => {
    onSelectedStyleChange?.(selectedResultStyle);
  }, [onSelectedStyleChange, selectedResultStyle]);
  const advice = useMemo(
    () => features && selectedMatch ? createBeautyAdvice(features, selectedMatch, preferences.level, faceShape, faceFullnessChoice, quality?.geometryReliable !== false, matchContext) : null,
    [features, selectedMatch, preferences.level, faceShape, faceFullnessChoice, quality, matchContext],
  );
  const personalizedMakeup = useMemo(() => features && selectedMatch ? createPersonalizedMakeup(selectedMatch, features, faceShape, faceFullnessChoice, matchContext, preferences.level) : null, [features, selectedMatch, faceShape, faceFullnessChoice, matchContext, preferences.level]);
  const personalPlacementNotes = useMemo(() => [
    ...(quality?.geometryTier === "preliminary" ? [`${(quality.evidence?.facePixelWidth ?? 0) < 220 ? "照片脸部像素有限" : "人脸由本地分区定位找回"}；两次定位核对只提供初步区域定位，不是精确脸型或尺寸结论。沿本人实际眼皮、颧骨、唇缘编辑，不按比例移动五官，轮廓布局以本人核对为准。`] : []),
    ...matchPlacementNotes(matchContext, personalizedMakeup?.eyeFit),
    ...(personalizedMakeup?.regions.map(region => `${region.region}本人定位：${region.placement}`) || []),
  ], [matchContext, personalizedMakeup, quality]);
  const videoSearchKey = advice ? advice.topics.map((topic) => topic.tutorialSearch.scopes.map((scope) => scope.query).join("|")).join("||") : "";
  const activeFaceGuide = faceGuideId && selectedMatch?.id === faceShapeProfile(faceGuideId).styleId && faceShape === faceGuideId ? faceShapeProfile(faceGuideId) : null;
  const activeFullnessGuide = fullnessGuideId && fullnessGuideId === faceFullnessChoice && selectedMatch?.id === faceFullnessProfile(fullnessGuideId)?.styleId ? faceFullnessProfile(fullnessGuideId) : null;
  const activeGuide = activeFullnessGuide || activeFaceGuide;
  const studioStyle = selectedMatch && activeGuide ? { ...selectedMatch, image: activeGuide.image, hairPreset: activeGuide.hairPreset } : selectedMatch;

  const refreshCloudConnection = useCallback(async (signal?: AbortSignal) => {
    if (guided) return;
    try {
      const response = await fetch(`${CHATGPT_BRIDGE_URL}/status`, {
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(4000)]) : AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error("服务不可用");
      const data = await response.json() as ChatGPTConnection;
      if (signal?.aborted) return;
      setCloudState(data.connected ? "connected" : "disconnected");
      setCloudEmail(data.email);
      setCloudModel(data.model);
      setCloudLoginPending(Boolean(data.loginPending));
      setCloudLoginStage(data.loginStage || null);
      setCloudLoginError(data.loginError || null);
      if (!data.loginPending) setCloudLoginUrl(null);
      // A callback marker is informational only; live server status is authoritative.
      const url = new URL(window.location.href);
      if (url.searchParams.has("chatgpt")) {
        url.searchParams.delete("chatgpt");
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      if (signal?.aborted) return;
      setCloudState("unavailable");
      setCloudLoginPending(false);
      setCloudLoginError("本机 ChatGPT 连接服务暂不可达。请保留启动网站的黑色窗口，稍后点击重新检查连接。");
    }
  }, [guided]);

  useEffect(() => {
    if (guided) return;
    const controller = new AbortController();
    let checking = false;
    const check = async () => {
      if (checking) return;
      checking = true;
      await refreshCloudConnection(controller.signal);
      checking = false;
    };
    void check();
    const timer = window.setInterval(() => void check(), cloudLoginPending ? 2000 : 15000);
    const onFocus = () => void check();
    window.addEventListener("focus", onFocus);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [guided, cloudLoginPending, refreshCloudConnection]);

  const connectChatGPT = useCallback(async () => {
    if (guided) return;
    // Open synchronously from the user's click so popup blockers don't swallow login.
    // The original page and its photo stay in place while the user authorizes.
    const authWindow = window.open("about:blank", "muse-chatgpt-login");
    try {
      setCloudLoginError(null);
      setCloudLoginPending(true);
      const result = await bridgePost<{ url: string }>("/login", {}, AbortSignal.timeout(10000));
      window.localStorage.setItem("muse-lab-cloud-consent", "yes");
      setCloudConsent(true);
      setCloudLoginUrl(result.url);
      setCloudLoginPending(true);
      if (authWindow) {
        authWindow.opener = null;
        authWindow.location.href = result.url;
      }
    } catch (caughtError) {
      authWindow?.close();
      setCloudLoginPending(false);
      setCloudLoginError(caughtError instanceof Error ? caughtError.message : "无法启动 ChatGPT 登录。");
    }
  }, [guided]);

  const runCloudAnalysis = useCallback(async () => {
    if (guided) return;
    const image = photoImageRef.current;
    if (!image?.naturalWidth || cloudState !== "connected" || !cloudConsent) return;
    cloudAbortRef.current?.abort();
    const controller = new AbortController();
    cloudAbortRef.current = controller;
    setCloudStatus("analyzing");
    setCloudError(null);
    setCloudAdvice(null);
    setCloudSources([]);
    setCloudSearchNote(null);
    try {
      const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("浏览器无法准备照片。");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const result = await bridgePost<{ advice: ChatGPTAdvice; model: string }>("/analyze", {
        image: canvas.toDataURL("image/jpeg", .82), metrics: matchContext.geometryReliable === false ? {} : features || {}, preferences,
        styles: gptStyleCandidates(features, preferences, activeStyleId, faceShape, faceFullnessChoice, matchContext).map((style) => ({ id: style.id, name: style.name, description: `${style.description}${faceFit ? ` 本次布局：${faceFit.label}，${faceFit.blush}。${faceFit.volume ? faceFit.boundary : "保留本人骨相，这不是确定分类。"}` : ""}` })),
      }, controller.signal);
      if (controller.signal.aborted) return;
      setCloudAdvice(result.advice);
      setCloudModel(result.model);
      setCloudStatus("searching");
      try {
        const search = await bridgePost<{ sources: ChatGPTSource[]; summary: string }>("/search", {
          queries: result.advice.styles.map((style) => style.query).filter(Boolean),
        }, controller.signal);
        if (controller.signal.aborted) return;
        setCloudSources(search.sources);
        setCloudSearchNote(search.sources.length ? null : "本次联网搜索没有可核验的直达教程，仍可用下方平台搜索入口。");
      } catch (caughtError) {
        if (controller.signal.aborted) return;
        setCloudSearchNote(caughtError instanceof Error ? caughtError.message : "联网检索暂不可用，下方平台搜索仍可使用。");
      }
      setCloudStatus("done");
    } catch (caughtError) {
      if (controller.signal.aborted) return;
      setCloudError(caughtError instanceof Error ? caughtError.message : String(caughtError));
      setCloudStatus("error");
    } finally {
      if (cloudAbortRef.current === controller) cloudAbortRef.current = null;
    }
  }, [guided, activeStyleId, cloudConsent, cloudState, features, preferences, faceShape, faceFullnessChoice, faceFit, matchContext]);

  useEffect(() => {
    if (!previewUrl || !photoImageRef.current?.naturalWidth || !cloudConsent || cloudState !== "connected") return;
    if (guided) return;
    if (cloudLastPhotoRef.current === previewUrl) return;
    cloudLastPhotoRef.current = previewUrl;
    void runCloudAnalysis();
  }, [guided, cloudConsent, cloudState, previewUrl, runCloudAnalysis, status]);

  useEffect(() => {
    if (status !== "result" || !advice || !isActive || (guided && workspaceView !== 'tutorials')) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      // Retrieval must not undo a scope the user chose during the debounce.
      // Scope IDs are stable across styles; reset only with a new/cleared photo.
      setVideoResults([]); setVideoScopeResults([]); setVideoAvailability([]); setVideoStatus("loading");
      void fetch("/api/tutorial-videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queries: advice.topics.map((topic) => topic.searchQuery), searchPlans: advice.topics.map((topic) => topic.tutorialSearch) }),
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("Video search failed");
      return response.json() as Promise<{ videos: TutorialVideo[][]; scopeResults?: TutorialScopeResult[][]; available: boolean; availableByQuery: boolean[] }>;
    }).then((payload) => {
      if (!Array.isArray(payload.videos)) throw new Error("Invalid video results");
      if (controller.signal.aborted) return;
      setVideoResults(payload.videos);
      setVideoScopeResults(payload.scopeResults || []);
      setVideoResultKey(videoSearchKey);
      setVideoAvailability(payload.availableByQuery ?? []);
      setVideoStatus(payload.available ? "ready" : "unavailable");
    }).catch(() => {
      if (!controller.signal.aborted) { setVideoStatus("unavailable"); setVideoResultKey(videoSearchKey); }
    }); }, 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [advice, status, videoSearchKey, guided, workspaceView, isActive]);

  useEffect(() => {
    return () => {
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
      cloudAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (status !== "result") return;
    drawFaceCanvas(analysisCanvasRef.current, photoImageRef.current, landmarks);
  }, [status, landmarks]);

  useEffect(() => {
    if (status !== "result") return;
    drawStylePreview(stylePreviewCanvasRef.current, photoImageRef.current, landmarks, selectedMatch, previewStrength);
  }, [status, landmarks, selectedMatch, previewStrength]);

  useEffect(() => {
    if (!cameraOpen || !isActive) return;
    let active = true;
    let stream: MediaStream | null = null;
    const cameraTimeout = window.setTimeout(() => {
      if (active && !cameraVideoRef.current?.videoWidth) {
        setCameraError("暂时没有取得摄像头画面。请检查浏览器权限与设备，或改用“选择照片”。");
      }
    }, 12000);
    const startCamera = async () => {
      setCameraReady(false);
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("当前浏览器无法打开摄像头，请改用“选择照片”。");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: "user" },
        });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
          await cameraVideoRef.current.play();
        }
      } catch {
        if (active) setCameraError("摄像头未能打开。请检查设备与浏览器授权，或选择已有照片。");
      }
    };
    void startCamera();
    return () => {
      active = false;
      window.clearTimeout(cameraTimeout);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [cameraOpen, isActive]);

  const clearGeneratedOutput = useCallback(() => {
    clearReturnedLook();
    setCompareMode("generated");
  }, [clearReturnedLook]);

  const acceptNewPhoto = useCallback(() => {
    analysisVersionRef.current++;
    clearGeneratedOutput();
    cloudAbortRef.current?.abort();
    cloudLastPhotoRef.current = null;
    setCloudAdvice(null);
    setCloudSources([]);
    setCloudSearchNote(null);
    setCloudError(null);
    setCloudStatus("idle");
    setCatalogQuery(""); setCatalogGroup("all"); setCatalogCollection("all"); setCatalogSort("recommended");
    setLandmarks(null);
    setFeatures(null);
    setQuality(null);
    setPhotoComplexion(null); setComplexionChoice("auto"); setSkinUndertone("unknown");
    setActiveStyleId(guided ? intendedStyleRef.current : null);
    setFaceShapeChoice("auto");
    setFaceGuideId(null);
    setFaceFullnessChoice("unspecified");
    setFullnessGuideId(null);
    setMakeupFocus("auto"); setEyelidSpace("unknown");
    setPreviewStrength(70);
    setVideoResults([]);
    setVideoScopeResults([]); setActiveVideoScopes({}); setVideoResultKey("");
    setVideoAvailability([]);
    setVideoStatus("idle");
    setError(null);
    setProgress(0);
    setStage("照片已就绪");
    setWorkspaceView('analysis');
    setStatus("ready");
  }, [clearGeneratedOutput, guided]);

  const selectPhoto = useCallback((file?: File) => {
    void photoSource.select(file, acceptNewPhoto);
  }, [photoSource, acceptNewPhoto]);

  async function getLandmarker() {
    if (landmarkerRef.current) return landmarkerRef.current;
    if (landmarkerLoadingRef.current) return landmarkerLoadingRef.current;
    const loading = (async () => {
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
      const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: "/models/face_landmarker.task" },
        runningMode: "IMAGE",
        numFaces: 2,
        minFaceDetectionConfidence: 0.55,
        minFacePresenceConfidence: 0.55,
      });
      landmarkerRef.current = landmarker;
      return landmarker;
    })();
    // Share a pending initialization when a new photo replaces an in-flight one.
    landmarkerLoadingRef.current = loading;
    try { return await loading; } finally { landmarkerLoadingRef.current = null; }
  }

  async function analyzePhoto() {
    const image = photoImageRef.current;
    if (!image || !image.complete || !image.naturalWidth) {
      setError("照片还在读取，请稍等一秒再开始分析。");
      setStatus("error");
      return;
    }

    const analysisVersion = ++analysisVersionRef.current;
    const isCurrentPhoto = () => analysisVersionRef.current === analysisVersion;
    clearGeneratedOutput();
    try {
      setStatus("analyzing");
      setError(null);
      setProgress(12);
      setStage("正在加载本地分析模型");
      await sleep(180);
      if (!isCurrentPhoto()) return;
      const landmarker = await getLandmarker();
      if (!isCurrentPhoto()) return;

      setProgress(36);
      setStage("正在定位面部关键点");
      await sleep(160);
      if (!isCurrentPhoto()) return;
      const result = landmarker.detect(image);
      let faces = result.faceLandmarks;
      const detection: { route: "whole" | "search"; regionCount: number } = { route: "whole", regionCount: 0 };
      if (!faces.length) {
        const regions = faceSearchRegions(image.naturalWidth, image.naturalHeight);
        detection.route = "search";
        const local = document.createElement("canvas");
        for (const region of regions) {
          if (!isCurrentPhoto()) return;
          setStage(`正在查找画面中的小人脸（仅本地 ${detection.regionCount + 1}/${regions.length}）`);
          const view = searchViewSize(region);
          local.width = view.width; local.height = view.height;
          const context = local.getContext("2d");
          if (!context) break;
          context.drawImage(image, region.x, region.y, region.width, region.height, 0, 0, view.width, view.height);
          const localResult = landmarker.detect(local);
          detection.regionCount++;
          if (localResult.faceLandmarks.length > 1) throw new Error("照片中检测到多张人脸。请只保留一张正脸后重新上传。");
          for (const candidate of localResult.faceLandmarks) {
            if (!completeRegionFace(candidate)) continue;
            faces = mergeFaceCandidate(faces, projectRegionPoints(candidate, region, image.naturalWidth, image.naturalHeight));
          }
          if (faces.length > 1) break;
          // Let replacement uploads/cancellation take effect between views.
          await sleep(0);
        }
      }
      if (!isCurrentPhoto()) return;
      if (!faces.length) {
        throw new Error("没有识别到完整人脸。请换一张正面、清晰且光线均匀的照片。");
      }
      if (faces.length > 1) {
        throw new Error("照片中检测到多张人脸。请只保留一张正脸后重新上传。");
      }

      let points = faces[0];
      let vector = extractFeatures(points, image.naturalWidth, image.naturalHeight);
      let regional: { status: RegionCheck; maxDelta: number } | undefined;
      const initialQuality = scorePhotoQuality(image, points);
      if (initialQuality.evidence) {
        setStage("正在用人脸局部核对比例（仅本地）");
        const region = faceRegion(points, image.naturalWidth, image.naturalHeight);
        regional = { status: "unavailable", maxDelta: 0 };
        try { if (region) {
          // Reframe without upscaling: effective pixels and the uploaded photo
          // remain original. The initial whole-image multi-face check is kept.
          const local = document.createElement("canvas");
          local.width = region.width; local.height = region.height;
          const context = local.getContext("2d");
          if (context) {
            context.drawImage(image, region.x, region.y, region.width, region.height, 0, 0, region.width, region.height);
            const localResult = landmarker.detect(local);
            if (localResult.faceLandmarks.length === 1) {
              const refined = projectRegionPoints(localResult.faceLandmarks[0], region, image.naturalWidth, image.naturalHeight);
              const refinedVector = extractFeatures(refined, image.naturalWidth, image.naturalHeight);
              regional = compareRegionMetrics(vector, refinedVector);
              if (regional.status === "consistent") {
                refinedVector.outlineCrossCheck = { faceRatio: vector.faceRatio, jawRatio: vector.jawRatio, templeRatio: vector.templeRatio };
                points = refined; vector = refinedVector;
              }
            }
          }
        } } catch {
          // A failed regional pass must not turn an already detected face into
          // "no face" or leave stale results. Low-pixel geometry stays gated.
          regional = { status: "unavailable", maxDelta: 0 };
        }
      }
      const qualityReport = scorePhotoQuality(image, points, regional, detection);
      setLandmarks(points);
      setFeatures(vector);
      setQuality(qualityReport);
      setPhotoComplexion(samplePhotoComplexion(image, points, qualityReport.geometryReliable));

      setProgress(66);
      setStage("正在计算面部比例");
      await sleep(180);
      if (!isCurrentPhoto()) return;

      setProgress(82);
      setStage("正在生成妆容尝试方向");

      setProgress(100);
      setStage("分析完成");
      await sleep(280);
      if (!isCurrentPhoto()) return;
      setVideoStatus("loading");
      setVideoResults([]);
      setStatus("result");
      if (guided) setWorkspaceView('discover');
      window.setTimeout(() => {
        const section = resultSectionRef.current;
        if (isCurrentPhoto() && section && !section.closest('[hidden]')) section.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (caughtError) {
      if (!isCurrentPhoto()) return;
      const detail = caughtError instanceof Error ? caughtError.message : String(caughtError ?? "");
      const message = detail && detail !== "undefined" ? `分析未完成：${detail}` : "分析没有完成，请重新尝试。";
      setError(message);
      setStatus("error");
      setStage("分析未完成");
      setProgress(0);
    }
  }

  const resetPhoto = useCallback(() => {
    analysisVersionRef.current++;
    clearGeneratedOutput();
    cloudAbortRef.current?.abort();
    cloudLastPhotoRef.current = null;
    setCloudAdvice(null);
    setCloudSources([]);
    setCloudSearchNote(null);
    setCloudError(null);
    setCloudStatus("idle");
    photoSource.clear();
    setStatus("idle");
    setProgress(0);
    setStage("等待照片");
    setError(null);
    setLandmarks(null);
    setFeatures(null);
    setQuality(null);
    setPhotoComplexion(null); setComplexionChoice("auto"); setSkinUndertone("unknown");
    setActiveStyleId(guided ? intendedStyleRef.current : null);
    setPreviewStrength(70);
    setCatalogQuery(""); setCatalogGroup("all"); setCatalogCollection("all"); setCatalogSort("recommended");
    setFaceShapeChoice("auto");
    setFaceGuideId(null);
    setFaceFullnessChoice("unspecified");
    setFullnessGuideId(null);
    setMakeupFocus("auto"); setEyelidSpace("unknown");
    setVideoResults([]);
    setVideoScopeResults([]); setActiveVideoScopes({}); setVideoResultKey("");
    setVideoAvailability([]);
    setVideoStatus("idle");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [clearGeneratedOutput, guided, photoSource]);

  function captureCameraPhoto() {
    const video = cameraVideoRef.current;
    if (!video?.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setCameraError("照片暂时无法读取，请重试或选择已有照片。");
      return;
    }
    context.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) {
        setCameraError("照片暂时无法保存到浏览器内存，请重试。");
        return;
      }
      selectPhoto(new File([blob], `muse-lab-${Date.now()}.jpg`, { type: "image/jpeg" }));
      setCameraOpen(false);
    }, "image/jpeg", 0.92);
  }

  async function copySearchTerm(reference: MatchResult) {
    try {
      await navigator.clipboard.writeText(reference.searchTerm);
      setCopiedId(reference.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setError(`请手动复制搜索词：${reference.searchTerm}`);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    selectPhoto(event.dataTransfer.files?.[0]);
  }

  function invalidateCloudSuggestion() {
    cloudAbortRef.current?.abort();
    setCloudAdvice(null); setCloudSources([]); setCloudSearchNote(null); setCloudError(null); setCloudStatus("idle");
    // Do not reset the last-photo marker: changing a style is not fresh consent
    // to send the same photo again. The user can request a new optional analysis.
  }

  function choosePreferences(changes: Partial<StylePreferences>, resetSelection = true) {
    if (Object.entries(changes).every(([key, value]) => preferences[key as keyof StylePreferences] === value)) return;
    clearGeneratedOutput();
    invalidateCloudSuggestion();
    setPreferences((current) => ({ ...current, ...changes }));
    if (resetSelection && !guided) setActiveStyleId(null);
    setVideoResults([]);
    setVideoAvailability([]);
    setVideoStatus("loading");
  }

  function chooseStyle(id: string) {
    if (guided) intendedStyleRef.current = id;
    // Clicking the automatic first choice is still an explicit choice: pin it
    // so later contour or cheek corrections cannot silently replace the look.
    if (selectedMatch?.id === id && !faceGuideId && !fullnessGuideId) {
      setActiveStyleId(id);
      return;
    }
    clearGeneratedOutput();
    invalidateCloudSuggestion();
    setFaceGuideId(null);
    setFullnessGuideId(null);
    setActiveStyleId(id);
    // A zero-strength comparison looks unchanged even after the user switches styles.
    if (previewStrength === 0) setPreviewStrength(70);
    setVideoResults([]);
    setVideoAvailability([]);
    setVideoStatus("loading");
  }

  // Gallery intent survives upload and navigation without remounting the engine.
  useEffect(() => {
    if (!guided || !requestedStyle || !MAKEUP_STYLES.some(style => style.id === requestedStyle.id)) return;
    intendedStyleRef.current = requestedStyle.id;
  }, [guided, requestedStyle]);

  function choosePersonalMatch(focus: MakeupFocus, eyelid: EyelidSpace) {
    if (focus === makeupFocus && eyelid === eyelidSpace) return;
    clearGeneratedOutput(); setMakeupFocus(focus); setEyelidSpace(eyelid);
    // Keep an explicitly selected look while adjusting its placement. A null
    // selection still follows the newly ranked automatic recommendations.
    setFaceGuideId(null); setFullnessGuideId(null);
    invalidateCloudSuggestion();
  }

  function chooseComplexion(choice: ComplexionChoice, undertone: SkinUndertone) {
    if (choice === complexionChoice && undertone === skinUndertone) return;
    clearGeneratedOutput(); invalidateCloudSuggestion();
    setComplexionChoice(choice); setSkinUndertone(undertone);
    // Changing the comparison target invalidates consent, not the user's look.
    setFaceGuideId(null); setFullnessGuideId(null);
  }

  function chooseFaceShape(choice: FaceShapeChoice, guideId: FaceShapeId | null = null) {
    clearGeneratedOutput();
    invalidateCloudSuggestion();
    setFaceShapeChoice(choice);
    setFaceGuideId(guideId);
    setFullnessGuideId(null);
    if (guideId) {
      const styleId = faceShapeProfile(guideId).styleId;
      setActiveStyleId(styleId);
      if (guided) intendedStyleRef.current = styleId;
    }
    setVideoResults([]);
    setVideoAvailability([]);
    setVideoStatus("loading");
  }

  function chooseFaceFullness(choice: FaceFullnessChoice, guideId: FaceFullnessId | null = null) {
    clearGeneratedOutput();
    invalidateCloudSuggestion();
    setFaceFullnessChoice(choice);
    setFullnessGuideId(guideId);
    if (guideId) {
      setFaceGuideId(null);
      setActiveStyleId(faceFullnessProfile(guideId)!.styleId);
      if (guided) intendedStyleRef.current = faceFullnessProfile(guideId)!.styleId;
    }
    setVideoResults([]);
    setVideoAvailability([]);
    setVideoStatus("loading");
  }

  useEffect(() => {
    const modelContext = (document as Document & { modelContext?: WebModelContext }).modelContext;
    if (!modelContext?.registerTool) return;
    const lifecycle = new AbortController();
    const noInputSchema = {
      type: "object",
      properties: {},
      additionalProperties: false,
    };
    const validateNoInput = (input: unknown) => {
      if (input === undefined || input === null) return;
      if (typeof input !== "object" || Array.isArray(input) || Object.keys(input).length > 0) {
        throw new Error("This tool does not accept input fields.");
      }
    };

    void Promise.resolve(
      modelContext.registerTool(
        {
          name: "read_makeup_analysis",
          title: "读取妆容分析",
          description: "读取当前照片分析进度，以及已完成时的照片质量、面部比例与首选妆容参考。",
          inputSchema: noInputSchema,
          annotations: { readOnlyHint: true, untrustedContentHint: false },
          execute(input) {
            validateNoInput(input);
            return {
              status,
              stage,
              progress,
              quality: quality ? { score: quality.score, label: quality.label } : null,
              metrics: features,
              topMatch: selectedMatch
                ? { name: selectedMatch.name, rank: matches.findIndex((match) => match.id === selectedMatch.id) + 1, reasons: selectedMatch.reasons }
                : null,
            };
          },
        },
        { signal: lifecycle.signal },
      ),
    ).catch(() => undefined);

    void Promise.resolve(
      modelContext.registerTool(
        {
          name: "reset_makeup_analysis",
          title: "清空当前分析",
          description: "清除当前选择的照片与分析结果，恢复到等待上传的界面。",
          inputSchema: noInputSchema,
          annotations: { readOnlyHint: false, untrustedContentHint: false },
          execute(input) {
            validateNoInput(input);
            resetPhoto();
            return { status: "idle", cleared: true };
          },
        },
        { signal: lifecycle.signal },
      ),
    ).catch(() => undefined);

    return () => lifecycle.abort();
  }, [features, matches, selectedMatch, progress, quality, stage, status, resetPhoto]);

  const imageStackStyle = {
    "--reference-color": selectedMatch?.color ?? "#d66582",
  } as CSSProperties;
  const hasGeneratedForSelection = Boolean(generatedUrl && selectedMatch && generatedStyleId === selectedMatch.id);
  const showingGenerated = hasGeneratedForSelection && compareMode === "generated";
  const intendedStyle = MAKEUP_STYLES.find(style => style.id === activeStyleId || (!activeStyleId && style.id === requestedStyle?.id));
  const MatchContainer = guided ? 'div' : 'details';
  const PreferenceContainer = guided ? 'details' : 'div';
  const preferenceSummary = [
    OCCASIONS.find(item => item.id === preferences.occasion)?.label,
    INTENSITIES.find(item => item.id === preferences.intensity)?.label,
    PALETTES.find(item => item.id === preferences.palette)?.label,
  ].filter(Boolean).join(' · ');
  // Adjust dependent session state before children commit a changed gallery
  // request. The photo remains mounted; a previous approval cannot flash back.
  if (guided && requestedStyle && requestedStyle.requestId !== handledStyleRequest && MAKEUP_STYLES.some(style => style.id === requestedStyle.id)) {
    setHandledStyleRequest(requestedStyle.requestId);
    setActiveStyleId(requestedStyle.id);
    if (selectedMatch?.id !== requestedStyle.id || faceGuideId || fullnessGuideId) {
      setFaceGuideId(null); setFullnessGuideId(null);
      clearGeneratedOutput();
      setWorkspaceView('discover');
    }
  }
  if (lastActive !== isActive) {
    setLastActive(isActive);
    if (!isActive) setCameraOpen(false);
  }
  return (
    <div className={`muse-workspace min-h-screen bg-[var(--paper)] text-[var(--ink)]${guided ? ' guided-studio' : ''}`}>
      {(photoReading || photoInputError) && <div className="photo-source-message" role={photoInputError ? 'alert' : 'status'}>
        <span>{photoInputError || '正在读取新照片…'}{previewUrl && photoInputError && <small>当前照片和方案已保留，可重新选择。</small>}</span>
        <button type="button" onClick={photoReading ? photoSource.cancelRead : photoSource.dismissError}>{photoReading ? '取消替换' : '知道了'}</button>
      </div>}
      {guided && <nav className="guided-steps" aria-label="试妆步骤">{([
        ['analysis', '1', '照片与分析', 'analysis-panel'], ['discover', '2', '选择妆发', 'selection-panel'], ['studio', '3', '确认与出图', 'studio-panel'],
      ] as const).map(([id, number, label, panel]) => <button key={id} type="button" aria-current={(status !== 'result' ? id === 'analysis' : workspaceView === id) ? 'step' : undefined} aria-controls={status !== 'result' ? 'analyze' : panel} disabled={status !== 'result' && id !== 'analysis'} onClick={() => setWorkspaceView(id)}><span>{number}</span>{label}</button>)}</nav>}
      {guided && status === 'result' && <div className="guided-photo-status"><span>本次照片 · {photoName}</span><button type="button" onClick={() => fileInputRef.current?.click()}><RotateCcw size={15} />更换照片</button></div>}
      {guided && intendedStyle && status !== 'result' && <div className="guided-selection">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={intendedStyle.image} alt={intendedStyle.name} width={66} height={80} />
        <div><strong>想试：{intendedStyle.name}</strong><p>上传照片后，为这款妆发准备你的个人方案。</p></div>
        <button type="button" onClick={onBrowse}>换一款</button>
      </div>}
      {!guided && <header className="site-header">
        <a className="brand" href={status === 'result' ? '#result' : '#top'} onClick={() => setWorkspaceView('analysis')} aria-label="MUSE LAB 首页">
          <span>MUSE LAB</span>
          <small>MAKEUP STUDIO</small>
        </a>
        <nav aria-label="主要导航">
          <a href={status === 'result' ? '#result' : '#creator-library'} onClick={() => setWorkspaceView('discover')}>博主原帖</a>
          {status !== 'result' && <a href="#method">使用方法</a>}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" className="nav-dialog-button">隐私</Button>
            </DialogTrigger>
            <DialogContent className="privacy-dialog">
              <DialogHeader>
                <p className="eyebrow dialog-eyebrow">PRIVACY / YOUR CHOICE</p>
                <DialogTitle className="dialog-title">你决定是否启用云端分析</DialogTitle>
                <DialogDescription className="dialog-description">
                  关键点识别、比例计算、妆色示意和导回图片均在浏览器内处理。会员出图采用手动方式：你先确认方案，再自行到 ChatGPT 上传照片；网页不会自动发送出图请求或读取聊天图片。可选的 GPT 看图建议是另一项功能，只有连接账号并打开“允许发送照片”后，压缩照片、面部比例与偏好才会经本机连接服务发给 OpenAI。教程检索只发送关键词。点击平台按钮时，关键词会出现在对应网址中。
                </DialogDescription>
              </DialogHeader>
              <div className="privacy-facts">
                <div><ShieldCheck /><span><strong>出图由你发起</strong>本地分析不上传照片；在 ChatGPT 生成图片时由你自行上传，适用该服务的隐私政策。</span></div>
                <div><RotateCcw /><span><strong>随时重新选择</strong>新照片会替换上一次的临时预览。</span></div>
                <div><Sparkles /><span><strong>不是颜值评分</strong>风格排序结合面部比例与您手动选择的偏好，并非科学适配度。</span></div>
              </div>
            </DialogContent>
          </Dialog>
        </nav>
      </header>}
      {!guided && status === "result" && selectedMatch && <nav className="workspace-rail" aria-label="个人妆发工作区"><span><b>当前妆容</b>{selectedMatch.name}</span><div>{([
        ['analysis', '01 照片分析', 'analysis-panel'], ['discover', '02 挑选妆发', 'selection-panel'],
        ['studio', '03 本人出图', 'studio-panel'], ['tutorials', '04 跟练教程', 'tutorials'],
      ] as const).map(([id, label, panel]) => <button type="button" key={id} aria-pressed={workspaceView === id} aria-controls={panel} onClick={() => setWorkspaceView(id)}>{label}</button>)}</div></nav>}

      <section id="top" className="hero-shell" hidden={status === 'result'}>
        {!guided && <div className="hero-copy">
          <p className="eyebrow">AI FOR YOUR LOOK / LOCAL PREVIEW</p>
          <h1>
            看见适合你的
            <br />
            妆容与发型方向
          </h1>
          <p className="hero-description">
            先看博主原帖中的真实手法，也可以上传正脸照，探索你的妆发方向。
            照片在本地分析；本人试妆需你确认，再手动生成并导回。
          </p>
          <div className="hero-capabilities"><span><b>原帖</b> 署名与出处</span><span><b>可校正</b> 轮廓与深浅</span><span><b>本地</b> 照片分析</span></div>
          <a className="down-link" href="#analyze">
            开始分析 <ArrowDown aria-hidden="true" />
          </a>
        </div>}

        <section id="analyze" className="upload-card" aria-labelledby="upload-title">
          <div className="card-topline">
            <span>{status === "result" ? "02 / ANALYSIS" : "01 / PHOTO"}</span>
            <span className="local-note">
              <ShieldCheck aria-hidden="true" /> 关键点本地处理
            </span>
          </div>

          {!guided && <details className="cloud-connect-panel" aria-label="ChatGPT 可选云端分析">
            <summary>可选云端文字建议 · 本地分析与手动出图无需连接</summary>
            <div>
              <span className="advice-kicker">OPTIONAL / 仅用于 GPT 看图与联网</span>
              <strong>{cloudState === "connected" ? `已连接 · ${cloudEmail || "ChatGPT"}` : "连接 ChatGPT，获得更细的妆发建议"}</strong>
              <p>{cloudState === "connected"
                ? `当前模型：${cloudModel || "正在取得模型"}。可关闭照片发送，继续只使用本地功能。`
                : "这是可选的文字建议功能。会员手动出图不需要在此连接，上传照片即可开始本地分析；出图时直接打开 ChatGPT。"}</p>
            </div>
            <div className="cloud-connect-actions">
              {cloudState === "connected" ? (
                <>
                  <label><input type="checkbox" checked={cloudConsent} onChange={(event) => {
                    const enabled = event.currentTarget.checked;
                    setCloudConsent(enabled);
                    window.localStorage.setItem("muse-lab-cloud-consent", enabled ? "yes" : "no");
                    if (!enabled) {
                      cloudAbortRef.current?.abort();
                      cloudLastPhotoRef.current = null;
                      setCloudStatus("idle"); setCloudAdvice(null); setCloudSources([]); setCloudSearchNote(null);
                    }
                  }} /> 允许发送本次照片给 OpenAI</label>
                  <button type="button" onClick={async () => {
                    try { await bridgePost("/disconnect", {}); } catch { /* UI still disconnects locally. */ }
                    cloudAbortRef.current?.abort();
                    setCloudState("disconnected"); setCloudEmail(null); setCloudModel(null);
                    setCloudAdvice(null); setCloudSources([]); setCloudStatus("idle");
                    setCloudConsent(false); window.localStorage.setItem("muse-lab-cloud-consent", "no");
                  }}>断开连接</button>
                </>
              ) : (
                <>
                  <Button type="button" className="pill-button"
                    onClick={() => void (cloudState === "unavailable" ? refreshCloudConnection() : connectChatGPT())}
                    disabled={cloudState === "checking" || cloudLoginPending}>
                    {cloudState === "checking" ? "正在检查连接" : cloudLoginPending ? "正在等待授权" : cloudState === "unavailable" ? "重新检查连接" : "Continue with ChatGPT"}
                  </Button>
                  {cloudLoginPending && <span className="cloud-login-progress" role="status">
                    <LoaderCircle className="spin" aria-hidden="true" />
                    {cloudLoginStage || "请在新开的授权窗口继续；这里会自动更新连接状态。"}
                  </span>}
                  {cloudLoginPending && cloudLoginUrl && <a href={cloudLoginUrl} target="_blank" rel="noopener noreferrer">没弹出窗口？点此打开授权页</a>}
                </>
              )}
            </div>
            {cloudLoginError && <span className="cloud-connect-error" role="alert">连接未完成：{cloudLoginError}</span>}
            {cloudError && <span className="cloud-connect-error" role="alert">{cloudError}</span>}
          </details>}

          <div
            className={`upload-stage ${dragActive ? "is-dragging" : ""}`}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
          >
            {previewUrl ? (
              <div className="preview-wrap" style={imageStackStyle}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={photoImageRef}
                  className={status === "result" ? "source-photo is-hidden" : "source-photo"}
                  src={previewUrl}
                  alt="已选择的待分析照片"
                  onLoad={() => {
                    if (status === "ready") void analyzePhoto();
                    if (!guided && previewUrl && cloudState === "connected" && cloudConsent && cloudLastPhotoRef.current !== previewUrl) {
                      cloudLastPhotoRef.current = previewUrl;
                      void runCloudAnalysis();
                    }
                  }}
                  onError={() => {
                    setError("照片读取失败，请换一张 JPG、PNG 或 WEBP 图片。");
                    setStatus("error");
                  }}
                />
                <canvas
                  ref={analysisCanvasRef}
                  className={status === "result" ? "face-canvas is-visible" : "face-canvas"}
                  aria-label="叠加面部关键点的照片"
                />
                {status === "analyzing" && (
                  <div className="analysis-overlay" aria-live="polite">
                    <LoaderCircle className="spin" aria-hidden="true" />
                    <strong>{stage}</strong>
                    <span>全部计算都在当前浏览器内完成</span>
                    <Progress value={progress} className="analysis-progress" />
                    <small>{progress}%</small>
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-upload">
                <div className="upload-glyph" aria-hidden="true">
                  <ImagePlus />
                </div>
                <h2 id="upload-title">上传你的正脸照片</h2>
                <p>正面拍摄 · 无明显遮挡 · 光线均匀</p>
                <span>也可以把照片直接拖到这里</span>
              </div>
            )}
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="upload-actions">
            <input
              ref={fileInputRef}
              className="sr-only"
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                selectPhoto(file);
              }}
            />
            {previewUrl ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={status === "analyzing"}
                  className="pill-button outline-button"
                >
                  <RotateCcw aria-hidden="true" /> 换一张照片
                </Button>
                <Button
                  type="button"
                  onClick={analyzePhoto}
                  disabled={status === "analyzing"}
                  className="pill-button primary-action"
                >
                  {status === "analyzing" ? <LoaderCircle className="spin" /> : <Sparkles />}
                  {status === "result" ? "重新分析" : status === "analyzing" ? "正在分析" : "开始分析"}
                  {status !== "analyzing" && <ArrowRight aria-hidden="true" />}
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="pill-button"
                >
                  <ImagePlus aria-hidden="true" /> 选择照片
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCameraOpen(true)}
                  className="pill-button outline-button"
                >
                  <Camera aria-hidden="true" /> 拍照
                </Button>
              </>
            )}
          </div>
          <p className="privacy-line">{guided ? '照片在本机分析。确认方案后，复制指令到 ChatGPT 生成图片，再把结果导回这里。' : '照片默认只在浏览器分析。会员出图不需要本站账号连接：确认方案后由你去 ChatGPT 上传原图、生成并导回。可选的 GPT 看图建议需另行连接和允许发送照片。'}</p>
        </section>
      </section>

      <Dialog open={cameraOpen && isActive} onOpenChange={setCameraOpen}>
        <DialogContent className="camera-dialog">
          <DialogHeader>
            <DialogTitle>拍摄正脸照片</DialogTitle>
            <DialogDescription>正面面对镜头，保持光线均匀。画面只在当前浏览器中处理。</DialogDescription>
          </DialogHeader>
          <div className="camera-stage">
            <video
              ref={cameraVideoRef}
              autoPlay
              muted
              playsInline
              onLoadedMetadata={() => {
                setCameraReady(true);
                setCameraError(null);
              }}
              aria-label="摄像头实时预览"
            />
            {!cameraReady && !cameraError && <span>正在连接摄像头…</span>}
          </div>
          {cameraError && <p className="camera-error" role="alert">{cameraError}</p>}
          <div className="camera-actions">
            <Button variant="outline" className="pill-button outline-button" onClick={() => setCameraOpen(false)}>取消</Button>
            <Button variant="outline" className="pill-button outline-button" onClick={() => {
              setCameraOpen(false);
              fileInputRef.current?.click();
            }}>选择照片</Button>
            <Button className="pill-button" disabled={!cameraReady} onClick={captureCameraPhoto}>
              <Camera aria-hidden="true" /> 拍照并使用
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {!guided && status !== 'result' && <CreatorLibrary />}
      <section id="method" className="method-strip" aria-label="分析流程" hidden={guided || status === 'result'}>
        <span>FACE LANDMARKS</span>
        <strong>关键点识别</strong>
        <span>PROPORTION</span>
        <strong>比例计算</strong>
        <span>REFERENCE</span>
        <strong>妆容探索</strong>
      </section>

      {!guided && status === "error" && previewUrl && (
        <section className="cloud-result-panel cloud-fallback" aria-label="本地分析失败时的 ChatGPT 建议">
          <div className="cloud-result-heading"><div><span className="advice-kicker">FALLBACK / 云端可选</span><h3>本地关键点未完成，仍可看 GPT 建议</h3></div>
            <Button type="button" variant="outline" className="pill-button outline-button" onClick={() => void analyzePhoto()}>重试本地关键点</Button>
          </div>
          <p>没有可靠关键点时，暂时无法提供基于本次比例的出图方案；请先换一张清晰的正脸照或重试。GPT 文字建议仍可选用，但不应把脸型判断当作精确测量。</p>
          {cloudState !== "connected" && <p>请先在上方连接 ChatGPT，或换一张更清晰的正脸照片。</p>}
          {cloudState === "connected" && !cloudConsent && <p>上方照片发送开关目前关闭；开启后才会调用云端看图。</p>}
          {(cloudStatus === "analyzing" || cloudStatus === "searching") && <p role="status"><LoaderCircle className="spin" /> 正在获取妆发建议与教程来源…</p>}
          {cloudError && <p className="cloud-connect-error" role="alert">云端步骤未完成：{cloudError}</p>}
          {cloudAdvice && <><p className="cloud-overview">{cloudAdvice.overview}</p>
            <div className="cloud-style-grid">{cloudAdvice.styles.map((item) => {
              const style = MAKEUP_STYLES.find((candidate) => candidate.id === item.id);
              return style && <article key={item.id}><h4>{style.name}</h4><p>{item.reason}</p>
                <ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                <small>教程词：{item.query}</small></article>;
            })}</div>
            <div className="cloud-hair"><strong>发型与脸周</strong><ul>{cloudAdvice.hair.map((item) => <li key={item}>{item}</li>)}</ul></div>
            <p className="metric-disclaimer">{cloudAdvice.caveat} 建议仅用于尝试，不代表“最适合”。</p></>}
          {cloudSources.length > 0 && <div className="cloud-sources"><strong>联网检索来源</strong><div>{cloudSources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<ExternalLink aria-hidden="true" /></a>)}</div></div>}
          {cloudSearchNote && <p>{cloudSearchNote}</p>}
        </section>
      )}

      {status === "result" && features && quality && selectedMatch && advice && (
        <section ref={resultSectionRef} id="result" className="result-section">
          <div className="result-heading">
            <div>
              <p className="eyebrow">YOUR WORKSPACE / 一次只做一件事</p>
              <h2>{({ analysis: '照片分析', discover: '挑选妆发', studio: '本人出图', tutorials: '跟练教程' })[workspaceView]}</h2>
            </div>
            <Button variant="outline" className="pill-button outline-button" onClick={() => fileInputRef.current?.click()}>
              <RotateCcw /> 换一张照片
            </Button>
          </div>

          <div id="analysis-panel" hidden={workspaceView !== 'analysis'}>
          <div className="analysis-board">
            <div className="result-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl ?? ""}
                alt=""
                className="result-source-image"
                onLoad={(event) => drawFaceCanvas(resultCanvasRef.current, event.currentTarget, landmarks)}
              />
              <canvas ref={resultCanvasRef} className="result-face-canvas" aria-label="人脸关键点分析图" />
            </div>

            <div className="metrics-panel">
              <div className="metrics-title">
                <div>
                  <span>ANALYSIS / 本次照片</span>
                  <h3>你的面部结构观察</h3>
                </div>
                <b>{quality.geometryTier === "preliminary" ? "8 项初步比例" : quality.geometryReliable ? "8 项比例" : "比例证据受限"}</b>
              </div>
              <div className="quality-message">
                {quality.geometryReliable ? <Check aria-hidden="true" /> : <AlertCircle aria-hidden="true" />}
                <div>
                  <strong>{quality.label}</strong>
                  {!quality.geometryReliable && <span className="quality-blocker">实际暂停原因：{quality.blockers?.join("；") || "质量数据不完整"}</span>}
                  {quality.notes.map((note) => <span key={note}>{note}</span>)}
                </div>
              </div>
              <Button type="button" variant="outline" className="quality-reanalyze" onClick={() => void analyzePhoto()}><RotateCcw aria-hidden="true" />重新分析当前照片</Button>
              {quality.evidence && <details className="quality-diagnostics">
                <summary>已检测到单张人脸 · 查看照片判定依据</summary>
                <dl>
                  <div><dt>原图尺寸</dt><dd>{quality.evidence.width} × {quality.evidence.height}</dd></div>
                  <div><dt>脸部横向有效像素</dt><dd>{Math.round(quality.evidence.facePixelWidth)} px</dd></div>
                  <div><dt>眼线倾斜</dt><dd>{quality.evidence.tilt.toFixed(1)}°</dd></div>
                  <div><dt>鼻部左右投影比</dt><dd>{quality.evidence.perspectiveRatio.toFixed(2)}</dd></div>
                  <div><dt>双眼可见宽度比</dt><dd>{quality.evidence.eyeWidthBalance?.toFixed(2)}</dd></div>
                  {quality.evidence.regionCheck && <div><dt>人脸局部二次核对</dt><dd>{quality.evidence.regionCheck === "consistent" ? "初步一致" : quality.evidence.regionCheck === "unstable" ? "测量差异较大" : "未取得完整证据"}</dd></div>}
                  {quality.evidence.regionCheck && <div><dt>两次比例最大差值</dt><dd>{quality.evidence.regionDelta?.toFixed(3)}</dd></div>}
                  {quality.evidence.detectionRoute === "search" && <div><dt>人脸定位路径</dt><dd>分区找回 · {quality.evidence.searchRegionCount} 个取景</dd></div>}
                </dl>
                <p>{quality.geometryReliable ? "关键点已经识别，当前允许初步比例分析。分辨率或细节警告只提示出图细节，不等于没有识别人脸；脸型分类仍需核对。" : `关键点已经识别，暂停比例的原因：${quality.blockers?.join("；") || "质量数据不完整"}。`}</p>
                <small>二次核对只改变模型的本地取景，不增加原图像素。以上为工程启发式判定，不是经过标定的角度、照片清晰度或分类准确率。</small>
              </details>}
              {quality.geometryReliable ? <div className="insight-list" aria-label="本次照片的三个结构观察">
                <div><span>01 / 整体轮廓</span><strong>{faceStructure?.vertical} · {faceStructure?.jaw}</strong><small>脸长约为脸宽的 {features.faceRatio.toFixed(2)} 倍；下颌宽约占脸宽 {(features.jawRatio * 100).toFixed(1)}%</small></div>
                <div><span>02 / 眼部横向</span><strong>单眼平均宽度约占脸宽 {(features.eyeSpan * 100).toFixed(1)}%</strong></div>
                <div><span>03 / 下半脸</span><strong>鼻底至下巴约占脸长 {(features.lowerFace * 100).toFixed(1)}%</strong></div>
              </div> : <div className="insight-list geometry-limited" role="status" aria-label="比例证据受限说明"><div><span>本次不作自动轮廓结论</span><strong>{quality.recoveryHint}</strong><small>当前推荐不使用受限比例加分；下方仍可按你确认的轮廓、面颊状态和偏好比较全部妆容。</small></div></div>}
              <details className="metric-details">
                <summary>{quality.geometryReliable ? "查看全部 8 项测量值" : "查看原始 8 项测量值 · 证据受限，未用于推荐"}</summary>
              <dl className="metric-grid">
                {METRIC_INFO.map((metric) => (
                  <div key={metric.key}>
                    <dt>{metric.label}<small>{metric.hint}</small></dt>
                    <dd>{displayMetric(metric.key, features[metric.key])}</dd>
                  </div>
                ))}
              </dl>
              </details>
              <p className="metric-disclaimer">
                轮廓描述只是本次照片的比例区间，不等于固定的“圆脸／方脸／鹅蛋脸”身份。数值会受角度、镜头、表情与遮挡影响；它们只帮助寻找可尝试的妆容参考，不是颜值或医学评价。
              </p>
            </div>
          </div>

          <FaceShapeFit metrics={features} choice={faceShapeChoice} fullness={faceFullnessChoice}
            geometryReliable={quality.geometryReliable}
            onViewRecommendations={() => setWorkspaceView('discover')}
            onChoose={(choice) => chooseFaceShape(choice)} onUseReference={(id) => chooseFaceShape(id, id)}
            onFullnessChoose={(choice) => chooseFaceFullness(choice)} onUseFullnessReference={(id) => chooseFaceFullness(id, id)} />

          {!guided && <details className="studio-disclosure" open={cloudAdvice || cloudStatus === "analyzing" || cloudStatus === "searching" ? true : undefined}>
          <summary>可选 GPT 看图建议 · 手动会员出图无需连接</summary>
          <section className="cloud-result-panel" aria-label="ChatGPT 妆发建议">
            <div className="cloud-result-heading">
              <div><span className="advice-kicker">CHATGPT / 可选看图建议</span><h3>结合你的照片，探索妆发方向</h3></div>
              {cloudState === "connected" && cloudConsent && (
                <Button type="button" variant="outline" className="pill-button outline-button"
                  disabled={cloudStatus === "analyzing" || cloudStatus === "searching"}
                  onClick={() => void runCloudAnalysis()}>
                  {cloudStatus === "analyzing" || cloudStatus === "searching" ? "正在处理" : "重新询问 GPT"}
                </Button>
              )}
            </div>
            {cloudState !== "connected" && <p>目前只展示本地规则分析。连接 ChatGPT 后，你可以选择发送照片，获取更灵活的妆容与发型建议。</p>}
            {cloudState === "connected" && !cloudConsent && <p>照片发送已关闭。打开上方开关后，才会调用云端看图。</p>}
            <p className="cloud-candidate-note">可选 GPT 看图会从 {MAKEUP_STYLES.length} 种风格按偏好与已有比例预选最多 8 个候选，并优先包含你的自选款，再让 GPT 比较；不是覆盖所有妆容的“最适合”证明。</p>
            {cloudStatus === "analyzing" && <p role="status"><LoaderCircle className="spin" /> 正在由 ChatGPT 阅读照片并生成妆发建议…</p>}
            {cloudStatus === "searching" && <p role="status"><LoaderCircle className="spin" /> 妆发建议已生成，正在联网寻找教程来源…</p>}
            {cloudError && cloudState === "connected" && <p className="cloud-connect-error" role="alert">云端步骤未完成：{cloudError}。下方本地分析与平台搜索仍可使用。</p>}
            {cloudAdvice && (
              <>
                <p className="cloud-overview">{cloudAdvice.overview}</p>
                {cloudAdvice.observations.length > 0 && <ul className="cloud-observations">{cloudAdvice.observations.map((item) => <li key={item}>{item}</li>)}</ul>}
                <div className="cloud-style-grid">{cloudAdvice.styles.map((item, index) => {
                  const style = MAKEUP_STYLES.find((candidate) => candidate.id === item.id);
                  if (!style) return null;
                  return <article key={`${item.id}-${index}`}>
                    <span className="advice-kicker">{String(index + 1).padStart(2, "0")} / 可尝试方向</span>
                    <h4>{style.name}</h4><p>{item.reason}</p>
                    <ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                    <button type="button" onClick={() => chooseStyle(style.id)}>选择这套妆容方案 <ArrowRight aria-hidden="true" /></button>
                    {item.query && <small>教程词：{item.query}</small>}
                  </article>;
                })}</div>
                {cloudAdvice.hair.length > 0 && <div className="cloud-hair"><strong>发型与脸周尝试</strong><ul>{cloudAdvice.hair.map((item) => <li key={item}>{item}</li>)}</ul></div>}
                <p className="metric-disclaimer">{cloudAdvice.caveat} GPT 的建议是审美尝试，不是经过真人试妆验证的适配度。</p>
              </>
            )}
            {cloudSources.length > 0 && <div className="cloud-sources"><strong>联网找到的教程来源</strong><small>以下为网页检索来源，并非平台全量排名；打开后请核对内容。</small>
              <div>{cloudSources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<ExternalLink aria-hidden="true" /></a>)}</div>
            </div>}
            {cloudSearchNote && <p className="cloud-search-note">{cloudSearchNote}</p>}
          </section>
          </details>}
          <div className="workspace-next"><p>识别结果可校正，不满意再改；不必先手选脸型才能继续。</p><button type="button" onClick={() => setWorkspaceView('discover')}>去挑选妆发 <ArrowRight size={17} /></button></div>
          </div>

          <section className="look-lab" aria-label="妆容探索与进阶步骤">
            <div id="selection-panel" hidden={workspaceView !== 'discover'}>
            {!guided && <CreatorLibrary />}
            <MatchContainer className="local-match-disclosure">
            {!guided && <summary>基于我的照片选妆 <span>已有原创配方 · 与博主原帖分开</span></summary>}
            {guided ? <div className="guided-choice-heading"><div><h2>选择想试的妆发</h2><p>先选喜欢的风格，下一步核对放在你脸上的方案。</p></div><button type="button" className="workspace-secondary" onClick={onBrowse}>逛全部妆发 <ArrowRight size={16} /></button></div> : <div className="look-lab-heading">
              <div>
                <p className="eyebrow">LOOK STUDIO / 你的妆容方向</p>
                <h2>按你的条件，筛出可尝试的方向。</h2>
              </div>
              <p>系统先比较本人比例和明确偏好。参考人物展示风格，不是你的生成结果。</p>
            </div>}

            {guided && <div className="guided-plan-action" aria-label="当前选中的妆发与下一步">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selectedMatch.image} alt={`${selectedMatch.name}已选参考`} width={60} height={72} />
              <div><span>当前选择</span><strong>{selectedMatch.name}</strong><p>进入方案后，由你确认是否准备出图。</p></div>
              <button type="button" className="workspace-primary" onClick={() => setWorkspaceView('studio')}>看我的方案 <ArrowRight size={17} /></button>
            </div>}
            {!guided && <div className="catalog-discover"><p>{MAKEUP_STYLES.length} 款独立参考 · 可自由选妆，不会自动生成。</p><a href="#style-library" onClick={() => { setCatalogOpen(true); setCatalogQuery(""); setCatalogGroup("all"); setCatalogCollection("all"); }}>打开完整图库 <ArrowRight size={16} /></a></div>}
            <PreferenceContainer className={guided ? 'guided-preferences' : undefined}>
            {guided && <summary><span><strong>调整推荐条件</strong><small>{preferenceSummary}</small></span><span className="guided-preferences-edit">修改条件</span></summary>}
            <div className="preference-panel">
              <div className="preference-group" aria-label="选择场合">
                <strong>01 场合</strong>
                <div className="segmented-options">
                  {OCCASIONS.map((option) => (
                    <button key={option.id} type="button" className={preferences.occasion === option.id ? "is-active" : ""}
                      aria-pressed={preferences.occasion === option.id}
                      onClick={() => choosePreferences({ occasion: option.id })}>
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="preference-group" aria-label="选择妆感浓淡">
                <strong>02 妆感</strong>
                <div className="segmented-options">
                  {INTENSITIES.map((option) => (
                    <button key={option.id} type="button" className={preferences.intensity === option.id ? "is-active" : ""}
                      aria-pressed={preferences.intensity === option.id}
                      onClick={() => choosePreferences({ intensity: option.id })}>
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="preference-group" aria-label="选择色调偏好">
                <strong>03 色调偏好</strong>
                <div className="segmented-options">
                  {PALETTES.map((option) => (
                    <button key={option.id} type="button" className={preferences.palette === option.id ? "is-active" : ""}
                      aria-pressed={preferences.palette === option.id}
                      onClick={() => choosePreferences({ palette: option.id })}>
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <details className="studio-disclosure personal-options">
              <summary>进阶与个人补充 <span>{preferences.level === "starter" ? "入门" : "进阶"} · {MAKEUP_FOCUS_OPTIONS.find(item => item.id === makeupFocus)?.label} · {eyelidSpace === "unknown" ? "眼皮空间未补充" : eyelidSpace === "limited" ? "眼皮空间较少" : "眼皮空间较多"}</span></summary>
              <div className="preference-panel">
              <div className="preference-group" aria-label="选择教程层级">
                <strong>04 学习层级</strong>
                <div className="segmented-options">
                  <button type="button" className={preferences.level === "starter" ? "is-active" : ""}
                    aria-pressed={preferences.level === "starter"}
                    onClick={() => choosePreferences({ level: "starter" }, false)}>入门</button>
                  <button type="button" className={preferences.level === "advanced" ? "is-active" : ""}
                    aria-pressed={preferences.level === "advanced"}
                    onClick={() => choosePreferences({ level: "advanced" }, false)}>进阶</button>
                </div>
              </div>
              <div className="preference-group" aria-label="确认妆面重点">
                <strong>05 想突出哪里（你决定，不由照片猜测）</strong>
                <div className="segmented-options">{MAKEUP_FOCUS_OPTIONS.map((option) => <button key={option.id} type="button" aria-pressed={makeupFocus === option.id} className={makeupFocus === option.id ? "is-active" : ""} onClick={() => choosePersonalMatch(option.id, eyelidSpace)}>{option.label}</button>)}</div>
              </div>
              <div className="preference-group" aria-label="确认眼皮可见空间">
                <strong>06 睁眼时的眼皮空间（可选，手动确认）</strong>
                <div className="segmented-options">{EYELID_SPACE_OPTIONS.map((option) => <button key={option.id} type="button" aria-pressed={eyelidSpace === option.id} className={eyelidSpace === option.id ? "is-active" : ""} onClick={() => choosePersonalMatch(makeupFocus, option.id)}>{option.label}</button>)}</div>
                <small>关键点无法可靠判断内双或单眼皮，按实际睁眼状态补充；不改变本人眼形。</small>
              </div>
            </div>

            <ComplexionFit photo={photoComplexion} choice={complexionChoice} target={complexion} undertone={skinUndertone} onChange={chooseComplexion} />
            </details>
            </PreferenceContainer>
            <details className="studio-disclosure matching-evidence"><summary>{!quality.geometryReliable ? "比例受限 · 按偏好比较" : !faceShape ? "轮廓未确定 · 可继续选妆" : "已使用本人比例与轮廓 · 查看依据"}</summary><p>{faceShapeChoice === "auto" ? !faceShape ? "无需先手动选脸型即可继续推荐；不强行采用单一轮廓模板。所有妆容仍可选择。" : "已自动采用初步轮廓布局，判断不对时可手动更改。" : "当前轮廓由你手动确认，优先于自动推测。"} 面颊和眼皮信息由本人补充。先满足场合、浓淡、色调与重点，再比较照片表观深浅及本人位置；不判断种族、族裔或国籍，也不是最佳适配率。</p></details>
            <div id="recommendations"><RecommendationCards styles={recommendedMatches} selectedId={selectedMatch.id} onSelect={chooseStyle}
              compact={guided}
              browseHref={guided ? '/?view=discover' : '#style-library'}
              metrics={features} preferences={preferences} context={matchContext} faceShape={faceShape} fullness={faceFullnessChoice}
              eligibleCount={recommendationPlan.eligibleCount} photoUrl={previewUrl}
              onBrowseAll={() => { if (guided) onBrowse?.(); else { setCatalogOpen(true); setWorkspaceView('discover'); } }}
              onShowMore={() => setRecommendationExpansion({ key: recommendationKey, count: Math.min(recommendationCount + 3, recommendationPlan.eligibleCount) })} /></div>

            <details className="placement-fit-explanation">
              <summary>为什么这款需要这些位置调整？ · {selectedMatch.placementFit.label}</summary>
              <p>{selectedMatch.placementFit.reason}</p>
              <dl><div><dt>本次依据</dt><dd>{selectedMatch.placementFit.source}。{faceShapeChoice === "auto" ? "轮廓来自初步规则，请在上方核对。" : "轮廓由你手动确认。"}</dd></div>
                <div><dt>参考原配方</dt><dd>{selectedMatch.placementFit.reference}</dd></div>
                <div><dt>放到本人脸上</dt><dd>{selectedMatch.placementFit.personal}</dd></div></dl>
              <ul>{selectedMatch.placementFit.changes.map(change => <li key={change}>{change}</li>)}</ul>
              <small>比较的是摆放调整步骤，不是脸型好坏或已验证适配度。照片比例受限时只使用你的手动补充；自选参考与出图工作台手动设置优先。</small>
            </details>
            <div className="workspace-next"><p>已选 {selectedMatch.name} · 仅选择，不会自动出图。</p><button type="button" onClick={() => setWorkspaceView('studio')}>查看本人出图方案 <ArrowRight size={17} /></button></div>
            </MatchContainer>
            </div>
            <div id="studio-panel" hidden={workspaceView !== 'studio'}>
            <div className="look-compare" style={{ "--match-color": selectedMatch.color } as CSSProperties}>
              <figure className="look-figure">
                <div className="look-frame user-look-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl ?? ""} alt="你本次上传的原照片" />
                </div>
                <figcaption><b>本人原图</b><span>未经处理</span></figcaption>
              </figure>
              <div className="compare-middle" aria-hidden="true"><ArrowRight /></div>
              <figure className="look-figure">
                <div className="look-frame result-look-frame">
                  <canvas ref={stylePreviewCanvasRef} className="style-preview-canvas"
                    style={{ display: compareMode === "illustration" ? undefined : "none" }}
                    aria-label={`在本人照片上预览${selectedMatch.name}的眼颊唇区域`} />
                  {showingGenerated && generatedUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={generatedUrl} alt={`用户导回的本人${generatedLookName || selectedMatch.name}妆后图`} />
                  )}
                  {!showingGenerated && compareMode !== "illustration" && <div className="generation-empty-state">
                    <Sparkles aria-hidden="true" /><strong>等待你确认并导回妆后图</strong>
                    <p>选择妆容 → 确认方案 → 在 ChatGPT 生成 → 导回这里</p>
                    <small>原图不会被覆盖，也不会用参考模特替代本人。</small>
                  </div>}
                </div>
                <figcaption><b>本人 · {showingGenerated ? generatedLookName : selectedMatch.name}</b><span>{showingGenerated ? "用户导入 · 请核对本人身份与妆效" : compareMode === "illustration" ? "关键点妆色示意 · 不是真实妆后图" : "尚未导回 · 出图由你在 ChatGPT 发起"}</span></figcaption>
              </figure>
            </div>
            <div className="image-compare-toolbar">
              <div className="ai-output-switch" aria-label="切换对照图类型">
                <button type="button" aria-pressed={compareMode === "generated"} onClick={() => setCompareMode("generated")}>妆后图对照</button>
                <button type="button" aria-pressed={compareMode === "illustration"} onClick={() => setCompareMode("illustration")}>关键点妆色示意</button>
              </div>
              {hasGeneratedForSelection && generatedUrl && <a className="ai-download" href={generatedUrl} download={generatedFileName}>保存已导回图片</a>}
            </div>
            {compareMode === "illustration" && <div className="look-preview-control">
              <label className="preview-strength" htmlFor="preview-strength">
                <strong>关键点示意强度</strong>
                <input id="preview-strength" type="range" min="0" max="100" value={previewStrength}
                  onChange={(event) => setPreviewStrength(Number(event.currentTarget.value))} />
                <output htmlFor="preview-strength">{previewStrength}%</output>
              </label>
              <span>{previewStrength === 0
                ? "当前强度为 0%，右图与原图完全相同；调高滑块即可看到妆色示意。"
                : "两侧都是同一张照片；右侧仅按关键点叠加可调的眼、颊、唇妆色，不能预测真实上妆效果。已有妆容会影响预览，建议用素颜或淡妆正脸照。"}</span>
            </div>}

            <div id="image-workbench"><ChatGPTMakeupStudio key={`${previewUrl}:${selectedMatch.id}`}
              isActive={isActive && workspaceView === 'studio'}
              configurationKey={`${JSON.stringify(preferences)}:${faceShapeChoice}:${faceFullnessChoice}:${makeupFocus}:${eyelidSpace}:${complexionChoice}:${skinUndertone}:${photoComplexion?.lightness}:${JSON.stringify(features)}:${studioStyle?.image}:${studioStyle?.hairPreset}:${faceGuideId}:${fullnessGuideId}`}
              photoUrl={previewUrl ?? ""} photoName={photoName} style={studioStyle ?? selectedMatch} preferences={preferences} metrics={features}
              personalPlacementNotes={personalPlacementNotes} geometryReliable={quality.geometryReliable} contourReliable={matchContext.contourReliable}
              faceShape={faceShape} fullness={faceFullnessChoice} referenceLabel={activeFullnessGuide ? `${activeFullnessGuide.label}面颊 · ${selectedMatch.name}原创妆发参考（仅为面颊状态示例，不复制其脸型与体积）` : activeFaceGuide ? `${activeFaceGuide.label}轮廓 · ${selectedMatch.name}原创妆发参考` : undefined}
              onInvalidate={clearGeneratedOutput}
              onImport={(result) => {
                acceptReturnedLook({ ...result, styleId: selectedMatch.id });
                setCompareMode("generated");
              }} /></div>

            <details className="studio-disclosure selected-summary"><summary>本款概览与入门顺序 · {selectedMatch.name}</summary>
            <div className="selected-look-details">
              <div className="selected-look-intro">
                <span className="advice-kicker">当前探索 / {selectedMatch.english}</span>
                <h3>{selectedMatch.name}</h3>
                <p>{selectedMatch.description}</p>
                <div className="tag-row">{selectedMatch.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                <strong className="reason-caption">为什么排在这里</strong>
                <ul className="reason-list">{selectedMatch.reasons.map((reason) => <li key={reason}><Check /> {reason}</li>)}</ul>
                {Boolean(selectedMatch.cautions?.length) && <div className="match-cautions"><strong>尝试前需确认</strong><ul>{selectedMatch.cautions?.map((note) => <li key={note}>{note}</li>)}</ul></div>}
                <p className="ranking-note">这是透明规则生成的尝试顺序，不是经过真人试妆验证的“适配度百分比”。换场合、妆感或色调可以重新排序。</p>
                <Button className="pill-button search-copy" onClick={() => copySearchTerm(selectedMatch)}>
                  {copiedId === selectedMatch.id ? <Check /> : <Copy />}
                  {copiedId === selectedMatch.id ? "已复制教程词" : "复制教程搜索词"}
                </Button>
              </div>
              <div className="selected-look-steps">
                <div className="steps-title"><strong>{preferences.level === "advanced" ? "进阶拆解" : "入门步骤"}</strong><span>{preferences.level === "advanced" ? "分区 / 叠色 / 边界" : "从薄到浓，逐步尝试"}</span></div>
                <ol>{(preferences.level === "advanced" ? selectedMatch.advancedSteps : selectedMatch.steps).map((step, index) => (
                  <li key={step}><span>{String(index + 1).padStart(2, "0")}</span>{step}</li>
                ))}</ol>
              </div>
            </div>
            </details>

            {personalizedMakeup && <details className="personalized-region-plan">
              <summary>看看「{selectedMatch.name}」怎么放到你的脸上<span>配色与质地保留 · 摆放按本人</span></summary>
              <p>{personalizedMakeup.boundary}</p>
              {personalizedMakeup.preferenceNotes.length > 0 && <ul className="personalized-preference-notes">{personalizedMakeup.preferenceNotes.map(note => <li key={note}>{note}</li>)}</ul>}
              <div className="personalized-region-grid">{personalizedMakeup.regions.map(region => <article key={region.id} data-region={region.id}>
                <h4>{region.region}</h4><dl><dt>本款配色与质地</dt><dd>{region.target}</dd><dt>按本人位置摆放</dt><dd>{region.placement}</dd></dl>
              </article>)}</div>
            </details>}
            <div className="workspace-next"><button type="button" onClick={() => setWorkspaceView('discover')}>返回选妆</button><button type="button" onClick={() => { if (guided && onTutorials) onTutorials(selectedMatch); else setWorkspaceView('tutorials'); }}>查看本款步骤与教程 <ArrowRight size={17} /></button></div>
            </div>

            <div hidden={guided || workspaceView !== 'discover'}>
            <details id="style-library" className="studio-disclosure catalog-disclosure" open={catalogOpen} onToggle={event => setCatalogOpen(event.currentTarget.open)}>
            <summary>已有原创图库 <span>{MAKEUP_STYLES.length} 款保留 · 相近妆效合并入口 · 展开筛选</span></summary>
            <div className="catalog-title"><div><span>STYLE LIBRARY / {MAKEUP_STYLES.length} 种妆容方向</span><h3>寻找另一种风格。</h3></div><small>每款都有独立原创成年人物参考；图片、配方与出图指令一一对应，不复制模特五官。</small></div>
            <div className="catalog-search-tools">
              <label>找到想试的妆<input type="search" aria-label="搜索妆容名称、颜色或妆效" value={catalogQuery} onChange={(event) => setCatalogQuery(event.currentTarget.value)} placeholder="试试：婚礼、复古、中式、蓝、哑光、红唇…" /></label>
<label>图库范围<select aria-label="妆容图库范围" value={catalogCollection} onChange={(event) => setCatalogCollection(event.currentTarget.value as CatalogCollection)}><option value="all">完整图库 · {MAKEUP_STYLES.length} 款</option><option value="eastasia">东亚风格新款 · {MAKEUP_STYLES.filter((style) => style.collection === "eastasia").length} 款</option><option value="tutorial">上一批教程妆发 · {MAKEUP_STYLES.filter((style) => style.collection === "tutorial").length} 款</option><option value="precision">区域妆发 · {MAKEUP_STYLES.filter((style) => style.collection === "precision").length} 款</option><option value="night">上一批原创妆发 · {MAKEUP_STYLES.filter((style) => style.collection === "night").length} 款</option><option value="evening">上一批妆发 · {MAKEUP_STYLES.filter((style) => style.collection === "evening").length} 款</option><option value="global">多肤色妆效 · {MAKEUP_STYLES.filter((style) => style.collection === "global").length} 款</option><option value="afternoon">持续新增 · {MAKEUP_STYLES.filter((style) => style.collection === "afternoon").length} 款</option><option value="noon">午间新增 · {MAKEUP_STYLES.filter((style) => style.collection === "noon").length} 款</option><option value="latest">凌晨新增 · {MAKEUP_STYLES.filter((style) => style.collection === "explore").length} 款</option><option value="new">上一批扩展 · {MAKEUP_STYLES.filter((style) => style.collection === "expanded").length} 款</option><option value="trend">有来源的趋势灵感</option></select></label>
              <label>参考肤色分类<select aria-label="参考照片肤色深浅分类" value={catalogComplexion} onChange={(event) => setCatalogComplexion(event.currentTarget.value as CatalogComplexion)}>{CATALOG_COMPLEXIONS.map(item => <option key={item.id} value={item.id} disabled={item.id === "near" && !complexion}>{item.label} · {catalogDepthCounts[item.id]} 款</option>)}</select></label>
            </div>
            <label className="catalog-variants-toggle"><input type="checkbox" checked={showCatalogVariants} onChange={event => setShowCatalogVariants(event.target.checked)} />展开相近妆效的所有变体（实际配色、腮红、发型或深浅不同；不删除原图）</label>
            <p className="catalog-results-note" role="status">匹配筛选 {visibleCatalog.length} / {MAKEUP_STYLES.length} 款 · {catalogFamilies.length} 个近似妆效组 · 已加载 {pagedCatalog.length}/{catalogDisplay.length} 个{showCatalogVariants ? '变体' : '入口'}。</p>
            <details className="catalog-colour-help"><summary>深浅分类为何改变？</summary><p>以前把局部亮度直接当作肤色档位，偏亮曝光会将深棕参考错分为中等。本轮对明显错分的参考人工复核，保留原始采样，不压暗图片伪造覆盖；其余仍是照片估计，受曝光和妆色影响。“接近”现指同一浏览档位，不再混用明度差。未知单列，不按族裔、发型或提示词猜测；不是底调、粉底色号或科学适配率。</p></details>
            {catalogComplexion === "near" && !complexion && <p className="catalog-results-note" role="status">本次深浅比较已关闭或照片采样受限，暂不展示“相近”结果。可选择具体深浅档，或恢复全部；不会用未知图凑数。</p>}
            {catalogCollection === "eastasia" && <p className="catalog-results-note">此分组展示东亚风格妆发与原创虚构成年参考人物，不是上传人物的身份分类。所有人均可选择；仍按本人轮廓、实际位置、偏好和照片表观深浅比较，不移植参考肤色或五官。</p>}
            <div className="catalog-topic-shortcuts" role="group" aria-label="妆容主题快捷搜索">
              <span>快捷探索</span>{["通勤", "婚礼", "红唇", "哑光"].map((term) => <button type="button" key={term} aria-pressed={catalogQuery === term && catalogGroup === "all" && catalogCollection === "all"} onClick={() => { setCatalogQuery(term); setCatalogGroup("all"); setCatalogCollection("all"); }}>{term}</button>)}
              <button type="button" onClick={() => { setCatalogQuery(""); setCatalogGroup("all"); setCatalogCollection("all"); setCatalogSort("recommended"); setCatalogComplexion("all"); }}>浏览全部 {MAKEUP_STYLES.length} 款</button>
            </div>
            <details className="catalog-more-filters">
              <summary>更多筛选与排序 <span>{catalogGroup === "all" ? "全部风格" : STYLE_GROUPS.find(item => item.id === catalogGroup)?.label} · {catalogSort === "light-first" ? "轻透优先" : catalogSort === "name" ? "名称顺序" : "本次规则顺序"}</span></summary>
              <label>浏览顺序<select aria-label="妆容浏览顺序" value={catalogSort} onChange={(event) => setCatalogSort(event.currentTarget.value as CatalogSort)}><option value="recommended">按本次规则尝试顺序</option><option value="light-first">从轻透到鲜明</option><option value="name">按名称浏览</option></select></label>
            <div className="catalog-group-tabs" role="group" aria-label="妆容分类">
              <button type="button" aria-pressed={catalogGroup === "all"} onClick={() => setCatalogGroup("all")}>全部 {MAKEUP_STYLES.length}</button>
              {STYLE_GROUPS.map(({ id, label }) => <button key={id} type="button" aria-pressed={catalogGroup === id} onClick={() => setCatalogGroup(id)}>{label}</button>)}
            </div>
            </details>
            <div className="style-catalog-grid">
              {pagedCatalog.map((match, index) => (
                <button key={match.id} type="button" className={`style-tile ${selectedMatch.id === match.id ? "is-selected" : ""}`}
                  aria-pressed={selectedMatch.id === match.id} onClick={() => chooseStyle(match.id)}>
                  {match.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={match.image} alt={`${match.name}原创妆发风格参考`} loading="lazy" />
                  ) : <span className="style-recipe-preview" style={{ "--recipe-eye": match.preview.eye, "--recipe-cheek": match.preview.blush, "--recipe-lip": match.preview.lip } as CSSProperties}>
                    <small>PALETTE / 原创文字配方</small><b>{match.name}</b><span className="recipe-swatch-row"><i><span />眼妆</i><i><span />腮红</i><i><span />唇妆</i></span><em>配色示意 · 暂无专属参考图<br />不是实际生成效果</em>
                  </span>}
                  <span className="style-tile-copy"><small>{String(index + 1).padStart(2, "0")} / {match.english}</small><strong>{match.name}</strong><em>{match.tags.slice(0, 2).join(" · ")}</em><span className="reference-depth-badge">{referenceDepthLabel(match.id)}</span>{!showCatalogVariants && catalogFamilies.find(group => makeupFamilyKey(group.primary) === makeupFamilyKey(match))!.variants.length > 1 && <span className="style-collection-badge">{catalogFamilies.find(group => makeupFamilyKey(group.primary) === makeupFamilyKey(match))!.variants.length} 款相近妆效 · 勾选展开变体</span>}</span>
                </button>
              ))}
            </div>
            {pagedCatalog.length < catalogDisplay.length && <button className="catalog-load-more" type="button" onClick={() => setCatalogPage({ key: catalogPageKey, count: catalogPageCount + 12 })}>再加载 {Math.min(12, catalogDisplay.length - pagedCatalog.length)} 个入口 · 已加载 {pagedCatalog.length}/{catalogDisplay.length}</button>}
            {!visibleCatalog.length && <div className="catalog-empty"><p>没有同时符合这些条件的妆容。可减少搜索词，或恢复全部图库；你已经选择的方案仍保留。</p><button type="button" onClick={() => { setCatalogQuery(""); setCatalogGroup("all"); setCatalogCollection("all"); setCatalogComplexion("all"); }}>清除图库筛选</button></div>}
            </details>
            </div>
          </section>

          <section id="tutorials" className="advice-section" aria-label="根据照片生成的妆发建议" hidden={workspaceView !== 'tutorials'}>
            {guided && <div className="workspace-next"><button type="button" onClick={() => setWorkspaceView('studio')}>返回出图方案</button><button type="button" onClick={() => onTutorials?.(selectedMatch)}>浏览本款图文教程库 <ArrowRight size={17} /></button></div>}
            <div className="advice-heading">
              <div>
                <p className="eyebrow">YOUR PLAN / 技巧与教程</p>
                <h2>选一个主题，跟着步骤练。</h2>
              </div>
              <p>当前教程：{selectedMatch.name}。文字步骤按本款与本人位置编写，视频核对层级分别标注。</p>
            </div>
            <div className="tutorial-topic-tabs" role="group" aria-label="选择教程主题">{advice.topics.map(topic => <button type="button" key={topic.id} aria-pressed={activeTutorialTopic === topic.id} aria-controls={`tutorial-${topic.id}`} onClick={() => setActiveTutorialTopic(topic.id)}>{topic.category}</button>)}</div>
            <div className="advice-grid focused-advice">
              {advice.topics.map((topic, topicIndex) => {
                const defaultScope = topic.id === "hair" ? topic.tutorialSearch.scopes.find(item => item.id === "hair-technique") || topic.tutorialSearch.scopes[0] : topic.tutorialSearch.scopes[0];
                const scope = topic.tutorialSearch.scopes.find((item) => item.id === activeVideoScopes[topic.id]) || defaultScope;
                const currentVideoResults = videoResultKey === videoSearchKey;
                const scopeResult = currentVideoResults ? videoScopeResults[topicIndex]?.find((item) => item.id === scope.id) : undefined;
                const liveVideos = currentVideoResults ? scopeResult?.videos ?? (scope.id === topic.tutorialSearch.scopes[0].id ? videoResults[topicIndex] ?? [] : []) : [];
                const scopeAvailable = scopeResult?.available ?? (scope.id === topic.tutorialSearch.scopes[0].id && videoAvailability[topicIndex]);
                return <article id={`tutorial-${topic.id}`} className="advice-card" key={topic.id} hidden={activeTutorialTopic !== topic.id}>
                  <span className="advice-kicker">{topic.category}</span>
                  <h3>{topic.title}</h3>
                  <p>{topic.reason}</p>
                  <div className="tutorial-scope-options" role="group" aria-label={`${topic.category}教程范围`}>{topic.tutorialSearch.scopes.map((item) => <button type="button" key={item.id} aria-pressed={item.id === scope.id} onClick={() => setActiveVideoScopes((current) => ({ ...current, [topic.id]: item.id }))}>{item.label}</button>)}</div>
                  <details className="tutorial-plan-overview"><summary>本款配方与本人位置概览</summary>
                  <ol className="advice-overview">
                    {topic.steps.map((step, index) => (
                      <li key={step}><span>{String(index + 1).padStart(2, "0")}</span>{step}</li>
                    ))}
                  </ol>
                  </details>
                  <TutorialPractice key={`${selectedMatch.id}:${scope.id}`} steps={topic.practice} scopeId={scope.id} />
                  <div className="tutorial-search">
                    <strong>相关教程候选</strong>
                    <details className="tutorial-query-brief"><summary>检索目标与必要条件</summary><small>本范围关键词：{scope.query}</small><small lang="en">English search: {scope.internationalQuery}</small><div className="tutorial-required-tags">{scope.requiredGroups.map((group, index) => <span key={index}>{group.slice(0, 3).join(" / ")}</span>)}</div><small>以上每一组至少命中一项，且须位于对应区域；拒绝测评、美甲与无关脸型。自动候选只核对标题，不验证视频画面。</small></details>
                    {scopeResult?.retrieval && <div className="retrieval-audit"><span>本范围独立核对 {scopeResult.retrieval.candidateCount} 个标题</span><b>通过并展示 {scopeResult.retrieval.shownCount} 条</b><small>{scopeResult.retrieval.fallbackUsed ? "主检索为空，已使用同主题短词；必要条件没有放宽。" : "按原主题查询，未放宽必要条件。"}</small></div>}
                    <div className="live-video-results" aria-live="polite">
                      {(videoStatus === "loading" || !currentVideoResults) && <span>正在核对哔哩哔哩视频标题…</span>}
                      {liveVideos.length > 0 && (
                        <ul>
                          {liveVideos.map((video) => (
                            <li key={video.url}>
                              <a href={video.url} target="_blank" rel="noopener noreferrer">
                                <span>{video.title}<small>哔哩哔哩 · {video.author} · {video.matchReason}</small></span>
                                <ExternalLink aria-hidden="true" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                      {currentVideoResults && videoStatus !== "loading" && videoStatus !== "idle" && !liveVideos.length && (
                        <span>{scopeAvailable ? "本范围没有通过必要主题核对的直达视频，不用泛化内容凑数。可切换局部技法或使用下方对应搜索入口。" : "本范围直达检索暂受平台限制，可使用下方对应搜索；这不是已验证的推荐视频。"}</span>
                      )}
                    </div>
                    {techniqueArticlesFor(selectedMatch.id, scope.id).length > 0 && <details className="technique-practice"><summary>本款局部技法文章 · 非对应整妆</summary><ul>{techniqueArticlesFor(selectedMatch.id, scope.id).map(article => <li key={article.url}><a href={article.url} target="_blank" rel="noopener noreferrer"><span>{article.title}<small>来源核对 {article.checkedAt}</small></span><ExternalLink aria-hidden="true" /></a><b>{article.evidence}</b><small>{article.mismatch}</small></li>)}</ul></details>}
{techniqueVideosFor(selectedMatch.id, scope.id, selectedMatch.hairPreset).length > 0 && <details className="technique-practice"><summary>局部技法来源 · 视频 / 图文 · 非对应整妆</summary><p>视频和图文分别标注；手法练习与对应整妆分开，并说明核对层级及不能照搬的差异。</p><ul>{techniqueVideosFor(selectedMatch.id, scope.id, selectedMatch.hairPreset).map(video => <li key={video.url}><a href={video.url} target="_blank" rel="noopener noreferrer"><span>{video.title}<small>{techniqueSourceLabel(video)} · {video.author} · {video.mediaType === "article" ? "文字步骤核对，非视频" : video.reviewLevel === "segments" ? "已查看标注片段，非完整观看" : video.evidence ? "文字核对，未观看" : "标题核对，未观看"} · {video.checkedAt}</small></span><ExternalLink aria-hidden="true" /></a><b>练什么：{video.practice}</b><small>{video.evidence || "只核对公开元信息，未读取完整字幕，未观看画面。"}</small>{video.sourcePage && <a href={video.sourcePage} target="_blank" rel="noopener noreferrer">创作者文字步骤<ExternalLink aria-hidden="true" /></a>}<small>{video.mismatch}</small></li>)}</ul></details>}
                    <div className="platform-links primary-platforms">{VIDEO_PLATFORMS.filter(platform => ["bilibili", "youtube"].includes(platform.id)).map(platform => <a key={platform.id} href={videoSearchUrl(platform.id, scope.query, scope.internationalQuery)} target="_blank" rel="noopener noreferrer" aria-label={`在${platform.name}搜索${topic.category}教程，新窗口打开`}>{platform.name}<ExternalLink aria-hidden="true" /></a>)}</div>
                    <details className="platform-disclosure"><summary>更多平台 · 使用本范围中英文关键词搜索</summary>
                    <strong className="platform-title">中文平台 · 一键搜索</strong>
                    <div className="platform-links">
                      {VIDEO_PLATFORMS.filter((platform) => platform.language === "zh" && platform.id !== "bilibili").map((platform) => (
                        <a
                          key={platform.id}
                          href={videoSearchUrl(platform.id, scope.query, scope.internationalQuery)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`在${platform.name}搜索${topic.category}教程，新窗口打开`}
                          title={platform.detail}
                        >
                          {platform.name}<ExternalLink aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                    <strong className="platform-title">国际平台与全网视频</strong>
                    <div className="platform-links">
                      {VIDEO_PLATFORMS.filter((platform) => platform.language === "en" && platform.id !== "youtube").map((platform) => (
                        <a key={platform.id} href={videoSearchUrl(platform.id, scope.query, scope.internationalQuery)}
                          target="_blank" rel="noopener noreferrer"
                          aria-label={`在${platform.name}搜索${topic.category}教程，新窗口打开`}
                          title={`${platform.detail}；英文关键词：${scope.internationalQuery}`}>
                          {platform.name}<ExternalLink aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                    </details>
                  </div>
                </article>;
              })}
            </div>
            <details className="studio-disclosure tutorial-disclaimer"><summary>检索与参考说明</summary><p>整妆、眼、唇、发型结构和脸周位置分开检索。自动直达候选只核对标题中的必要条件，不是内容已验证；手工选取的局部视频另标文字或画面片段核对层级。不同配色与结构不能充数。平台入口不等于全平台内容抓取；可能受地区或登录限制。本站仅保留来源链接，不复制博主媒体，检索不发送照片。规则不是科学适配率。</p></details>
          </section>

        </section>
      )}

      <section className="principle-section" aria-labelledby="principle-title" hidden={guided || status === 'result'}>
        <p className="eyebrow">HOW IT WORKS / 三个步骤</p>
        <div className="principle-grid">
          <h2 id="principle-title">结构给出方向，<br />喜好由你决定。</h2>
          <ol>
            <li><span>01</span><div><strong>识别关键点</strong><p>在当前设备定位脸部轮廓、眉眼、鼻部与唇部关键点。</p></div></li>
            <li><span>02</span><div><strong>计算相对比例</strong><p>使用归一化比例，减少照片尺寸和拍摄远近带来的影响。</p></div></li>
            <li><span>03</span><div><strong>探索妆容方向</strong><p>结合你的场合、浓淡、色调选择与面部比例规则，排列可尝试的原创妆容。</p></div></li>
          </ol>
        </div>
      </section>

      {!guided && <footer id="privacy">
        <span>MUSE LAB / 2026</span>
        <span>本地工作台 · AI 技法示意与博主原帖分开 · 照片本地分析</span>
      </footer>}
    </div>
  );
}
