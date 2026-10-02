import { rankTutorialVideos, type TutorialVideo } from "@/lib/video-relevance";
import { validTutorialPlan, type TutorialSearchPlan } from "@/lib/tutorial-plan";

type BilibiliSearchItem = {
  bvid?: unknown;
  title?: unknown;
  author?: unknown;
};

type VideoCandidate = Omit<TutorialVideo, "matchReason">;
const videoCache = new Map<string, { expiresAt: number; videos: VideoCandidate[] }>();

function plainText(value: string) {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

async function searchBilibili(query: string): Promise<VideoCandidate[]> {
  const cached = videoCache.get(query);
  if (cached && cached.expiresAt > Date.now()) return cached.videos;
  const url = new URL("https://api.bilibili.com/x/web-interface/search/type");
  url.searchParams.set("search_type", "video");
  url.searchParams.set("keyword", query);
  const response = await fetch(url, {
    headers: {
      Referer: "https://search.bilibili.com/",
      "User-Agent": "Mozilla/5.0 (compatible; MUSE-LAB-local/1.0)",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Bilibili search returned ${response.status}`);
  const payload = await response.json() as { code?: unknown; data?: { result?: unknown } };
  if (payload?.code !== 0 || !Array.isArray(payload?.data?.result)) {
    throw new Error("Bilibili search is unavailable");
  }

  const candidates = (payload.data.result as BilibiliSearchItem[])
    .filter((item) => typeof item.bvid === "string" && /^BV[0-9A-Za-z]{10}$/.test(item.bvid))
    .map((item) => ({
      title: plainText(typeof item.title === "string" ? item.title : "视频教程").slice(0, 140),
      author: plainText(typeof item.author === "string" ? item.author : "哔哩哔哩创作者").slice(0, 60),
      url: `https://www.bilibili.com/video/${item.bvid}`,
    }))
    .filter((item) => item.title.length > 0)
    .slice(0, 20);
  // Cache raw titles, not one user's scope-specific filtered results.
  if (videoCache.size >= 160) videoCache.delete(videoCache.keys().next().value!);
  videoCache.set(query, { expiresAt: Date.now() + 5 * 60 * 1000, videos: candidates });
  return candidates;
}

export async function POST(request: Request) {
  let queries: unknown;
  let searchPlans: unknown;
  try {
    const body = await request.json() as { queries?: unknown; searchPlans?: unknown };
    queries = body?.queries;
    searchPlans = body?.searchPlans;
  } catch {
    return Response.json({ error: "请求格式不正确" }, { status: 400 });
  }
  if (
    !Array.isArray(queries) ||
    queries.length !== 3 ||
    !queries.every((query) => typeof query === "string" && query.length > 0 && query.length <= 90)
  ) {
    return Response.json({ error: "需要三组有效的教程搜索词" }, { status: 400 });
  }

  if (searchPlans !== undefined) {
    if (!Array.isArray(searchPlans) || searchPlans.length !== 3 || !searchPlans.every(validTutorialPlan) || searchPlans.map((plan) => plan.topicId).join(",") !== "makeup,hair,contour") return Response.json({ error: "教程范围格式不正确" }, { status: 400 });
    const plans = searchPlans as TutorialSearchPlan[];
    const flat = plans.flatMap((plan) => plan.scopes);
    const settled = await Promise.allSettled(flat.map(async (scope) => {
      const primary = await searchBilibili(scope.query);
      let candidates = primary;
      let fallbackUsed = false;
      let selected = rankTutorialVideos(primary, scope.query, scope);
      // A valid search with no eligible titles may try ONE shorter topic query.
      // Platform refusal/timeout throws above: no login, cookie or block bypass.
      if (!selected.length && scope.fallbackQuery && scope.fallbackQuery !== scope.query) {
        try {
          const fallback = await searchBilibili(scope.fallbackQuery);
          fallbackUsed = true;
          candidates = [...new Map([...primary, ...fallback].map((video) => [video.url, video])).values()];
          selected = rankTutorialVideos(candidates, scope.query, scope);
        } catch { /* Preserve the valid empty result; do not weaken relevance. */ }
      }
      return { videos: selected, retrieval: { candidateCount: candidates.length, shownCount: selected.length, fallbackUsed, checkedAt: new Date().toISOString() } };
    }));
    let offset = 0;
    const scopeResults = plans.map((plan) => plan.scopes.map((scope) => {
      const result = settled[offset++];
      return { id: scope.id, available: result.status === "fulfilled", videos: result.status === "fulfilled" ? result.value.videos : [], ...(result.status === "fulfilled" ? { retrieval: result.value.retrieval } : {}) };
    }));
    return Response.json({
      source: "哔哩哔哩公开视频标题逐范围核对（非画面适配度）", scopeResults,
      videos: scopeResults.map((scopes) => scopes[0].videos),
      available: settled.some((result) => result.status === "fulfilled"),
      availableByQuery: scopeResults.map((scopes) => scopes[0].available),
    }, { headers: { "Cache-Control": "no-store" } });
  }

  const settled = await Promise.allSettled(queries.map((query: string) => searchBilibili(query)));
  const videos = settled.map((result, index) => result.status === "fulfilled" ? rankTutorialVideos(result.value, (queries as string[])[index]) : []);
  return Response.json({
    source: "哔哩哔哩公开视频标题匹配",
    videos,
    available: settled.some((result) => result.status === "fulfilled"),
    availableByQuery: settled.map((result) => result.status === "fulfilled"),
  }, { headers: { "Cache-Control": "no-store" } });
}
