"use client";

import { ArrowUpRight, Check } from "lucide-react";
import { MAKEUP_STYLES, OCCASIONS, INTENSITIES, PALETTES, type RankedMakeupStyle, type StylePreferences } from "@/lib/makeup-catalog";
import type { FaceMetrics } from "@/lib/beauty-advice";
import { faceShapeProfile, type FaceShapeId } from "@/lib/face-shape-fit";
import { faceFullnessProfile, type FaceFullnessChoice } from "@/lib/face-fullness-fit";
import { MAKEUP_FOCUS_OPTIONS, type MatchContext } from "@/lib/makeup-match";
import { createPersonalizedMakeup } from "@/lib/personalized-makeup";
import { makeupTutorialTargets } from "@/lib/makeup-tutorial-targets";
import { referenceComplexionNote } from "@/lib/reference-complexion";

export function RecommendationCards({ styles, selectedId, onSelect, onShowMore, onBrowseAll, browseHref = '#style-library', preferences, context, metrics, faceShape, fullness, eligibleCount, photoUrl, compact = false }: {
  styles: RankedMakeupStyle[]; selectedId: string; onSelect: (id: string) => void;
  preferences: StylePreferences; context: MatchContext; metrics: FaceMetrics;
  faceShape: FaceShapeId | null; fullness: FaceFullnessChoice; eligibleCount: number; photoUrl: string | null;
  onShowMore: () => void;
  onBrowseAll?: () => void;
  browseHref?: string;
  compact?: boolean;
}) {
  const filters = [OCCASIONS.find(item => item.id === preferences.occasion)?.label, INTENSITIES.find(item => item.id === preferences.intensity)?.label, PALETTES.find(item => item.id === preferences.palette)?.label, MAKEUP_FOCUS_OPTIONS.find(item => item.id === (context.focus || "auto"))?.label];
  const layout = [faceShape ? `${faceShapeProfile(faceShape).label}初步布局` : "未采用单一轮廓 · 本人位置", faceFullnessProfile(fullness)?.label, context.eyelid === "limited" ? "眼皮空间较少" : context.eyelid === "open" ? "眼皮空间较多" : "眼皮空间未补充"].filter(Boolean).join(" · ");
  return <section className={`recommendation-studio${compact ? ' recommendation-compact' : ''}`} aria-label="系统建议的妆容方案">
    {compact ? <div className="recommendation-compact-heading"><h3>{styles.length ? '可以从这些妆发开始' : '还没有同时符合条件的款式'}</h3><p>{styles.length ? `${eligibleCount} 款符合当前条件 · 先看 ${styles.length} 款` : '展开上方条件调整，或浏览全部妆发。'}</p></div> : <div className="recommendation-heading"><div><span className="advice-kicker">PERSONAL PLAN / 按你的照片与选择筛选</span><h3>{styles.length ? "为你筛出的优先妆容方案。" : "暂时没有同时符合条件的方案。"}</h3></div><p>先满足场合、浓淡、色调与重点，再比较本人位置。{context.complexion ? "优先展示照片深浅较接近的参考，肤色不限制可选妆容。" : "未启用近肤色参考优先。"}不判断族裔或国籍，也不是科学适配率。</p></div>}
    {!compact && <div className="recommendation-context">
      {photoUrl && <div className="recommendation-person">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl} alt="推荐所依据的本人原照，尚未上妆编辑" /><span>你的原照<br /><small>本人位置依据 · 非生成效果</small></span></div>}
      <div><strong>{filters.join(" / ")}</strong><p>{layout}</p><small>全部{MAKEUP_STYLES.length}款中，{eligibleCount}款符合上述明确条件；{styles.length ? `展示${styles.length}款优先比较，不符合的款式不混入推荐。` : "不放宽条件凑出三款。可调整偏好，或在完整图库自由选择。"}</small></div>
    </div>}
    <div className="recommendation-grid">{styles.map((style, index) => {
      const personal = createPersonalizedMakeup(style, metrics, faceShape, fullness, context, preferences.level);
      const brief = makeupTutorialTargets(style.id);
      return <article key={style.id} data-style-id={style.id} className={`recommendation-card ${selectedId === style.id ? "is-selected" : ""}`}>
      <button type="button" aria-pressed={selectedId === style.id} aria-label={`选择建议方向${index + 1}：${style.name}`} onClick={() => onSelect(style.id)}>
        <span className="recommendation-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={style.image} alt={`${style.name}原创妆发风格参考，不是本人的生成效果`} loading="lazy" />
          <span className="recommendation-index">{String(index + 1).padStart(2, "0")} / {index === 0 ? "优先比较" : "备选妆效"}</span>
          <span className="recommendation-select">{selectedId === style.id ? <Check /> : <ArrowUpRight />}</span>
        </span>
        <span className="recommendation-copy">{!compact && <small>{style.english}</small>}<b>{style.name}</b><span className="recommendation-fit">{brief ? `${brief.eyeTechnique.query} · ${brief.lipFinish.query}唇` : style.tags.join(" · ")}</span><em>{style.description}</em>
          {!compact && <span className="recommendation-targets"><span><i style={{ background: style.primaryFocus === "cheeks" ? style.preview.blush : style.preview.eye }} /><strong>{style.primaryFocus === "cheeks" ? "腮红" : "眼妆"}</strong><span>{personal.regions[style.primaryFocus === "cheeks" ? 2 : 0].target}</span></span><span><i style={{ background: style.preview.lip }} /><strong>唇妆</strong><span>{personal.regions[3].target}</span></span></span>}
          <span className="recommendation-choice-status">{selectedId === style.id ? "✓ 当前选择 · 仍需确认才准备出图" : "选择这款 · 不会自动生成"}</span>
        </span>
      </button>
      <details className="recommendation-rule"><summary>怎样适配到我的脸？查看完整方案</summary>
        <p className="reference-complexion-note">{referenceComplexionNote(style.id, context.complexion)}</p>
        {personal.cheekFit.area !== "original" && <div className="recommendation-eye-fit"><strong>本款腮红的局部空间与边界</strong><ul>{personal.cheekFit.notes.map(note => <li key={note}>{note}</li>)}</ul><small>空间执行权重 {personal.cheekFit.ruleBonus} · 不是适配概率</small></div>}
        <div className="recommendation-eye-fit"><strong>本款眼妆怎样使用我的眼部空间？ · {personal.eyeFit.label}</strong><p>{personal.eyeFit.source}。只按本款实际技法核对，不自动判断眼皮类型。</p><ul>{personal.eyeFit.notes.map(note => <li key={note}>{note}</li>)}</ul><small>眼皮空间执行权重 {personal.eyeFit.ruleBonus > 0 ? "+" : ""}{personal.eyeFit.ruleBonus} · 已计入局部规则项，不是匹配百分比</small></div>
        {personal.lipFit.area !== "single-surface" && <div className="recommendation-eye-fit recommendation-lip-fit"><strong>{personal.lipFit.area === "local-finish" ? "局部唇光怎样放在我的唇面上？" : "双调唇怎样放在我的唇面上？"}</strong><ul>{personal.lipFit.notes.map(note => <li key={note}>{note}</li>)}</ul><small>唇部分区执行权重 {personal.lipFit.ruleBonus} · 仅摆放提醒，不是固定唇型、准确率或匹配百分比</small></div>}
        <div className="recommendation-personal-placement"><strong>本人眼部位置</strong><p>{personal.regions[0].placement}</p><strong>本人腮红位置</strong><p>{personal.regions[2].placement}</p><strong>本人唇部位置</strong><p>{personal.regions[3].placement}</p>{personal.regions.map(region => <div key={region.id}><strong>{region.region}完整配方</strong><p>{region.target}</p></div>)}<small>上述区域配方与本人位置使用出图指令的同一来源；保留本人骨相与原肤色，不复制参考人物。</small></div>
        <div className="recommendation-hair-fit"><strong>本款发型怎样配合我的轮廓？ · {personal.hairFit.label}</strong><p>{personal.hairFit.source}。{personal.hairFit.reason}</p><ul>{personal.hairFit.notes.map(note => <li key={note}>{note}</li>)}</ul></div>
        <p>{style.placementFit.reason}</p><ul>{style.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>{Boolean(style.cautions?.length) && <div><strong>需要核对</strong><ul>{style.cautions?.map(note => <li key={note}>{note}</li>)}</ul></div>}<dl>{style.contributions.map(part => <div key={part.label}><dt>{part.label}</dt><dd>{part.value > 0 ? "+" : ""}{Number(part.value.toFixed(2))}</dd></div>)}</dl><small>数值仅是可审计的规则权重，不是概率、准确率或颜值评分。偏好相同的照片可能推荐同款，但本人摆放仍须分别调整。</small>
      </details>
    </article>;
    })}</div>
    <div className="recommendation-more"><div><span role="status">已展示 {styles.length} / {eligibleCount} 款符合条件的妆发</span><p>展开更多不会改变你已选的妆容。</p></div>{styles.length < eligibleCount && <button type="button" onClick={onShowMore}>查看更多符合条件的妆发（再看{Math.min(3, eligibleCount - styles.length)}款） <ArrowUpRight /></button>}<a href={browseHref} onClick={event => { if (browseHref !== '#style-library') event.preventDefault(); onBrowseAll?.(); }}>浏览全部{MAKEUP_STYLES.length}款，自选妆容 <ArrowUpRight /></a></div>
  </section>;
}
