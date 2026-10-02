"use client";

import { useState } from "react";
import { practiceForScope, type PracticeStep } from "@/lib/makeup-tutorial-depth";

export function TutorialPractice({ steps, scopeId }: { steps: PracticeStep[]; scopeId: string }) {
  const current = practiceForScope(steps, scopeId);
  const [expanded, setExpanded] = useState(false);
  return <details className="detailed-practice">
    <summary>分步文字教程 · {current.length}步</summary>
    <p>本站按图库本款配方和本人位置编写，不是博主逐字稿。出图工作台的自选参考、手选发型优先，此处仍讲图库本款；先核对本人条件与产品用法。视频只支持明确标注的局部，不等于最适合证明。</p>
    <button className="practice-expand" type="button" onClick={() => setExpanded(!expanded)}>{expanded ? "收起全部步骤" : "展开全部步骤"}</button>
    <ol>{current.map((step, index) => <li key={`${scopeId}-${step.region}-${step.title}`}>
      <details className="practice-step" open={expanded || undefined}>
      <summary><span>{String(index + 1).padStart(2, "0")}</span>{step.title}</summary>
      <dl><dt>工具</dt><dd>{step.tools}</dd><dt>动作与顺序</dt><dd>{step.action}</dd><dt>边界</dt><dd>{step.boundary}</dd><dt>完成自查</dt><dd>{step.check}</dd></dl>
      </details>
    </li>)}</ol>
  </details>;
}
