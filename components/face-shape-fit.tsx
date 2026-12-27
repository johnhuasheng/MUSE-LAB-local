"use client";

import { FACE_SHAPE_PROFILES, faceShapeProfile, suggestFaceShape, resolveFaceShape, automaticOutlineEvidence, type FaceShapeChoice, type FaceShapeId } from "@/lib/face-shape-fit";
import type { FaceMetrics } from "@/lib/beauty-advice";
import { MAKEUP_STYLES } from "@/lib/makeup-catalog";
import { FACE_FULLNESS_PROFILES, combineFaceFit, faceFullnessProfile, type FaceFullnessChoice, type FaceFullnessId } from "@/lib/face-fullness-fit";
import { eyeSpacingEvidence, featurePlacementNotes } from "@/lib/face-geometry";

export function FaceShapeFit({ metrics, choice, fullness, geometryReliable = true, onChoose, onUseReference, onFullnessChoose, onUseFullnessReference, onViewRecommendations }: {
  metrics: FaceMetrics;
  choice: FaceShapeChoice;
  fullness: FaceFullnessChoice;
  geometryReliable?: boolean;
  onChoose: (choice: FaceShapeChoice) => void;
  onUseReference: (id: FaceShapeId) => void;
  onFullnessChoose: (choice: FaceFullnessChoice) => void;
  onUseFullnessReference: (id: FaceFullnessId) => void;
  onViewRecommendations?: () => void;
}) {
  const suggestion = geometryReliable ? suggestFaceShape(metrics) : { primary: null, alternatives: [], nearby: [], boundary: false, note: "照片角度或细节受限，暂停自动轮廓候选；可以补拍正脸或自行确认轮廓。" };
  const current = choice === "auto" && !geometryReliable ? null : resolveFaceShape(metrics, choice);
  const profile = combineFaceFit(current, fullness);
  const volume = faceFullnessProfile(fullness);
  const automatic = automaticOutlineEvidence(metrics, geometryReliable);
  return <section className="face-shape-studio" aria-label="脸型与妆容布局适配">
    <div className="face-shape-heading"><div><span className="advice-kicker">FACE FIT / 系统先判断 · 不满意再校正</span><h3>先识别你的轮廓，再安排妆色。</h3></div><span className="face-fit-local">自动分析 · 可随时校正</span></div>
    <p>不按模特长相匹配，也不把所有人变成鹅蛋脸。骨相轮廓与面颊饱满度分开考虑；圆形不等于胖脸，长形也可能有饱满面颊。眼部比例、场合、浓淡与个人选择仍然参与推荐。</p>
    <div className="automatic-outline" aria-label="系统自动轮廓判断" data-outline-state={!automatic.candidates.length ? "blocked" : automatic.stable ? "stable" : "mixed"}>
      <div className="automatic-outline-title"><span>系统分析结果</span><h4>{automatic.title}</h4><p>{choice !== "auto" ? `你已将使用的布局校正为${faceShapeProfile(choice).label}；自动候选保留供比较，不覆盖你的选择。` : automatic.stable ? "已经自动采用该轮廓的妆色布局，不需要你先选脸型。判断不对时再用下面的校正入口。" : automatic.candidates.length ? "系统已区分出相邻候选，而不是完全没有识别。无需手动选择也能继续；暂不硬套某一种脸型的强修容模板。" : "不会从受限照片编造分类；可以继续挑选妆容，手动校正是可选的补充。"}</p></div>
      {automatic.candidates.length > 0 && <div className="outline-candidates">{automatic.candidates.map((id, index) => <div key={id}><small>{index === 0 ? "主要候选" : "相邻候选"}</small><b>{faceShapeProfile(id).label}</b><span>{faceShapeProfile(id).outline}</span><button type="button" onClick={() => onChoose(id)} aria-label={`将轮廓校正为${faceShapeProfile(id).label}`}>按此布局校正</button></div>)}</div>}
      <details className="outline-explanation"><summary>为什么这样判断？</summary>{automatic.basis.map(line => <p key={line}>{line}</p>)}<small>来自二维关键点与规则邻域检查，不是概率，也未用真实标注数据校准准确率。颞侧不是完整额头或发际线，微笑、角度和头发遮挡会影响轮廓。</small></details>
    </div>
    <div className="personal-feature-evidence" aria-label="本人的局部特征与摆放依据">
      <h4>不只看脸型：按你的眼部和唇部安排。</h4>
      <p>{geometryReliable && Number.isFinite(metrics.eyeGapToEyeWidth) ? "眼间距结合本人眼宽比较，而不是只用脸宽判断；以下位置说明同步用于推荐与出图。" : `${eyeSpacingEvidence(metrics, geometryReliable).basis}本次不提供新的眼宽归一化结论。`}</p>
      {featurePlacementNotes(metrics, geometryReliable).map(note => <p key={note}>{note}</p>)}
      <small>轮廓有相邻候选时，仍可用可靠的眼部位置和你确认的眼皮空间。不会从关键点猜双眼皮类型、体重或种族；这些位置建议不是“最适合”的准确率。</small>
    </div>
    <div className="face-shape-controls">
      <label>判断不对？手动校正（可选）<select aria-label="本次轮廓参考" value={choice} onChange={(event) => onChoose(event.currentTarget.value as FaceShapeChoice)}>
        <option value="auto">系统自动{suggestion.boundary ? ` · ${automatic.candidates.map(id => faceShapeProfile(id).label).join("／")}` : suggestion.primary ? ` · ${faceShapeProfile(suggestion.primary).label}` : " · 信息不足"}</option>
        {FACE_SHAPE_PROFILES.map((item) => <option key={item.id} value={item.id}>{item.label} · 手动选择</option>)}
      </select></label>
      <div aria-live="polite"><strong>{choice === "auto" ? !suggestion.primary ? "自动判断受限" : suggestion.boundary ? "接近规则分界，已显示系统候选" : "使用系统自动结果" : "已使用你的手动选择"}</strong><p>{choice !== "auto" ? `当前采用${faceShapeProfile(choice).label}布局，手动选择优先于自动候选；只调整妆色与头发的位置，不改变本人骨相。` : suggestion.boundary && suggestion.primary ? `可比较${automatic.candidates.map(id => faceShapeProfile(id).label).join("、")}；不自动套用其中一种轮廓模板。你可以不选，系统仍使用可测眼部比例、本人位置与个人偏好推荐。` : suggestion.primary ? `自动采用${faceShapeProfile(suggestion.primary).label}的初步布局；如与你观察不符，可更改或重新选择“系统自动”。` : "暂无自动候选：证据不足；不用选脸型也可以继续浏览和自选妆容。"}</p><small>{geometryReliable ? <>脸长/宽 {metrics.faceRatio.toFixed(2)} · 下颌/脸宽 {(metrics.jawRatio * 100).toFixed(1)}%{Number.isFinite(metrics.templeRatio) ? ` · 颞侧/脸宽 ${(metrics.templeRatio! * 100).toFixed(1)}%` : ""}</> : "照片比例证据受限，不用原始测量值支持自动脸型判断。手动选择只用于妆发布局，不改动本人骨相。"}</small></div>
    </div>
    <div className="face-fullness-controls">
      <label>面部饱满度 · 自己选择<select aria-label="面部饱满度" value={fullness} onChange={(event) => onFullnessChoose(event.currentTarget.value as FaceFullnessChoice)}>
        <option value="unspecified">未指定 · 不从照片推测胖瘦</option>
        {FACE_FULLNESS_PROFILES.map((item) => <option key={item.id} value={item.id}>{item.label} · 面颊外观</option>)}
      </select></label>
      <div aria-live="polite"><strong>{volume ? `已手动选择：${volume.label}` : "饱满度尚未指定"}</strong><p>{volume?.description || "可按自己照片中的面颊外观选择偏饱满、适中或偏清瘦；不明确可以不选。网页不会用脸宽、脸型或单张照片判断体重、BMI或健康。"}</p><small>这不是要求你改变胖瘦。选择后参与推荐与出图布局；不会修改原图的面颊体积。</small></div>
    </div>
    <p className="face-fit-caveat">{suggestion.note}以下是可试妆的布局方向，不是已验证的“最佳匹配”或适配度百分比。</p>
    {profile && <div className="face-fit-plan" aria-label="本次轮廓布局方案">
      <div><span>当前布局</span><h4>{profile.label}</h4><p>{profile.shape?.outline || "尚未确定骨相轮廓，只按手动选择的面颊状态比较布局"}。这不是让本人改变脸型的要求。</p></div>
      <dl><div><dt>腮红摆放</dt><dd>{profile.blush}</dd></div><div><dt>脸周修饰</dt><dd>{profile.contour}</dd></div><div><dt>发型结构</dt><dd>{profile.hair}</dd></div></dl>
    </div>}
    <a className="outline-next-step" href="#recommendations" onClick={event => { if (onViewRecommendations) { event.preventDefault(); onViewRecommendations(); } }}>查看按本次照片与偏好筛出的妆容方案 ↓</a>
    <details className="face-fullness-examples"><summary>查看偏饱满、适中、偏清瘦的原创妆容示例</summary>
      <p>三张均绘制奶茶豆沙妆，帮助比较面颊布局，不是同一个人的胖瘦前后对比。使用示例只选择面颊状态与对应妆容，不覆盖你已经选择的脸型；生成本人效果时不能复制模特的脸型或面颊体积。</p>
      <div className="face-fullness-reference-grid">{FACE_FULLNESS_PROFILES.map((item) => <article key={item.id} data-face-fullness={item.id} className={fullness === item.id ? "is-selected" : ""}>
        <a href={item.image} target="_blank" rel="noopener noreferrer" aria-label={`查看${item.label}面颊参考大图`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image} alt={`${item.label}面颊的原创虚拟成人 · 奶茶豆沙妆布局示例`} loading="lazy" />
        </a><div><h4>{item.label}</h4><b>奶茶豆沙 · 面颊布局示例</b><p>{item.description}</p><button type="button" aria-label={`使用${item.label}面颊的奶茶豆沙参考`} onClick={() => onUseFullnessReference(item.id)}>使用此奶茶豆沙示例</button></div>
      </article>)}</div>
    </details>
    <details className="studio-disclosure"><summary>七类原创妆发轮廓参考 · 需要比较时展开</summary>
    <div className="face-shape-reference-heading"><p>每张图标明实际妆容。使用某张示例会同时选择对应风格和轮廓布局，需重新确认后才交给 ChatGPT。</p></div>
    <div className="face-shape-reference-grid">{FACE_SHAPE_PROFILES.map((item) => {
      const style = MAKEUP_STYLES.find((candidate) => candidate.id === item.styleId)!;
      return <article key={item.id} className={current === item.id ? "is-selected" : ""} data-face-shape={item.id}>
        <a href={item.image} target="_blank" rel="noopener noreferrer" aria-label={`查看${item.label}轮廓妆发大图`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image} alt={`${item.label}原创虚拟人物 · ${style.name}妆容与发型布局参考`} loading="lazy" />
        </a>
        <div><span>{item.english} / 原创虚拟人物</span><h4>{item.label}</h4><b>{style.name}</b><p>{item.outline}</p><button type="button" onClick={() => onUseReference(item.id)} aria-label={`使用${item.label}轮廓的${style.name}参考`}>使用这套轮廓示例</button></div>
      </article>;
    })}</div>
    <p className="face-fit-caveat">这些是 AI 生成的妆发布局示例，不是你的妆后图，也不是用于训练或验证脸型识别的数据。本人效果仍需上传你的原图，由你确认后在 ChatGPT 编辑，再导回比较。</p>
    </details>
  </section>;
}
