"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Copy, Download, ExternalLink, ImagePlus, LoaderCircle, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { FaceMetrics } from "@/lib/beauty-advice";
import { createChatGPTMakeupPlan, createFacePlacementNotes, HAIR_DIRECTIONS, MAKEUP_CORRECTION_ISSUES, type MakeupResultFeedback, type MakeupImagePlan, type MakeupTransferMode, type PhotoMakeupState } from "@/lib/chatgpt-makeup-plan";
import { makeupReturnRules, makeupReturnChecksPassed, returnCorrectionPrompt, type MakeupReturnStage } from "@/lib/makeup-return";
import { recommendedHairStyle } from "@/lib/local-ai-preview";
import { CONTOUR_PRESETS, HAIR_PRESETS, recommendedContour, STYLE_HAIR_PRESETS, type ContourPresetId, type HairPresetId } from "@/lib/look-details";
import type { RankedMakeupStyle, StylePreferences } from "@/lib/makeup-catalog";
import { trendSourcesFor } from "@/lib/makeup-trends";
import { faceShapeProfile, type FaceShapeId } from "@/lib/face-shape-fit";
import { combineFaceFit, type FaceFullnessChoice } from "@/lib/face-fullness-fit";

type ApprovedPlan = MakeupImagePlan & { id: string; photoUrl: string; styleId: string; referenceUrl: string | null };
type ImportCandidate = { file: File; url: string; planId: string; stage: MakeupReturnStage };
type ReferenceImage = { url: string; fileName: string };
type ResultFeedback = { choice: MakeupResultFeedback | null; description: string };
const EMPTY_CHECKS = { identity: false, makeup: false, scene: false, hair: false };
const EMPTY_FEEDBACK: ResultFeedback = { choice: null, description: "" };

async function validateImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("请使用 JPG、PNG 或 WEBP 图片，不支持截图文档或其他文件格式。");
  if (file.size > 18 * 1024 * 1024) throw new Error("图片超过 18 MB，请使用较小的完整 JPG 或 PNG 图片。");
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error("图片无法解码或文件已损坏，请重新下载完整 JPG、PNG 或 WEBP 图片后再试。"); }
  const width = bitmap.width, height = bitmap.height;
  bitmap.close();
  if (width < 256 || height < 256) throw new Error("图片太小，难以核对妆容和五官，请使用完整图片，不要使用小缩略图。");
}

function CorrectionPanel({ plan, feedback, onFeedbackChange, compact = false, stage = "makeup" }: {
  plan: MakeupImagePlan;
  feedback: ResultFeedback;
  onFeedbackChange: (feedback: ResultFeedback) => void;
  compact?: boolean;
  stage?: MakeupReturnStage;
}) {
  const [copyState, setCopyState] = useState("");
  const prompt = returnCorrectionPrompt(plan, stage, feedback.choice, feedback.description);
  const needsCorrection = feedback.choice !== null && feedback.choice !== "expected";
  function updateFeedback(value: ResultFeedback) {
    setCopyState("");
    onFeedbackChange(value);
  }
  return <div className={`makeup-correction-panel${compact ? " is-compact" : ""}`}>
    <strong>这张结果符合预期吗？</strong>
    <div className="makeup-correction-options" role="group" aria-label={compact ? "导回图片结果评价" : "出图结果评价"}>
      <button type="button" className="feedback-expected" aria-pressed={feedback.choice === "expected"} onClick={() => updateFeedback({ ...feedback, choice: "expected" })}><Check aria-hidden="true" /> 符合预期</button>
      {MAKEUP_CORRECTION_ISSUES.filter(({ id }) => stage === "hair" ? !["too-subtle", "wrong-colors"].includes(id) : id !== "hair-unchanged" || plan.editsHair).map(({ id, label }) => <button key={id} type="button" aria-pressed={feedback.choice === id} onClick={() => updateFeedback({ ...feedback, choice: id })}>{label}</button>)}
    </div>
    <p className={feedback.choice === "expected" ? "feedback-success" : undefined} role="status">{feedback.choice === null ? "尚未选择评价。网页不会默认判断妆感太弱，请按实际结果选择。" : feedback.choice === "expected" ? compact ? "你已选择符合预期，不需要纠偏。完成上方逐项核对后，即可确认导回网页。" : "你已选择符合预期，不需要继续修改。这是你的评价，不是系统自动鉴定。" : "结果不满意时，每次只修正一个问题，保留已经满意的部分。"}</p>
    {feedback.choice === "other" && <label className="makeup-other-feedback">描述其他问题（必填才能复制纠偏指令）
      <textarea aria-label={compact ? "导回图片其他问题" : "出图其他问题"} value={feedback.description} maxLength={500} rows={3} placeholder="例如：眼线太粗，希望细一点；唇妆保持不变。请描述一个具体问题和想要的变化。" onChange={(event) => updateFeedback({ ...feedback, description: event.currentTarget.value })} />
      <small>{feedback.description.length}/500 · 只修你描述的问题，不默认加浓妆容。</small>
    </label>}
    {needsCorrection && <>
      <p>{stage === "hair" ? `按顺序重新附上：图1 本人原图、图2 已确认妆后图、${plan.reference ? "图3 妆发参考、图4" : "图3"} 不满意的发型结果。` : plan.reference ? "按顺序重新附上：图1 本人原图、图2 妆容参考、图3 不满意的结果。" : "按顺序重新附上：图1 本人原图、图2 不满意的结果。"}人物已经变了时，请从原图恢复身份。</p>
      {prompt ? <details className="generation-prompt"><summary>查看这次纠偏指令</summary><textarea aria-label={compact ? "导回核对纠偏指令" : "纠偏指令"} readOnly value={prompt} rows={7} /></details> : <p>请先填写具体问题，再生成对应的纠偏指令。</p>}
      <Button variant="outline" className="pill-button outline-button" disabled={!prompt} onClick={async () => {
      if (!prompt) return;
      try { await navigator.clipboard.writeText(prompt); setCopyState("纠偏指令已复制"); }
      catch { setCopyState("请展开指令手动复制"); }
      }}><Copy />{copyState || "复制纠偏指令"}</Button>
    </>}
  </div>;
}

export function ChatGPTMakeupStudio({ photoUrl, photoName, style, preferences, metrics, faceShape, fullness = "unspecified", referenceLabel, personalPlacementNotes = [], geometryReliable = true, contourReliable = true, configurationKey, isActive = true, onImport, onInvalidate }: {
  photoUrl: string;
  photoName: string;
  style: RankedMakeupStyle;
  preferences: StylePreferences;
  metrics: FaceMetrics;
  faceShape?: FaceShapeId | null;
  fullness?: FaceFullnessChoice;
  referenceLabel?: string;
  personalPlacementNotes?: string[];
  geometryReliable?: boolean;
  contourReliable?: boolean;
  configurationKey?: string;
  isActive?: boolean;
  onImport: (result: { blob: Blob; title: string; fileName: string; planId: string }) => void;
  onInvalidate: () => void;
}) {
  const [transferMode, setTransferMode] = useState<MakeupTransferMode>("reference");
  const [photoMakeupState, setPhotoMakeupState] = useState<PhotoMakeupState>("unknown");
  const [useReference, setUseReference] = useState(true);
  const [ownReference, setOwnReference] = useState<ReferenceImage | null>(null);
  const [readingReference, setReadingReference] = useState(false);
  const [editScope, setEditScope] = useState<"combined" | "makeup-only" | "staged">("combined");
  const [hairChoice, setHairChoice] = useState("reference");
  const [hairColor, setHairColor] = useState<"keep" | "reference">("keep");
  const [hairExtra, setHairExtra] = useState("");
  const [contourChoice, setContourChoice] = useState("auto");
  const [customName, setCustomName] = useState("");
  const [extraInstructions, setExtraInstructions] = useState("");
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [approvedPlan, setApprovedPlan] = useState<ApprovedPlan | null>(null);
  const [copied, setCopied] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [candidate, setCandidate] = useState<ImportCandidate | null>(null);
  const [candidateChecks, setCandidateChecks] = useState(EMPTY_CHECKS);
  const [candidateFeedback, setCandidateFeedback] = useState<ResultFeedback>(EMPTY_FEEDBACK);
  const [resultFeedback, setResultFeedback] = useState<ResultFeedback>(EMPTY_FEEDBACK);
  const [readingImage, setReadingImage] = useState(false);
  const [imported, setImported] = useState(false);
  const [importedStage, setImportedStage] = useState<MakeupReturnStage>("makeup");
  const [stagedMakeup, setStagedMakeup] = useState<ReferenceImage | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef(true);
  const candidateUrlRef = useRef<string | null>(null);
  const ownReferenceUrlRef = useRef<string | null>(null);
  const stagedMakeupUrlRef = useRef<string | null>(null);
  const requestedStageRef = useRef<MakeupReturnStage>("makeup");
  const readVersionRef = useRef(0);
  const configurationRef = useRef(configurationKey);
  const referenceReadVersionRef = useRef(0);
  const [lastActive, setLastActive] = useState(isActive);
  const includeHair = editScope !== "makeup-only";
  const styleHair = style.hairPreset && style.hairPreset in HAIR_PRESETS ? style.hairPreset as HairPresetId : STYLE_HAIR_PRESETS[style.id] || "natural-layers";
  const fit = combineFaceFit(faceShape, fullness);
  const faceHair = fit?.hairPreset || (faceShape ? faceShapeProfile(faceShape).hairPreset : geometryReliable && contourReliable ? recommendedHairStyle(metrics) : "natural-layers");
  const resolvedHair = hairChoice === "face-auto" ? faceHair : ["reference", "style-auto"].includes(hairChoice) ? styleHair : hairChoice as HairPresetId;
  const referenceUrl = useReference ? ownReference?.url || style.image || null : null;
  const autoContour = fit?.contourPreset || (geometryReliable && contourReliable ? recommendedContour(metrics) : "none");
  const resolvedContour = contourChoice === "auto" ? autoContour : contourChoice as ContourPresetId;
  const draft = useMemo(() => createChatGPTMakeupPlan({
    style, preferences, includeHair, transferMode, photoMakeupState,
    hairDirection: HAIR_DIRECTIONS[resolvedHair as keyof typeof HAIR_DIRECTIONS],
    hairPresetId: resolvedHair, hairWorkflow: editScope === "staged" ? "staged" : "combined",
    hairReference: hairChoice === "reference", hairColor, hairExtra, contourPresetId: resolvedContour, contourIsManual: contourChoice !== "auto",
    customName: customName || (useReference && ownReference ? "自选参考妆容" : ""), extraInstructions,
    faceShape, fullness, hairIsFaceFit: hairChoice === "face-auto", placementSteps: [...personalPlacementNotes, ...(geometryReliable ? createFacePlacementNotes(metrics, contourChoice === "auto" && fullness === "unspecified" ? faceShape : null, style.id) : ["照片比例证据受限，不据此重塑五官；只使用本人确认的轮廓与偏好。"])],
    reference: !useReference ? null : ownReference ? { fileName: ownReference.fileName, label: "我上传的妆容参考", isCustom: true } : referenceLabel && style.image ? { fileName: style.image.split("/").pop()!, label: referenceLabel } : undefined,
  }), [contourChoice, customName, editScope, extraInstructions, faceShape, fullness, hairChoice, hairColor, hairExtra, includeHair, metrics, ownReference, photoMakeupState, preferences, referenceLabel, resolvedContour, resolvedHair, style, transferMode, useReference, personalPlacementNotes, geometryReliable]);

  useEffect(() => {
    activeRef.current = true;
    const readVersion = readVersionRef;
    const referenceReadVersion = referenceReadVersionRef;
    return () => {
      activeRef.current = false;
      readVersion.current++;
      referenceReadVersion.current++;
      if (candidateUrlRef.current) URL.revokeObjectURL(candidateUrlRef.current);
      if (ownReferenceUrlRef.current) URL.revokeObjectURL(ownReferenceUrlRef.current);
      if (stagedMakeupUrlRef.current) URL.revokeObjectURL(stagedMakeupUrlRef.current);
    };
  }, []);

  const closeCandidate = useCallback(() => {
    readVersionRef.current++;
    if (candidateUrlRef.current) URL.revokeObjectURL(candidateUrlRef.current);
    candidateUrlRef.current = null;
    setCandidate(null);
    setCandidateChecks(EMPTY_CHECKS);
    setCandidateFeedback(EMPTY_FEEDBACK);
    setReadingImage(false);
  }, []);

  // Navigation keeps the draft and approval, but closes temporary dialogs.
  // A pending result read may not reopen its portal over another page.
  useLayoutEffect(() => {
    if (!isActive) {
      readVersionRef.current++;
      if (candidateUrlRef.current) URL.revokeObjectURL(candidateUrlRef.current);
      candidateUrlRef.current = null;
    }
  }, [isActive]);

  const invalidate = useCallback(() => {
    closeCandidate();
    setApprovedPlan(null);
    setImported(false);
    setImportedStage("makeup");
    if (stagedMakeupUrlRef.current) URL.revokeObjectURL(stagedMakeupUrlRef.current);
    stagedMakeupUrlRef.current = null;
    setStagedMakeup(null);
    setResultFeedback(EMPTY_FEEDBACK);
    setCopied("");
    setConsent(false);
    setError(null);
    onInvalidate();
  }, [closeCandidate, onInvalidate]);

  // Layout/preferences update the draft and revoke consent, but must not
  // remount the studio and silently discard a user's chosen hair/reference.
  useEffect(() => {
    if (configurationRef.current === configurationKey) return;
    configurationRef.current = configurationKey;
    invalidate();
    setConfirmationOpen(false);
  }, [configurationKey, invalidate]);

  function approvePlan() {
    if (!consent || readingReference) return;
    invalidate();
    setApprovedPlan({ ...draft, id: crypto.randomUUID(), photoUrl, styleId: style.id, referenceUrl });
    setConfirmationOpen(false);
  }

  async function copyPrompt(kind: "makeup" | "hair") {
    if (!approvedPlan) return;
    const text = kind === "hair" ? approvedPlan.hairPrompt : approvedPlan.prompt;
    if (!text || (kind === "hair" && !stagedMakeup)) return;
    try { await navigator.clipboard.writeText(text); setCopied(kind); setError(null); }
    catch { setError("复制未完成。可以展开下方完整指令，手动选中复制。"); }
  }

  async function readReference(file?: File) {
    if (!file) return;
    const version = ++referenceReadVersionRef.current;
    setReadingReference(true);
    setError(null);
    try {
      await validateImage(file);
      if (!activeRef.current || version !== referenceReadVersionRef.current) return;
      invalidate();
      if (ownReferenceUrlRef.current) URL.revokeObjectURL(ownReferenceUrlRef.current);
      const url = URL.createObjectURL(file);
      ownReferenceUrlRef.current = url;
      setOwnReference({ url, fileName: file.name });
      setUseReference(true);
    } catch (caughtError) {
      if (activeRef.current && version === referenceReadVersionRef.current) setError(caughtError instanceof Error ? caughtError.message : "无法读取参考图，请使用完整图片重新上传。");
    } finally {
      if (activeRef.current && version === referenceReadVersionRef.current) setReadingReference(false);
    }
  }

  function resetReference() {
    referenceReadVersionRef.current++;
    setReadingReference(false);
    invalidate();
    if (ownReferenceUrlRef.current) URL.revokeObjectURL(ownReferenceUrlRef.current);
    ownReferenceUrlRef.current = null;
    setOwnReference(null);
  }

  async function readReturnedImage(file?: File, stage: MakeupReturnStage = "makeup") {
    if (!file || !approvedPlan) return;
    if (!makeupReturnRules(approvedPlan, stage, Boolean(stagedMakeup)).allowed) return;
    closeCandidate();
    const readVersion = ++readVersionRef.current;
    const planId = approvedPlan.id;
    setError(null);
    setReadingImage(true);
    try {
      await validateImage(file);
      if (!activeRef.current || readVersionRef.current !== readVersion) return;
      const url = URL.createObjectURL(file);
      candidateUrlRef.current = url;
      setCandidate({ file, url, planId, stage });
    } catch (caughtError) {
      if (activeRef.current && readVersionRef.current === readVersion) setError(caughtError instanceof Error ? caughtError.message : "无法读取这张返回图片，请重新下载后导入。");
    } finally {
      if (activeRef.current && readVersionRef.current === readVersion) setReadingImage(false);
    }
  }

  const candidateRules = approvedPlan && candidate ? makeupReturnRules(approvedPlan, candidate.stage, Boolean(stagedMakeup)) : null;
  const allChecksPassed = Boolean(candidateRules && makeupReturnChecksPassed(candidateRules, candidateChecks));
  function chooseReturnedImage(stage: MakeupReturnStage) {
    requestedStageRef.current = stage;
    importInputRef.current?.click();
  }
  function confirmImport() {
    if (!candidate || !approvedPlan || !allChecksPassed || candidate.planId !== approvedPlan.id || approvedPlan.photoUrl !== photoUrl || approvedPlan.styleId !== style.id) return;
    onImport({ blob: candidate.file, title: approvedPlan.title, fileName: candidate.file.name, planId: approvedPlan.id });
    if (approvedPlan.hairWorkflow === "staged" && candidate.stage === "makeup") {
      if (stagedMakeupUrlRef.current) URL.revokeObjectURL(stagedMakeupUrlRef.current);
      const url = URL.createObjectURL(candidate.file);
      stagedMakeupUrlRef.current = url;
      setStagedMakeup({ url, fileName: candidate.file.name });
    }
    setImported(true);
    setImportedStage(candidate.stage);
    setResultFeedback(candidateFeedback);
    closeCandidate();
  }

  if (lastActive !== isActive) {
    setLastActive(isActive);
    if (!isActive) {
      setConfirmationOpen(false);
      setConsent(false);
      setCandidate(null);
      setCandidateChecks(EMPTY_CHECKS);
      setCandidateFeedback(EMPTY_FEEDBACK);
      setReadingImage(false);
    }
  }

  return <section className="chatgpt-image-studio" aria-label="ChatGPT 会员妆后图工作台">
    <div className="image-studio-heading">
      <div><span className="advice-kicker">CHATGPT / 双图编辑 · 手动导回</span><h3>保留你的脸，明确换一套妆。</h3></div>
      <span className="image-local-badge"><ShieldCheck /> 不自动发送照片</span>
    </div>
    <p className="image-studio-intro">当前方向：<strong>{style.name}</strong>。本人照片负责身份与构图，参考图片提供已选妆色与发型结构。默认一次完成妆容和发型，也可只试妆或分步编辑；不用模特的脸、肤色或摄影光替代你。</p>
    <ol className="image-workflow" aria-label="妆后图流程">
      <li className={approvedPlan ? "is-done" : "is-current"}><span>01</span><b>明确区域变化</b></li>
      <li className={approvedPlan && !imported ? "is-current" : ""}><span>02</span><b>双图交给 ChatGPT</b></li>
      <li className={imported ? "is-done" : ""}><span>03</span><b>核对妆效后导回</b></li>
    </ol>

    <div className="makeup-reference-brief">
      {referenceUrl && <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={referenceUrl} alt={ownReference ? "你选择的妆容参考图" : `${style.name}妆容参考图`} />
        <figcaption>图2 · 不复制人物身份</figcaption>
        <a className="reference-zoom-link" href={referenceUrl} target="_blank" rel="noopener noreferrer">查看妆发参考大图</a>
      </figure>}
      <div className="makeup-reference-controls">
        <label className="hair-option"><input type="checkbox" checked={useReference} onChange={(event) => {
          referenceReadVersionRef.current++; setReadingReference(false); invalidate(); setUseReference(event.currentTarget.checked);
        }} /> 附带妆容参考图（推荐）</label>
        <p>{referenceUrl ? "本款参考图与下方区域目标一一对应。把图2一起上传，完成眼妆、腮红、唇部质地与已选发型；不把参考模特的长相或肤色迁移到本人。参考不代表已验证的‘最适合’。" : "已关闭参考图，指令只按下方区域与发型目标生成。启用项目参考图或添加自己的授权参考，能更清楚地传达妆感。"}</p>
        <input ref={referenceInputRef} type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" aria-label="上传自己的妆容参考图" onChange={(event) => {
          const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void readReference(file);
        }} />
        <div className="reference-action-row"><Button variant="outline" className="pill-button outline-button" disabled={readingReference} onClick={() => referenceInputRef.current?.click()}>{readingReference ? <LoaderCircle className="spin" /> : <ImagePlus />} 用自己的参考图</Button>
          {ownReference && <button type="button" className="text-action" onClick={resetReference}>恢复项目参考图</button>}</div>
        <small>{ownReference ? `自选文件：${ownReference.fileName}。只在浏览器读取，请使用有权使用的图片。` : style.image ? "使用项目已有的原创风格参考，不下载或搬运博主素材。" : "无项目图片：下载按钮只提供实际存在的图片，不生成虚假参考链接。"}</small>
        {!ownReference && style.collection && <div className="style-source-links"><small>{style.sources?.length ? "趋势灵感 · 配方与照片为原创延展" : "原创场景配方 · 不标称全网热度"}</small>{trendSourcesFor(style.sources).map((source) => <a key={source.id} href={source.url} target="_blank" rel="noopener noreferrer">{source.title} · {source.published} <ExternalLink size={12} /></a>)}</div>}
      </div>
    </div>

    <details className="makeup-execution-details"><summary>查看本款详细妆面施工要求 · 底妆 / 根线睫毛 / 光泽 / 避免项</summary><ul>{draft.executionDetails.map((detail) => <li key={detail}>{detail}</li>)}</ul><p>此清单会进入确认后的出图指令。脸型和面颊状态调整布局，手动修饰、发型及自选参考仍优先；不会改动本人骨相。</p></details>

    <fieldset className="look-edit-scope"><legend>本次要改变什么？</legend><div role="group" aria-label="妆发编辑范围">
      {([{ id: "combined", label: "妆容＋发型一起编辑（推荐）", note: "直接生成完整造型，不再遗漏头发" }, { id: "makeup-only", label: "只换妆容", note: "明确保留原发型" }, { id: "staged", label: "分两步编辑", note: "先试妆，再单独处理头发" }] as const).map((option) => <button type="button" key={option.id} aria-pressed={editScope === option.id} onClick={() => { invalidate(); setEditScope(option.id); }}>{option.label}<small>{option.note}</small></button>)}
    </div></fieldset>

    <div className="studio-current-look"><strong>本次发型：{includeHair ? draft.hair : "保留原发型"}</strong><span>{editScope === "combined" ? "一次完成妆容与发型" : editScope === "staged" ? "先妆容，再发型" : "仅更换妆容"} · {transferMode === "reference" ? "参考妆感优先" : "应用我的浓淡偏好"} · 保留本人身份和自然肤色</span></div>
    <details className="studio-options"><summary>调整妆感、发型与其他细节（选填）</summary>
    <div className="makeup-transfer-controls">
      <fieldset><legend>想要多接近参考妆感？</legend><div className="makeup-transfer-options">
        <button type="button" aria-pressed={transferMode === "reference"} onClick={() => { invalidate(); setTransferMode("reference"); }}>参考图妆感（推荐）<small>保留可辨认的配色与层次</small></button>
        <button type="button" aria-pressed={transferMode === "adapted"} onClick={() => { invalidate(); setTransferMode("adapted"); }}>按我的浓淡偏好<small>应用上方的场合、浓淡与色调</small></button>
      </div><p>{transferMode === "reference" ? "不会因为选了‘日常 / 轻透’就自动削弱参考妆容；仍然保留本人的自然肤色。" : "这一路径允许比参考图更淡，因此视觉差异可能较小。"}</p></fieldset>
      <label>原照片状态（由你选择）<select aria-label="原照片状态" value={photoMakeupState} onChange={(event) => { invalidate(); setPhotoMakeupState(event.currentTarget.value as PhotoMakeupState); }}>
        <option value="unknown">不确定</option><option value="made-up">已经化妆 · 替换原妆配色</option><option value="bare">素颜或淡妆 · 添加目标妆面</option>
      </select><small>不会自动判断素颜，也不先生成“去妆后的你”。</small></label>
    </div>

    <div className="image-plan-controls">
      <label>自选妆容名称（选填）<input aria-label="自选妆容名称（选填）" value={customName} maxLength={60} placeholder="例如：低饱和韩系妆、猫系眼妆"
        onChange={(event) => { invalidate(); setCustomName(event.currentTarget.value); }} /></label>
      <label>你希望怎样调整？（选填）<textarea aria-label="你希望怎样调整？（选填）" value={extraInstructions} maxLength={1000} rows={3}
        placeholder="例如：保留参考的铜金眼影和陶土腮红，唇色更偏肉桂棕；不改变原肤色。"
        onChange={(event) => { invalidate(); setExtraInstructions(event.currentTarget.value); }} /></label>
      {includeHair && <div className="look-hair-controls">
        <label>发型方向<select aria-label="发型方向" value={hairChoice} onChange={(event) => { invalidate(); setHairChoice(event.currentTarget.value); }}>
          <option value="reference">{referenceUrl ? "跟随参考图的发型结构" : `按本款造型 · ${HAIR_DIRECTIONS[styleHair]}`}</option>
          <option value="style-auto">本款搭配 · {HAIR_DIRECTIONS[styleHair]}</option>
          <option value="face-auto">{!contourReliable && !faceShape && fullness === "unspecified" ? "轮廓待确认，先比较自然结构" : "按本次轮廓、面颊状态与比例建议"} · {HAIR_DIRECTIONS[faceHair]}</option>
          {Object.entries(HAIR_DIRECTIONS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        <label>发色范围<select aria-label="发色范围" value={hairColor} onChange={(event) => { invalidate(); setHairColor(event.currentTarget.value as "keep" | "reference"); }}><option value="keep">保留原发色 · 只改造型</option><option value="reference" disabled={!referenceUrl}>采用参考发色 · 明确允许染色</option></select></label>
        <label className="hair-extra">发型补充（选填）<textarea aria-label="发型补充（选填）" rows={2} maxLength={500} value={hairExtra} placeholder="例如：偏侧分、高颅顶松散盘发，两侧 S 卷碎发；不要保留整片中分直发。" onChange={(event) => { invalidate(); setHairExtra(event.currentTarget.value); }} /></label>
      </div>}
      <label>脸周修饰<select aria-label="脸周修饰" value={contourChoice} onChange={(event) => { invalidate(); setContourChoice(event.currentTarget.value); }}><option value="auto">{!contourReliable && !faceShape && fullness === "unspecified" ? "轮廓待确认，不自动套模板" : "按本次轮廓与面颊状态"} · {CONTOUR_PRESETS[autoContour].label}</option>{Object.entries(CONTOUR_PRESETS).map(([id, preset]) => <option value={id} key={id}>{preset.label}</option>)}</select></label>
    </div>
    </details>
    <details className="studio-region-details"><summary>查看眼、眉、颊、唇与发型的完整目标</summary>
    <div className="makeup-visual-targets" aria-label="本次妆容区域目标">{draft.visualTargets.map(({ region, target }, index) => <article key={region}><span>0{index + 1} / {region}</span><p>{target}</p></article>)}</div>
    <div className="look-detail-briefs">
      <article><strong>{includeHair ? `发型目标 · ${draft.hair}` : "发型目标 · 保留原发型"}</strong>{includeHair ? <ol>{draft.hairDetails.map((detail) => <li key={detail}>{detail}</li>)}</ol> : <p>指令会明确保留头发，不会擅自修改。</p>}<small>{editScope === "combined" ? "这些变化直接写入第一轮指令，不必再追问‘头发没变’。" : editScope === "staged" ? "这些目标进入独立的第二轮指令；第一轮仍只换妆。" : "只换妆模式不会要求头发改变。"}</small></article>
      <article><strong>脸周目标 · {CONTOUR_PRESETS[resolvedContour].label}</strong><ol>{draft.contourDetails.map((detail) => <li key={detail}>{detail}</li>)}</ol><small>修饰指高光、妆影和发束的位置，不是瘦脸、改骨相或改变五官。</small></article>
    </div>
    </details>
    <div className="image-plan-start"><Button className="pill-button" disabled={readingReference} onClick={() => { setConsent(false); setConfirmationOpen(true); }}><Sparkles /> {approvedPlan ? "重新确认出图方案" : "准备 ChatGPT 出图方案"}</Button>
      <span>只整理方案；换妆、换参考或改设置都需重新确认。</span></div>

    {approvedPlan && <div className="approved-image-plan">
      <div className="approved-plan-title"><Check /><div><strong>已确认 · {approvedPlan.title}</strong><small>{approvedPlan.reference ? "双图编辑" : "单图文字目标编辑"} · {approvedPlan.editsHair ? `同时换妆与发型：${approvedPlan.hair}` : approvedPlan.hairPrompt ? "分步编辑：先妆容，后发型" : "只换妆，保留原发型"}</small></div></div>
      <div className="chatgpt-handoff-actions">
        <Button className="pill-button" onClick={() => void copyPrompt("makeup")}>{copied === "makeup" ? <Check /> : <Copy />}{copied === "makeup" ? "出图指令已复制" : "1 · 复制出图指令"}</Button>
        <a className="pill-link" href={approvedPlan.photoUrl} download={photoName}><Download /> 2 · 下载本人原图</a>
        {approvedPlan.referenceUrl && <a className="pill-link" href={approvedPlan.referenceUrl} download={approvedPlan.reference?.fileName}><Download /> 下载图2 · 妆容参考图</a>}
        <a className="pill-link" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer"><ExternalLink /> 3 · 打开 ChatGPT</a>
      </div>
      <p>{approvedPlan.reference ? <>在 ChatGPT 新聊天的<strong>同一条消息</strong>中按顺序附上<strong>图1 本人原图、图2 妆发参考图</strong>，再粘贴指令发送。两张都要上传，不能只上传本人照片。</> : <>在 ChatGPT 新聊天中上传<strong>图1 本人原图</strong>，粘贴指令发送；这次未使用参考图。</>}生成后检查眼、颊、唇{approvedPlan.editsHair ? "和发型结构" : ""}是否完成目标；漏改头发或只加滤镜时请先纠偏。</p>
      <p className="handoff-privacy-note">“打开 ChatGPT”不会自动带上照片或开始生成。照片只有在你手动上传并发送后才交给 ChatGPT。</p>
      <details className="generation-prompt"><summary>查看完整出图指令 / 手动复制</summary><textarea aria-label="完整出图指令" readOnly value={approvedPlan.prompt} rows={12} /></details>
      <CorrectionPanel key={`${approvedPlan.id}-${candidate?.url || "result"}`} plan={approvedPlan} feedback={resultFeedback} onFeedbackChange={setResultFeedback} stage={importedStage} />
      <div className="returned-image-import"><input ref={importInputRef} type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" aria-label="导回妆后图文件" onChange={(event) => {
        const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void readReturnedImage(file, requestedStageRef.current);
      }} /><Button className="pill-button" disabled={readingImage} onClick={() => chooseReturnedImage("makeup")}>{readingImage ? <LoaderCircle className="spin" /> : <ImagePlus />}{approvedPlan.hairWorkflow === "staged" ? stagedMakeup ? "重新导回第一轮妆后图" : "4 · 导回第一轮妆后图" : imported ? "导回另一张妆后图" : "4 · 导回 ChatGPT 妆后图"}</Button>
        <span>{imported ? approvedPlan.hairWorkflow === "staged" ? `当前显示${importedStage === "hair" ? "第二轮妆发图" : "第一轮妆后图"}。重新导回第一轮会替换妆面基准，需要重新执行第二轮。` : "图片已放入上方对照区，原图保持不变。" : `人物一致、妆容变化、场景保留${approvedPlan.editsHair ? "、发型已执行：四项" : "：三项"}由你核对后才导入。`}</span></div>
      {approvedPlan.hairPrompt && <div className="makeup-hair-stage"><strong>第二轮 · 满意后再尝试发型</strong><p>图1 使用本人原图，图2 使用你已确认的妆后图。{approvedPlan.reference ? "图3 使用原先的参考图，供已选发型或发色参考。" : "按已确认的文字发型目标编辑。"}</p>
        <div className="chatgpt-handoff-actions"><Button variant="outline" className="pill-button outline-button" disabled={!stagedMakeup} onClick={() => void copyPrompt("hair")}><Copy />{copied === "hair" ? "发型指令已复制" : "复制第二步发型指令"}</Button>
          {stagedMakeup && <a className="pill-link" href={stagedMakeup.url} download={stagedMakeup.fileName}><Download /> 下载图2 · 已确认妆后图</a>}
          <Button className="pill-button" disabled={!stagedMakeup || readingImage} onClick={() => chooseReturnedImage("hair")}><ImagePlus /> 导回第二轮发型图</Button></div>
        {!stagedMakeup && <small>先导回并确认第一轮妆后图，再解锁发型指令和第二轮导回。</small>}
        {stagedMakeup && <><small>第二轮核对原图身份、上一轮妆色、原场景和已改变的发型四项。第一轮妆后图在当前页面保留为基准，不会被第二轮覆盖；刷新前请下载保存。</small><details className="generation-prompt"><summary>查看第二步发型指令</summary><textarea aria-label="第二步发型指令" readOnly value={approvedPlan.hairPrompt} rows={6} /></details></>}
      </div>}
    </div>}
    {error && <p className="image-studio-error" role="alert">{error}</p>}
    <p className="image-studio-limit">使用你自己的 ChatGPT 会员；生图能力和额度以账号当前显示为准。双图和区域目标能减少歧义，但不保证身份完全一致或实际上妆效果。网页不自动验证“最适合”，也不能自动读取你的 ChatGPT 对话或取回图片。</p>

    <Dialog open={confirmationOpen && isActive} onOpenChange={setConfirmationOpen}>
      <DialogContent className="makeup-confirm-dialog"><DialogHeader><DialogTitle>确认这次妆发方案</DialogTitle><DialogDescription>这一步不发送照片。由你在 ChatGPT 手动上传对应图片并请求编辑。</DialogDescription></DialogHeader>
        <div className={`makeup-confirm-summary${referenceUrl ? " has-reference" : ""}`}>
          {/* Browser-memory photo must not go through an image optimization service. */}
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl} alt="本次方案使用的本人原图" /><figcaption>图1 · 本人身份</figcaption>
          </figure>
          {referenceUrl && <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={referenceUrl} alt="本次出图方案的妆发参考" /><figcaption>图2 · 已选妆发</figcaption>
          </figure>}
          <div><strong>{draft.title}</strong><p>{transferMode === "reference" ? "参考妆感优先，不因日常选项自动淡化" : "按上方浓淡与色调偏好适配"}</p><small>{draft.reference ? `图2：${draft.reference.label}` : "本次不使用图2"}</small><p>{draft.editsHair ? `本轮同时完成妆容与发型：${draft.hair}。` : includeHair ? `先试妆，确认后单独尝试：${draft.hair}。` : "只换妆，保持原发型。"}不迁移参考模特的脸型、肤色或光线。</p></div>
        </div>
        <details className="generation-prompt"><summary>查看将交给 ChatGPT 的完整指令</summary><textarea aria-label="待确认出图指令" readOnly value={draft.prompt} rows={8} /></details>
        <label className="generation-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.currentTarget.checked)} /> 我确认使用这张照片和这套方案，并自行交给 ChatGPT 生成图片。</label>
        <div className="generation-dialog-actions"><Button variant="outline" className="pill-button outline-button" onClick={() => setConfirmationOpen(false)}>返回修改</Button><Button className="pill-button" disabled={!consent || readingReference} onClick={approvePlan}>确认这套妆发方案 <ArrowRight /></Button></div>
      </DialogContent>
    </Dialog>
    <Dialog open={Boolean(candidate) && isActive} onOpenChange={(open) => { if (!open) closeCandidate(); }}>
      <DialogContent className="makeup-confirm-dialog makeup-return-dialog"><DialogHeader><DialogTitle>{candidate?.stage === "hair" ? "导回第二轮，核对妆容保留与发型" : "导回前，核对人物与妆效"}</DialogTitle><DialogDescription>网页只读取文件，不会自动判断结果是否满意。符合预期可完成核对后导回；如有问题，可选择具体原因或填写其他问题，再复制纠偏指令。</DialogDescription></DialogHeader>
        <div className={`return-image-check${approvedPlan?.referenceUrl ? " has-reference" : ""}${candidate?.stage === "hair" ? " has-makeup-base" : ""}`}>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl} alt="待核对的本人原图" /><figcaption>图1 · 本人原图</figcaption>
          </figure>
          {candidate?.stage === "hair" && stagedMakeup && <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stagedMakeup.url} alt="第一轮已确认的本人妆后图" /><figcaption>图2 · 保留这一轮满意妆面</figcaption>
          </figure>}
          {approvedPlan?.referenceUrl && <figure className="check-style-reference">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={approvedPlan.referenceUrl} alt="核对妆发用的参考图" /><figcaption>{candidate?.stage === "hair" ? "图3 · 只参考已确认发型结构" : "图2 · 核对已选妆发元素"}</figcaption>
          </figure>}
          <figure>
            {candidate && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={candidate.url} alt="准备导回的妆后图" />
            )}<figcaption>{candidate?.stage === "hair" ? "本次发型结果 · 妆面保留、头发改变？" : "生成结果 · 同一个人？妆色对吗？"}</figcaption>
          </figure>
        </div>
        <p>确认方案：<strong>{approvedPlan?.title}</strong> · {candidateRules?.label}。不要求你的脸和肤色变成参考模特；{candidateRules?.preservesMakeup ? "本轮只改变头发，妆面应保留为第一轮已满意的结果。" : `核对妆色、质地、修饰位置${approvedPlan?.editsHair ? "与发型结构" : ""}。`}</p>
        <div className="return-image-checklist">
          <label className="generation-consent"><input type="checkbox" checked={candidateChecks.identity} onChange={(event) => setCandidateChecks({ ...candidateChecks, identity: event.currentTarget.checked })} /> 我已核对人物，这是当前原图按已确认方案生成的图片。</label>
          <label className="generation-consent"><input type="checkbox" checked={candidateChecks.makeup} onChange={(event) => setCandidateChecks({ ...candidateChecks, makeup: event.currentTarget.checked })} /> {candidateRules?.preservesMakeup ? "第一轮已满意的眼、眉、颊、唇配色与质地保持不变。" : "眼妆、腮红和唇色已体现我选择的妆容。"}</label>
          <label className="generation-consent"><input type="checkbox" checked={candidateChecks.scene} onChange={(event) => setCandidateChecks({ ...candidateChecks, scene: event.currentTarget.checked })} /> 背景、光线和衣服没有被擅自改变。</label>
          {candidateRules?.requiresHair && <label className="generation-consent"><input type="checkbox" checked={candidateChecks.hair} onChange={(event) => setCandidateChecks({ ...candidateChecks, hair: event.currentTarget.checked })} /> 发型已按方案改变，分缝、蓬松、卷曲或收发方式已执行。</label>}
        </div>
        {approvedPlan && <CorrectionPanel key={candidate?.url} plan={approvedPlan} feedback={candidateFeedback} onFeedbackChange={setCandidateFeedback} stage={candidate?.stage} compact />}
        <div className="generation-dialog-actions"><Button variant="outline" className="pill-button outline-button" onClick={closeCandidate}>暂不导入</Button><Button className="pill-button" disabled={!allChecksPassed} onClick={confirmImport}>确认导回网页 <Check /></Button></div>
      </DialogContent>
    </Dialog>
  </section>;
}
