# 两个文件夹合并记录

2026-10-02，按用户明确要求，将同级 `MUSE-LAB-local-备份` 整包移动为主目录下的 `MUSE-LAB-local\备份`。没有删除、覆盖、重新下载或执行备份内容，没有执行旧AI的Restore。原同级目录不再存在，当前备份路径：

`C:\Users\HJK\Desktop\vibe coding作品\MUSE-LAB-local\备份\2026-10-02-精简前`

## 备份是什么

这不是另一份完整网页，仅包含停用的本地出图套件：

| 项目 | 原件文件数 | 字节数 |
| --- | --- | --- |
| `.venv-ai`：Python/深度学习运行环境 | 24,567 | 4,691,741,695 |
| `local-ai-models`：旧Stable Diffusion模型与配置 | 20 | 2,742,253,453 |
| `local_ai`：旧出图服务源码 | 4 | 27,511 |
| `requirements-ai.txt` | 1 | 183 |
| `安装本地AI模型.bat` | 1 | 1,304 |
| 合计，不含清单及说明 | 24,593 | 7,434,024,146 |

另有 `archive-manifest.json` 和 `README-备份说明.md`。两者同步更新当前位置，原归档时间、统计、目标与权重校验记录保留。主网页、人脸分析模型、116款参考、源PNG与历史验收仍在原运行位置。

## 安全与验收

移动前确认绝对源/目标为用户命名的两个目录、同一卷、目标不存在、无重解析点、无旧AI活动进程；整包Move-Item，不进行递归删除，不覆盖当前代码。

合并前后均实际运行维护脚本Verify：五个旧目标文件数/字节数一致，四份权重SHA256与280份受保护网页素材不变。合并后测得整个项目约9.12GB，其中旧套件约7.43GB；仅整理目录，不增加磁盘总占用、不释放空间。

同步修改 `.gitignore`、`tsconfig.json`、`eslint.config.mjs` 与 `vite.config.ts`，排除备份目录的开发监听和源码检查；Vite文件访问拒绝规则保留原有敏感文件保护并加入备份。实际HTTP检查主页200，备份清单直接路径及`/@fs/`路径均403。

维护脚本当前使用合并后的备份地址，仍只读Audit/Verify，显式Restore才会恢复旧目标且拒绝覆盖。没有运行Restore，没有启用旧Python/CUDA/Stable Diffusion，不修改当前会员手动出图流程。

合并后重新跑226项单元测试、TypeScript、ESLint和构建，全部通过；真实日志见 `qa/merge-checks/checks.json`。本次是文件目录操作，没有修改网页UI，不把历史浏览器回归当作本次重新执行。

实际Local仍为 **http://localhost:5173/**，监听`::1:5173`、PID29980。合并核对记录见 `qa/merge-verification.json`。
