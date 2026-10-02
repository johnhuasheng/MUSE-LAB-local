export type CreatorTopic = 'whole' | 'brows' | 'hair' | 'contour' | 'eyes' | 'lips';
export type CreatorReference = {
  id: string; title: string; author: string; platform: '抖音' | '微博'; url: string;
  published: string; topic: CreatorTopic; tags: string[]; summary: string;
  evidence: 'public-document' | 'metadata' | 'public-excerpt' | 'public-caption';
  limitation: string; steps: string[]; commercial: boolean;
};
export const CREATOR_TOPICS = [
  { id: 'all', label: '全部' }, { id: 'whole', label: '整妆' },
  { id: 'brows', label: '眉毛' }, { id: 'eyes', label: '眼妆' }, { id: 'lips', label: '唇妆' },
  { id: 'hair', label: '发型' }, { id: 'contour', label: '修容与腮红' },
] as const;
export const CREATOR_REFERENCES: CreatorReference[] = [
  {
    id: 'daily-baby-lion', title: '通勤快速妆容', author: '宝宝小狮', platform: '抖音',
    url: 'https://www.douyin.com/video/7543669294795328802', published: '2025-08-29',
    topic: 'whole', tags: ['通勤', '轻薄底妆', '棕色睫根', '柔雾唇'], evidence: 'public-document', commercial: false,
    summary: '公开智能文稿呈现轻薄底妆、浅眼影与棕色睫根、淡色腮红和柔雾唇的通勤顺序。这里提炼手法，不推荐文稿中的具体商品或美瞳。',
    limitation: '核对的是原帖公开智能文稿，可能有转写错误；未观看视频，不承诺完整复现博主妆效。唇形和眼睑变化不照搬。',
    steps: [
      '底妆：保湿后将有色底妆薄薄推开，再用粉扑点拍；遮盖不足的部位单独叠一层，不用整脸厚涂。',
      '定妆：粉饼轻压需要定妆的位置，减少表面油光；不要用来改变本人肤色。',
      '眼部：浅色眼影作窄范围底色，深棕靠近睫毛根部。原帖还提到下眼睑与褶皱修饰，睁眼核对后再尝试，不强画新的眼形。',
      '眉颊：用棕色染眉膏梳理已有眉毛，淡色腮红少量扫到本人面颊；位置不复制博主坐标。',
      '唇与收尾：唇泥薄涂，唇缘柔化，面中少量提亮。本网页不采纳扩唇或扩大眼睛作为必做步骤。',
    ],
  },
  {
    id: 'low-bun-xiaochen', title: '温柔饱满低丸子头教程', author: '小陈。', platform: '抖音',
    url: 'https://www.douyin.com/video/7584290438794743094', published: '2025-12-16',
    topic: 'hair', tags: ['低丸子头', '盘发', '发量少', 'V型夹'], evidence: 'public-document', commercial: true,
    summary: '公开文稿给出低马尾留小发环、翻转、绕根固定和松量调整的低丸子头路径。原帖带发饰介绍，工具并非本站购买推荐。',
    limitation: '仅核对公开文稿，未观看视频。短发、紧卷或发长不够时不能保证完成；松量调整不等于发量真的增加。',
    steps: [
      '先在后脑下方扎低马尾，最后一次穿发圈时保留一个小发环，不把发尾全部拉出。',
      '将小发环横向摊开，保持根部发圈固定；皮筋不要勒到头皮。',
      '在发圈上方分出空隙，将发束翻转一次；一手托住发环，另一手把剩余发尾绕在根部。',
      '用适合发量的发夹收住发尾，轻轻松开后脑与两侧的表面发丝，检查盘发是否稳固。',
    ],
  },
  {
    id: 'natural-brows-yuyuyu', title: '自然毛流感野生眉教程', author: '余余余', platform: '抖音',
    url: 'https://www.douyin.com/video/7498550121552284938', published: '2025-04-29',
    topic: 'brows', tags: ['野生眉', '自然毛流', '画眉'], evidence: 'metadata', commercial: true,
    summary: '原帖标题、作者与发布日期已核对，主题是自然毛流眉。具体画眉顺序需打开原视频查看，本页不凭标题编出博主步骤。',
    limitation: '标题与作者核对，未读取完整字幕、未观看。标题包含眉笔品牌，不能据此证明产品效果。', steps: [],
  },
  {
    id: 'clustered-features-zeshu', title: '集中型五官：两款轻妆感淡妆', author: '泽叔唠妆', platform: '抖音',
    url: 'https://www.douyin.com/video/7463407945934474537', published: '2025-01-31',
    topic: 'whole', tags: ['淡妆', '集中型五官', '通勤', '精致版与极速版'], evidence: 'metadata', commercial: false,
    summary: '原帖区分精致版与日常极速版淡妆，并提出集中型五官的化妆思路。仅核对标题与作者，不能证明适合你的具体比例。',
    limitation: '未观看视频、未取得可靠逐步文字。评论区不是作者的教学步骤，也不是分类准确率证据。', steps: [],
  },
  {
    id: 'round-cheeks-oook', title: '圆脸修容与腮红位置思路', author: 'OUT-OF-OFFICE哦野', platform: '微博',
    url: 'https://www.weibo.com/7298263079/PwcD97mn2', published: '2025-06-12',
    topic: 'contour', tags: ['圆脸', '修容', '腮红位置', '品牌图文'], evidence: 'public-excerpt', commercial: true,
    summary: '原帖公开索引文字讨论圆脸修容、避免腮红集中在面中，以及修容与提亮的组合。它是品牌图文，不是中立的适配测试。',
    limitation: '只能核对公开文字摘录，完整微博页面受限；未查看配图，不补写具体坐标或完整教程。', steps: [],
  },
  {
    id: 'oat-earth-eyes', title: '燕麦奶咖眼影：睫根加深与中央微光', author: '兴义筷莘百货经营部（个体工商户）', platform: '抖音',
    url: 'https://www.douyin.com/video/7563550160358296883', published: '2025-10-21', topic: 'eyes',
    tags: ['大地色眼影', '燕麦奶咖', '眼尾加深', '中央微光'], evidence: 'public-document', commercial: true,
    summary: '原帖智能文稿给出浅色准备、奶咖主色、深棕睫根与外眼尾、中央闪片的分层顺序。是眼妆局部教程，不把它当作完整整妆或所有肤色适配证明。',
    limitation: '平台智能文稿为AI整理，可能转写有误；未观看完整视频。店铺内容含商品推广，不采纳不挑肤色、绝不飞粉等效果保证。',
    steps: [
      '浅色准备：用少量浅色眼影薄扫活动眼皮；先控制余粉，避免直接厚铺到眉骨。',
      '主色：将燕麦奶咖色逐层压到活动眼皮，再用干净刷子软化边缘；睁眼检查显色范围，不统一照搬高度。',
      '深色：细刷沿上睫根与外眼尾后三分之一加深，晕成前浅后深；下眼外侧仅带余粉。',
      '中央亮点：细闪点在眼皮中央，再轻柔铺开边缘；不要把整个眼窝涂成亮片。',
      '收尾：深棕眼影代替窄根线；杏色用于面颊时须本人核对位置。产品色号不作为必购条件。',
    ],
  },
  {
    id: 'curtain-waves-yang11', title: '波浪卷、八字刘海与发根蓬松', author: '杨11', platform: '抖音',
    url: 'https://www.douyin.com/video/7539099227793984802', published: '2025-08-16', topic: 'hair',
    tags: ['八字刘海', '波浪卷', '发根蓬松', '自动卷发棒'], evidence: 'public-document', commercial: true,
    summary: '原帖智能文稿分别讲下层卷发、上层提拉、左右刘海外弧与发缝两侧蓬松。该操作依赖特定自动卷发棒，不把按键和加热秒数推广到其他工具。',
    limitation: '只核对平台AI智能文稿，未观看。加热工具须遵从自己的说明书，避免贴头皮、眼睛或在湿发上加热；不以教程承诺永久改变颅顶或保证不伤发。',
    steps: [
      '分区：耳上方向后分为上下层，上层先夹住；使用热工具前确保头发干燥并按工具说明准备。',
      '下层：每次只取较薄发片，其余固定；原帖工具分左右方向键，使用前必须核对自己的设备而非照抄。',
      '上层：小发片向上提拉后造型，使弧度不只集中在发尾；不把热表面贴在头皮。',
      '刘海：左右分别处理，做出向外的弧度，冷却后用手指向后拨松；工具撤离时避开脸部。',
      '发根与收尾：小范围处理发缝两侧，保留前额碎发；冷却后梳散形成柔波纹，勿反复加热同一缕。',
    ],
  },
  {
    id: 'gradient-lip-manjianghong', title: '唇心渐变与局部水光唇', author: '满江红化妆培训', platform: '抖音',
    url: 'https://www.douyin.com/video/7678155981875989795', published: '2026-08-25', topic: 'lips',
    tags: ['渐变唇', '唇线笔', '局部水光', '新手唇妆'], evidence: 'public-caption', commercial: true,
    summary: '作者公开配文列出轻描唇线、内侧上色、向外晕染与唇心叠光泽的步骤。本站保留本人唇形，不将原文的外扩嘴角作为必做动作。',
    limitation: '核对作者公开配文，未观看视频；原帖有课程推广，本页不提供效果或培训质量背书。示意颜色由本站选择，不代表作者指定色号。',
    steps: [
      '唇线：用接近本人唇色的笔轻描已有轮廓，少量修整不均匀边缘，不画出新的嘴角。',
      '上色：先把口红点在嘴唇内侧，暂时留出边缘，不直接把整片嘴唇涂实。',
      '晕染：用干净手指或唇刷向外轻拍，保留唇心较深、外缘较浅的过渡。',
      '水光：只在唇中少量叠加透明或同色唇釉；检查颜色边界，不通过扩唇制造变化。',
    ],
  },
  {
    id: 'high-pony-nannan', title: '高马尾扎发与稳定性思路', author: '楠楠教发型', platform: '抖音',
    url: 'https://www.douyin.com/video/7685624531373347526', published: '2026-09-15', topic: 'hair',
    tags: ['高马尾', '扎发', '发根蓬松', '日常发型'], evidence: 'metadata', commercial: false,
    summary: '已核对作者、发布时间与高马尾原帖主题。具体加固手势请看原视频；下方提供本站通用练习，不冒充博主的方法，也不保证一整天不塌。',
    limitation: '未取得可靠完整文字、未观看视频。本站练习不同于对原视频逐步复述；发长、发量和头皮耐受需本人判断。', steps: [],
  },
  {
    id: 'soft-lip-line-shihui', title: '自然唇线与杏棕哑光唇练习', author: '食慧优选', platform: '抖音',
    url: 'https://www.douyin.com/video/7582788952428498227', published: '2025-12-11', topic: 'lips',
    tags: ['唇线', '哑光唇', '自然唇缘', '杏棕'], evidence: 'public-document', commercial: true,
    summary: '原帖智能文稿讨论接近唇色的唇线笔、唇峰描绘和哑光口红。本站提炼颜色与过渡练习，不采纳改变人中、外扩嘴角或扩唇的效果宣称。',
    limitation: '平台AI智能文稿核对，未观看。示意图只画原唇缘内的颜色变化，不是原帖完整扩唇效果；唇部产品不跨用到眼周。',
    steps: [
      '选色：先选接近本人自然唇色的裸玫或肉粉线色，不直接用高对比红色勾硬边。',
      '唇峰：沿本人已有唇峰轻描短线，不把新的V形画到皮肤上，不用阴影缩短人中。',
      '唇缘：在原边界内分段衔接，用唇刷向内轻晕；嘴角位置保持不变。',
      '填色：少量杏棕哑光口红填入原轮廓，轻拍到均匀；唇色深时先试色，不强行覆盖成浅白唇。',
    ],
  },
  {
    id: 'beginner-whole-fangfang', title: '零基础淡颜整妆跟练（约43分钟）', author: '爱化妆的芳芳', platform: '抖音',
    url: 'https://www.douyin.com/video/7681269581349432250', published: '2026-09-03', topic: 'whole',
    tags: ['零基础', '全妆跟练', '淡颜', '长教程'], evidence: 'metadata', commercial: false,
    summary: '原帖标题与作者已核对，为零基础淡颜全妆跟练。长视频入口适合逐步暂停查看；本站另给日常整妆基础顺序，不声称已经看完或提取完整字幕。',
    limitation: '标题核对、未观看。约43分钟来自标题而非逐帧计时；不采纳包会、换头等保证，也不把示意配方当作作者指定配方。', steps: [],
  },
];
export function creatorTopicLabel(topic: CreatorTopic) {
  return CREATOR_TOPICS.find(item => item.id === topic)?.label ?? '整妆';
}
export function creatorEvidenceLabel(reference: CreatorReference) {
  return reference.evidence === 'public-document' ? '平台智能文稿核对 · 未观看' : reference.evidence === 'public-caption' ? '作者公开配文核对 · 未观看' : reference.evidence === 'public-excerpt' ? '公开摘录核对 · 原页受限' : '标题与作者核对 · 未观看';
}
export function filterCreatorReferences(query: string, topic: string, platform: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return CREATOR_REFERENCES.filter(item => (topic === 'all' || item.topic === topic)
    && (platform === 'all' || item.platform === platform)
    && words.every(word => [item.title, item.author, item.summary, ...item.tags].join(' ').toLowerCase().includes(word)));
}
