# 人物志 (RenWuZhi)

> **线上访问地址（GitHub Pages）**：https://wy-data-30.github.io/renwuzhi/  
> **GitHub 仓库地址**：https://github.com/wy-data-30/renwuzhi

个人静态深度人物传记百科网站，基于 **Astro 5 + Tailwind CSS + Fuse.js** 构建。采用「现代纸质出版物 / 辞书档案风」设计语言，纯静态输出、零后端依赖，兼顾桌面端三栏学术阅读与手机端单手沉浸阅读体验。

## 一、核心特性

1. **内容与代码彻底分离**：所有人物传记独立存放于 `src/content/biographies/*.md`，通过 Astro Content Collections (`src/content.config.ts`) 进行严格 Zod Schema 校验。
2. **现代纸质出版物视觉体系**：纯白 `#FFFFFF` / 护眼暖纸 `#F7F5F0` / 深色 `#121212` 三档纸墨配色 + 单一低饱和绛红强调色 `#8B2635`，衬线标题与 `tabular-nums` 等宽纪年排版，无冗余圆角卡片或视觉噪音。
3. **纯客户端瞬时全局搜索**：构建期自动生成 `/renwuzhi/search-index.json`，首页常驻细线检索框，桌面端支持 `Ctrl / Cmd + K` 呼出，手机端点击顶栏检索图标直接展开全屏防缩放检索面板，支持按中文名、英文名、拼音及首字母（如 `sj`、`dyp`）、代表机构、标签模糊检索。
4. **动态非空分类筛选**：完整支持 8 大预设领域枚举，首页仅展示当前已有收录人物的分类（手机端支持单行无滚动条横向滑动）。
5. **跨端深度长文阅读器**：
   - **桌面端三栏布局**：左侧吸顶滚动联动目录（TOC） + 中间 `680px–720px` 行宽、`1.82+` 行高正文 + 右侧维基百科式细线表格 Infobox（含大事记垂直年表与自动识别站内已收录档案的关联人物内链）。
   - **手机端专项优化**：防横向溢出与全面屏安全区适配、下滑自动隐藏极简顶栏（上滑即刻恢复）、首屏一行式折叠档案栏、右下角细线「目录」按钮与底部滑出半高抽屉（统一集成章节跳转、返回顶部及配色/字号设置），并支持添加到手机主屏幕作为独立阅读器运行（PWA `manifest.webmanifest`）。

## 二、新增人物档案标准模板（V2 规范）

在 `src/content/biographies/` 下新建 `<slug>.md`，遵循以下 Frontmatter 与 V2 固定 6 节二级标题结构（全文控制在 3,500–5,000 字，其中前两节「原生环境与成长底色」+「早期试错与破局前夜」合计不少于 1,600 字；过渡期内 `npm run verify` 同时兼容尚未升级的 V1 旧档案并输出升级统计）：

```markdown
---
name: "人物中文名"
enName: "English Name / 常用别名"
pinyin: "quanpin qp"
lifespan: "1955 - 2011"
nationality: "国籍 / 活跃地区"
category: "商业与科技" # 枚举：商业与科技 / 金融投资 / 工业与消费 / 加密与Web3 / 政治与历史 / 科学与思想 / 体育与竞技 / 文化与艺术
tags:
  - "标签1"
  - "标签2"
  - "标签3"
affiliations:
  - organization: "代表机构"
    role: "具体职务与头衔"
    period: "任职时间段"
oneLiner: "25字以内的历史定位"
# avatar: "/avatars/custom.webp" # 可选本地真实肖像路径（无肖像时自动采用纯文字辞书排版）
relations:
  - name: "史蒂夫·乔布斯" # 若站内已有对应档案，将自动渲染为可点击站内跳转链接
    relation: "关键关系说明"
timeline:
  - year: "1976"
    event: "关键历史节点事件"
sources:
  - title: "权威传记或公开文献标题"
    url: "https://example.com"
---

## 原生环境与成长底色
（家庭结构、地域与时代背景、求学经历与早期性格/认知塑造）

## 早期试错与破局前夜
（初入社会或早期创业中的摸索、弯路、蛰伏与关键能力积累；与上一节合计不少于 1,600 字）

## 关键转折与代表成就
（按时间拆解 2-4 个决定性事件，统一采用「背景困境 → 关键决策 → 结果与影响」结构）

## 思维模型与处世原则
（提炼可复用的思维模型与行事原则，仅引用有明确出处的原话）

## 失误、争议与性格局限
（客观记录败笔、争议事件、性格盲区及时代局限，拒绝造神）

## 延伸阅读与公开资料
```

## 三、常用命令与自动部署

推送代码至 `main` 分支后，`.github/workflows/deploy.yml` 将自动构建并发布至 https://wy-data-30.github.io/renwuzhi/ 。

```bash
# 本地开发预览（访问 http://localhost:4321/renwuzhi/）
npm run dev

# 生产环境纯静态构建（输出至 dist/）
npm run build

# 全量校验 Markdown 结构（兼容 V2/V1 模板统计与 V2 前两节字数）、内链与 dist 产物
npm run verify

# 预览静态构建产物（访问 http://localhost:4321/renwuzhi/）
npm run preview
```
