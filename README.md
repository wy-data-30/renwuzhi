# 人物志 (RenWuZhi)

个人静态深度人物传记百科网站，基于 **Astro 5 + Tailwind CSS + Fuse.js** 构建。纯静态输出、零后端依赖，专注中文长文深度阅读体验与客观史料溯源。

## 一、核心特性

1. **内容与代码彻底分离**：所有人物传记独立存放于 `src/content/biographies/*.md`，通过 Astro Content Collections (`src/content.config.ts`) 进行严格 Zod Schema 校验。
2. **零失效图片策略**：默认渲染高质感「姓名首字母 + 东方印章暗纹 + 领域主题色徽章」；同时支持在 `public/avatars/` 放入本地图片并在 Frontmatter 配置可选 `avatar: "/avatars/xxx.webp"`（Schema 自动拦截易失效的外部 `http/https` 图片链接）。
3. **纯客户端瞬时全局搜索**：构建期自动生成 `/search-index.json`，首页顶部常驻搜索框，全站支持 `Ctrl / Cmd + K` 呼出，支持按中文名、英文名、拼音及首字母（如 `sj`、`dyp`）、代表机构、标签模糊检索，回车直达详情页。
4. **动态非空分类筛选**：完整支持 8 大预设领域枚举，首页自动统计并仅展示当前已有收录人物的分类，隐藏空分类。
5. **仿维基深度长文阅读器**：
   - 顶部极细阅读进度条 + 「纯白 / 护眼暖纸色 / 深色」三档配色 + 「标准 / 偏大」两档字号切换（状态持久化至 `localStorage`）。
   - 桌面端三栏布局：左侧吸顶滚动联动目录（TOC） + 中间 `680px–720px` 黄金行宽、`1.8+` 行高正文 + 右侧百科 Infobox（含大事记垂直时间轴与自动识别站内已收录档案的关联人物内链）。
   - 移动端自适应：右侧 Infobox 收纳至正文上方（默认折叠），目录转为右下角悬浮抽屉按钮。

## 二、新增人物档案标准模板

在 `src/content/biographies/` 下新建 `<slug>.md`，遵循以下 Frontmatter 与固定 6 节二级标题结构：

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
# avatar: "/avatars/custom.webp" # 可选本地头像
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

## 人物速览
（300字内讲清核心成就与历史地位）

## 原生起点与早年经历

## 关键转折与代表成就
（按时间拆解 2-4 个决定性事件，统一采用「背景困境 → 关键决策 → 结果与影响」结构）

## 核心方法论与思想体系
（提炼可复用的思维模型或行事原则，仅引用有明确出处的原话）

## 失误、争议与局限性
（客观记录败笔、争议事件及时代局限，拒绝造神）

## 延伸阅读与公开资料
```

## 三、常用命令与 GitHub Pages 部署

站点已预配置 GitHub Pages 子路径适配（`site: 'https://wy-data-30.github.io'`，`base: '/renwuzhi'`），全站路由与静态资源统一经 `src/utils/paths.ts` 中的 `withBase(path)` 生成，并通过 `.github/workflows/deploy.yml` 在推送到 `main` 分支时自动构建发布（在 GitHub 仓库 `Settings -> Pages -> Build and deployment` 中将 `Source` 设为 **GitHub Actions** 即可）。

```bash
# 本地开发预览（访问 http://localhost:4321/renwuzhi/）
npm run dev

# 生产环境纯静态构建（输出至 dist/）
npm run build

# 预览静态构建产物（访问 http://localhost:4321/renwuzhi/）
npm run preview
```
