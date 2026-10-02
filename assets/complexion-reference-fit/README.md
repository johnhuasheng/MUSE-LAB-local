# MUSE LAB · 照片肤色参考优先与对应妆发配方

2026-10-01 北京时间18:47验收快照：完整图库 **94款独立原创人物妆发参考**，165项单元测试、类型检查、代码检查、构建、六组既有浏览器回归及两组新增/更新完整流程通过。实际终端 `MUSE LAB URL:` / `Local:` 均为 **http://localhost:5173/**，18:46监听PID17828。本地服务后续仍须核对实际端口，不把这个PID当永久值。原92款、源图、模型和历史记录保留。

## 本轮解决什么

用户指出浅肤色上传照却优先显示很不同肤色的参考人物，难以直观比较妆效。新增流程是：先满足本人选择的场合、浓淡、配色与重点，再在合格妆容中优先展示照片表观深浅更接近的参考，最后仍可由本人选其他妆容。没有加入从照片判断种族、族裔、国籍的功能，也不把肤色当作种族代理或限制能化什么妆。

1. 上传后在浏览器本地读取额部及左右面颊三处皮肤像素，使用稳健中位数比较照片亮度。不是整图平均，不把背景算成肤色。
2. 自动显示当前照片的表观深浅；支持很浅、偏浅、中浅、中等、偏深、很深六档手动校正，以及关闭近肤色参考优先。
3. 冷暖、中性、橄榄底调只采用本人补充的信息，未确认就不猜。照片受到光线、白平衡、原妆与滤镜影响，不能当作真实粉底色号或精确色彩测量。
4. 三处采样不足、严重曝光/色偏、区域差过大或比例位置受限时，不自动采用肤色；提示校正/关闭，不据此阻止全部选妆。
5. 明确点选的妆容不会因肤色、底调或轮廓校正被替换。校正会撤销旧出图确认与旧导回展示，须本人重新同意新方案；换照片清空旧采样、校正、确认和筛选。

候选排序使用10 L*单位的工程比较档，同档保留原规则顺序；不是校准过的适配概率。照片深浅只能帮助展示参考，不能证明同五官、同发质，更不能证明哪款“最适合”。脸型仍是七类未校准的关键点规则：稳定候选自动采用初步布局，相邻候选显示边界，受限照片不强判。面颊饱满度与眼皮空间仍可本人补充，不推断体重、健康或身份。

## 覆盖检查与尚未解决的缺口

[参考采样记录](qa/reference-sampling.json)实际处理94张虚构人物参考，其中87张三处采样合格。`bronze-terra`、`french-berry`、`editorial-blue`、`grunge-kohl`、`espresso-matte`、`teal-gradient`、`lemon-yellow`采样不稳定，保留“未知/受限”，没有人为猜一个深浅标签。

[覆盖审计](qa/final/coverage-audit.json)将87张可用参考按当前工程照片分档计数：很浅4、偏浅53、中浅24、中等6、偏深0、很深0。**这只是照片亮度分布，不是人物真实肤色或族裔分布。** 原图中肤色偏深的人物在明亮摄影光下也可能落入较浅的照片亮度档。因此本轮没有宣称“六档已完整覆盖”。日常/适中/不限色调的21款合格妆容中，偏深与很深目标都没有10单位内的近参考；很深目标最近参考仍相差约27.3，界面会明确显示差异，而不是补出虚假的高匹配率。

接下来优先补充同款妆容在不同照片深浅与发质条件下的独立原创参考，并校验实际采样、配色和曝光一致性；不要通过压暗整图或改变肤色来伪造覆盖。真正提升脸型分类准确率需要合法授权、独立人工标注的数据评估，不能用生成参考图充当正确标签验证集。

## 两款新增独立原创妆发

| 配方 | 必须可见的妆效 | 本款发型 |
| --- | --- | --- |
| 琥珀梅紫分区 | 上活动眼皮琥珀铜金缎光、下睫根外侧窄梅紫；陶玫颊、玫棕柔哑唇，上下眼区不能混色 | 自然紧卷分区定型，小束卷束可辨，不以大波浪或直发替代 |
| 可可樱桃漆唇 | 沿原唇缘的可可棕外缘向樱桃红唇心柔化，透明漆光下两色仍可辨；灰棕裸眼、低饱和玫瑰颊 | 轻盈下颌短发，轻侧分、空气感内弯、下颌至颈部长度明确 |

两张1024×1536参考用内置 imagegen 技能生成虚构成年人物，不使用用户照片，不复制博主素材。已目检眼区分色、唇部渐层与对应发型；目检不是专业盲测或本人生成效果保证。完整源PNG在[originals](originals/)，同尺寸网页WebP在 `public/references/`，实际完整生成提示与来源在[prompts.json](prompts.json)。导出脚本拒绝覆盖已有源图和目标参考。新增名称是原创配方，不冒充全网热门榜。

## 本人编辑指令与教程

- 网页区域卡、本人位置调整和ChatGPT出图指令使用同一款配方源。明确保留本人五官、原肤色、面颈色差、皮肤纹理和原标记；不照搬参考人物肤色、身份或摄影光。
- 新增“位置与肤色适配”段落：底调只用本人确认信息，保持本款指定色相，通过显色层数与柔化边界适配，而不是全图变暖、漂白或晒黑。提示段落上限从8扩至16，避免肤色与眼皮提醒挤掉眼眉颊唇四区定位。
- 发型内容与教程现在读取本款预设，兼容原有8款旧映射；不再给盘发、短发、紧卷一律搜索“脸周层次”。脸型结构范围与本款打理范围仍分开，发质/长度的可行性须本人确认，不从肤色推断发质。
- 两款分别增加上下双色眼妆、双调漆唇的必要条件。眼妆不借唇色补条件，唇妆须同时核对颜色、渐层/唇线和光泽，不放宽成普通单色唇蜜。
- 保留7个独立教程范围与12个平台/全网搜索入口；平台入口数量不是实际抓到的教程数量。哔哩哔哩候选只做逐范围标题核对，空范围不以无关视频凑数。未观看视频，不声称视频内容已验证。

本轮用 Firecrawl 技能核对的局部文字入口单独标“非对应整妆”，不搬运封面或视频：

- [Carol’s Daughter：手指卷定型](https://carolsdaughter.com/blogs/beauty-blog/here-s-how-to-make-your-finger-coils-last-longer)：已读取公开文字步骤，只放在琥珀梅紫分区的本款发型打理范围，不当作脸型匹配证明。
- [L’Oréal Paris：唇线与唇蜜](https://www.lorealparisusa.com/beauty-magazine/makeup/lip-makeup/lip-liner-and-lip-gloss)：仅公开标题与搜索摘要核对，本次正文未完整读取，界面明确声明。只放在可可樱桃漆唇的唇部范围，不把它称为本站完整配方教程。

本轮浏览器回归隔离了账号与教程接口，验证的是范围/链接/交互，不是平台当时能找到全部精确教程，也没有自动登录、读取ChatGPT会话或调用付费API。

## 真实验收与发现的问题

最终证据均在 `qa/final/`，不覆盖历史批次：

- [checks.json](qa/final/checks.json)：165项单元测试，类型、lint、构建全部通过（18:44）。
- [regressions.json](qa/final/regressions.json)：六组既有真实Edge/本地MediaPipe回归通过（18:46）：新增配方、照片质量、个性化、两轮导回、轮廓边界、教程链接范围。负例仍保留多人、空白、明显倾斜与极少像素保护。
- [automatic-flow-results.json](qa/final/automatic-flow-results.json)：自动轮廓、相邻候选、严格偏好/无合格款、确认、导回、校正保留自选、换照片和手机布局通过（18:45）。最新截图人像仍只作截图复现，不当真实标注数据。
- [complexion-flow-results.json](qa/final/complexion-flow-results.json)：实际用户原图仅在本地分析（照片L*77.8，三处区域差12.8）；虚构紧卷参考换图（L*60.2，区域差13.3）；六档校正/关闭排序、两新款配方、本人同意、导回“符合预期”、肤色校正撤销确认、对应手指卷/唇线链接、换照片与390px移动流程全部通过（18:44）。外部照片请求0、页面异常0。虚构参考用于导回文件流程测试，不能证明本人身份保持或GPT出图一次成功。
- [runtime-modules.json](qa/final/runtime-modules.json)：浏览器实际加载14项发型预设并生成两新款对应教程（18:46）。
- [手机肤色面板](qa/final/complexion-mobile.png)、[近肤色建议](qa/final/near-complexion-recommendations.png)、[手机建议](qa/final/complexion-recommendations-mobile.png)已实际查看；无横向溢出。

第一次测试确实失败，不是所有检查一开始就通过：旧测试写死13项发型/通用层次查询，改为实际本款14项后单元测试通过；真实浏览器还发现开发服务的 `look-details.ts` 缓存仍是旧13项，导致紧卷教程退回通用层次。读取浏览器实际模块确认后，停止并重启**本项目**开发进程，仍使用5173；没有终止无关Node进程或删除用户文件。启动未就绪时一次浏览器检查连接拒绝，待终端 `Local:` 就绪后重测通过。增加运行时断言，不能只靠磁盘代码或单元测试宣称页面已更新。

## 主要修改与复测

肤色与排序：`lib/photo-complexion.ts`、`lib/reference-complexion.ts`、`lib/reference-complexions.json`、`components/complexion-fit.tsx`、`lib/recommendation-plan.ts`、`lib/makeup-match.ts`、`components/recommendation-cards.tsx`、`app/beauty-lab.tsx`、`app/studio-refinements.css`。

配方与教程：`lib/makeup-global.ts`、`lib/makeup-catalog.ts`、`lib/look-details.ts`、`lib/personalized-makeup.ts`、`lib/chatgpt-makeup-plan.ts`、`lib/makeup-tutorial-targets.ts`、`lib/tutorial-plan.ts`、`lib/beauty-advice.ts`、`lib/technique-articles.ts`；对应单元测试及本目录素材/回归脚本。

```powershell
$env:MUSE_QA_DIR='C:/Users/HJK/Desktop/vibe coding作品/MUSE-LAB-local/assets/complexion-reference-fit/qa/final/'
node assets/afternoon-reference-generation/qa/run-checks.mjs
node assets/analysis-stability/qa/run-regressions.mjs
node --experimental-strip-types assets/automatic-outline-recommendations/qa/automatic-flow.mjs
node --experimental-strip-types assets/complexion-reference-fit/qa/complexion-flow.mjs
node assets/complexion-reference-fit/qa/runtime-modules.mjs
node --experimental-strip-types assets/complexion-reference-fit/qa/coverage-audit.mjs
```

继续ChatGPT会员手动生成后导回的流程：上传→系统分析/可选校正→本人选妆→查看并同意方案→本人在ChatGPT上传原图和参考/执行指令→导回核对。所有本人照片保持本地，只有本人主动在ChatGPT上传时才离开网页；本轮没有把用户照片发送外部AI。
