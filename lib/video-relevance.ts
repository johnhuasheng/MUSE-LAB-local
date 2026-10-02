export type TutorialVideo = {
  title: string;
  author: string;
  url: string;
  matchReason: string;
};

const genericTerms = new Set(["教程", "新手", "进阶", "化妆", "妆容", "打理", "打理教程", "视频"]);
const meaningfulFragments = ["层次", "分缝", "玫瑰", "裸妆", "蜜桃", "拿铁", "烟熏", "修容", "腮红", "红唇", "眼线", "紫色", "铜棕", "日晒妆"];

function matchedTerm(title: string, term: string) {
  if (title.includes(term)) return term;
  const shortened = term.replace(/(妆容|教程|发型|眼妆|妆|发)$/, "");
  if (shortened.length >= 2 && title.includes(shortened)) return shortened;
  return meaningfulFragments.find((fragment) => term.includes(fragment) && title.includes(fragment)) ?? null;
}

const normalizedTitleTerm = (text: string) => text.toLocaleLowerCase().replace(/[-‐‑–—]+/g, " ").replace(/\s+/g, " ");

export function rankTutorialVideos(
  candidates: Array<Omit<TutorialVideo, "matchReason">>,
  query: string,
  scope?: TutorialScope,
): TutorialVideo[] {
  const terms = [...new Set(query.trim().split(/[\s,，/]+/).filter((part) => part.length >= 2))];
  const coreTerms = terms.filter((part) => !genericTerms.has(part));
  return candidates.map((video) => {
    if (scope) {
      const title = normalizedTitleTerm(video.title);
      // “eye makeup tutorial” is not evidence of a WHOLE-face tutorial. Only
      // remove the local phrase; a separate “full face makeup” still qualifies.
      const wholeContext = scope.id === "whole" ? title.replace(/(?:眼妆|唇妆|眉妆|腮红妆|腮红)教程/g, "局部教程").replace(/(?:eye|lip|brow|eyebrow|cheek|blush)s?\s+(?:makeup(?:\s+routine)?|routine)/g, "local technique") : title;
      // A title can describe several regions. Do not borrow “rose” from an eye
      // clause to qualify a separate red-lip clause, or “blue eyeshadow” to
      // qualify a separate black-mascara clause. If a split title is ambiguous,
      // leave it out rather than claim a verified local tutorial.
      const titleParts = scope.id === "eyes" || scope.id === "lips" || scope.evidenceRegion || scope.id === "contour-technique" ? title.split(/[，,；;|｜、]+|\s+(?:and|with)\s+|搭配|以及/).filter(Boolean) : [title];
      const groupMatches = titleParts.map(part => scope.requiredGroups.map((group, index) => group.find(term => (scope.id === "whole" && index === scope.requiredGroups.length - 1 ? wholeContext : part).includes(normalizedTitleTerm(term)))))
        .sort((one, two) => two.filter(Boolean).length - one.filter(Boolean).length)[0] || [];
      const explicitShapeMatches = Object.entries(FACE_SEARCH_TERMS).filter(([, aliases]) => aliases.some((alias) => title.includes(normalizedTitleTerm(alias))));
      const wrongShape = Boolean(scope.faceShape && explicitShapeMatches.length && !explicitShapeMatches.some(([id]) => id === scope.faceShape));
      const advertisedAllShapes = scope.faceShape && /(全脸型|所有脸型|任何脸型|all face shapes)/i.test(title) && !FACE_SEARCH_TERMS[scope.faceShape].some((term) => title.includes(normalizedTitleTerm(term)));
      const excluded = scope.excludedTerms.some((term) => title.includes(normalizedTitleTerm(term)));
      const invalid = /(测评|开箱|避雷|吐槽|广告|直播记录|口红试色|每日一试色|指甲|美甲|腮红甲|晕染甲|nail)/.test(title);
      const methodEvidence = /(教程|步骤|画法|妆教|手把手|教学|教你|上妆|化妆|晕染|打理|造型|吹发|打造|tutorial|how to|routine)/i.test(title);
      const matches = groupMatches.filter((term): term is string => Boolean(term));
      const regionEvidence = scope.regionChecks?.map(check => {
        const marker = check.region === "lips" ? /唇|口红|lip|lipstick/ : /眼|睫|eye|lash|liner/;
        return titleParts.filter(part => marker.test(part)).map(part => check.groups.map(group => group.find(term => part.includes(normalizedTitleTerm(term))))).find(found => found.every(Boolean));
      }) || [];
      return { ...video, hasCoreMatch: !wrongShape && !advertisedAllShapes && !excluded && !invalid && methodEvidence && matches.length === scope.requiredGroups.length && regionEvidence.every(Boolean),
        matchReason: `${scope.label} · 标题核对「${[...matches, ...regionEvidence.flat().filter(Boolean)].join("、")}」；内容需打开确认`,
        score: matches.length * 4 + scope.optionalTerms.filter((term) => title.includes(normalizedTitleTerm(term))).length + (/(教程|画法|步骤|教学|tutorial)/i.test(title) ? 2 : 0) };
    }
    const matched = terms.map((term) => ({ term, phrase: matchedTerm(video.title, term) }))
      .filter((item): item is { term: string; phrase: string } => item.phrase !== null);
    const coreMatched = matched.filter((item) => coreTerms.includes(item.term));
    const tutorialBonus = /(教程|步骤|画法|妆教|手把手|教学)/.test(video.title) ? 2 : 0;
    const offTopic = query.includes("打理") && /(剪发|理发|烫发)/.test(video.title) && !/(打理|造型|吹发)/.test(video.title);
    const offTopicFormat = /(测评|开箱|避雷|吐槽|广告|直播记录)/.test(video.title);
    return {
      ...video,
      matchReason: coreMatched.length ? `标题包含「${[...new Set(coreMatched.map((item) => item.phrase))].slice(0, 2).join("、")}」` : "",
      score: coreMatched.length * 4 + matched.length + tutorialBonus,
      hasCoreMatch: !offTopic && !offTopicFormat && (coreTerms.length === 0 || coreMatched.length > 0),
    };
  }).filter((video) => video.hasCoreMatch)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, scope ? 4 : 3)
    .map((video) => ({
      title: video.title,
      author: video.author,
      url: video.url,
      matchReason: video.matchReason,
    }));
}
import { FACE_SEARCH_TERMS, type TutorialScope } from "./tutorial-plan.ts";
