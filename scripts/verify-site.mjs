#!/usr/bin/env node
/**
 * 人物志 (RenWuZhi) 通用全量校验脚本
 * 用法：
 *   node scripts/verify-site.mjs               # 校验全部 Markdown 结构、字数、站内双向链接与 dist 产物
 *   node scripts/verify-site.mjs --check-urls  # 额外联网检测所有参考来源 URL 可访问性
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const BIO_DIR = path.join(ROOT, 'src', 'content', 'biographies');
const DIST_DIR = path.join(ROOT, 'dist');
const BASE_PATH = '/renwuzhi';

const REQUIRED_H2_V2 = [
  '原生环境与成长底色',
  '早期试错与破局前夜',
  '关键转折与代表成就',
  '思维模型与处世原则',
  '失误、争议与性格局限',
  '延伸阅读与公开资料',
];

const REQUIRED_H2_V1 = [
  '人物速览',
  '原生起点与早年经历',
  '关键转折与代表成就',
  '核心方法论与思想体系',
  '失误、争议与局限性',
  '延伸阅读与公开资料',
];

// 首批奠基样板篇（steve-jobs、duan-yongping）字数高于 5000 字，仅作信息提示；其余常规篇目严格校验 3500–5000 字
const LEGACY_LONG_SLUGS = new Set(['steve-jobs', 'duan-yongping']);
const MIN_CHARS = 3500;
const MAX_CHARS = 5000;
const V2_GROWTH_MIN_CHARS = 1600;

const checkUrls = process.argv.includes('--check-urls');

function countCleanChars(body) {
  return body
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#>*`~\-\[\]\(\)]/g, '')
    .replace(/\s+/g, '').length;
}

function parseMarkdown(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    throw new Error('缺少标准 YAML Frontmatter 分隔符 (---)');
  }
  return { frontmatter: match[1], body: match[2] };
}

function extractScalar(fm, key) {
  const re = new RegExp(`^${key}:\\s*(?:"((?:\\\\.|[^"\\\\])*)"|'([^']*)'|([^\\r\\n]+))`, 'm');
  const m = fm.match(re);
  if (!m) return '';
  if (m[1] !== undefined) return m[1].replace(/\\"/g, '"');
  if (m[2] !== undefined) return m[2];
  return m[3].trim();
}

function extractListObjects(fm, sectionKey) {
  const lines = fm.split(/\r?\n/);
  const startIdx = lines.findIndex((line) => new RegExp(`^${sectionKey}:\\s*$`).test(line));
  if (startIdx === -1) return [];

  const items = [];
  let current = null;

  for (let i = startIdx + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^[a-zA-Z0-9_]+:/.test(line)) break;
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const startMatch = line.match(/^\s*-\s+([a-zA-Z0-9_]+):\s*(.*)$/);
    if (startMatch) {
      if (current) items.push(current);
      current = {};
      current[startMatch[1]] = unquote(startMatch[2]);
      continue;
    }
    const propMatch = line.match(/^\s+([a-zA-Z0-9_]+):\s*(.*)$/);
    if (propMatch && current) {
      current[propMatch[1]] = unquote(propMatch[2]);
    }
  }
  if (current) items.push(current);
  return items;
}

function unquote(val) {
  const s = val.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"');
  }
  return s;
}

function extractH2Sections(body) {
  const lines = body.split(/\r?\n/);
  const sections = [];
  let current = null;
  let inFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
    }
    const match = !inFence ? line.match(/^##\s+(.+?)\s*$/) : null;
    if (match) {
      if (current) sections.push(current);
      current = { title: match[1].trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  return sections.map((sec) => ({
    title: sec.title,
    content: sec.lines.join('\n'),
  }));
}

function matchesHeadingSpec(h2s, spec) {
  return h2s.length === spec.length && spec.every((title, idx) => h2s[idx] === title);
}

async function verifyUrl(url, retries = 2) {
  const headers = {
    'User-Agent': 'RenWuZhi-Verifier/1.0 (+https://wy-data-30.github.io/renwuzhi/)',
    Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
  };
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      let res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: controller.signal, headers });
      if (res.status === 405 || res.status === 403 || res.status === 400) {
        res = await fetch(url, { method: 'GET', redirect: 'follow', signal: controller.signal, headers });
      }
      return { ok: res.status >= 200 && res.status < 400, status: res.status };
    } catch (err) {
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
      return { ok: false, status: err.name === 'AbortError' ? 'TIMEOUT' : err.message };
    } finally {
      clearTimeout(timeout);
    }
  }
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await worker(items[idx], idx);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(workers);
  return results;
}

async function main() {
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(BIO_DIR)) {
    console.error(`❌ 找不到传记目录：${BIO_DIR}`);
    process.exit(1);
  }

  const mdFiles = fs
    .readdirSync(BIO_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort();

  const entries = [];
  const nameToSlug = new Map();

  for (const file of mdFiles) {
    const slug = file.replace(/\.md$/, '');
    const fullPath = path.join(BIO_DIR, file);
    const raw = fs.readFileSync(fullPath, 'utf8');
    let parsed;
    try {
      parsed = parseMarkdown(raw);
    } catch (e) {
      errors.push(`[${slug}] ${e.message}`);
      continue;
    }

    const name = extractScalar(parsed.frontmatter, 'name');
    const enName = extractScalar(parsed.frontmatter, 'enName');
    const oneLiner = extractScalar(parsed.frontmatter, 'oneLiner');
    const relations = extractListObjects(parsed.frontmatter, 'relations');
    const sources = extractListObjects(parsed.frontmatter, 'sources');
    const sections = extractH2Sections(parsed.body);
    const h2s = sections.map((s) => s.title);
    const charCount = countCleanChars(parsed.body);

    entries.push({ slug, file, name, enName, oneLiner, relations, sources, sections, h2s, charCount });

    if (name) nameToSlug.set(name.trim().toLowerCase(), slug);
    if (enName) {
      nameToSlug.set(enName.trim().toLowerCase(), slug);
      const primaryAlias = enName.split(/[\/（(]/)[0].trim().toLowerCase();
      if (primaryAlias) nameToSlug.set(primaryAlias, slug);
    }
  }

  console.log(`\n📚 正在校验 ${entries.length} 篇人物志档案...\n`);

  const hasDist = fs.existsSync(DIST_DIR);
  if (!hasDist) {
    errors.push('缺少 dist/ 构建目录，请先运行 npm run build');
  }

  let searchIndex = null;
  if (hasDist) {
    const searchIndexPath = path.join(DIST_DIR, 'search-index.json');
    if (!fs.existsSync(searchIndexPath)) {
      errors.push('缺少 dist/search-index.json');
    } else {
      try {
        searchIndex = JSON.parse(fs.readFileSync(searchIndexPath, 'utf8'));
      } catch (e) {
        errors.push(`dist/search-index.json 解析失败：${e.message}`);
      }
    }
  }

  const indexHtml = hasDist && fs.existsSync(path.join(DIST_DIR, 'index.html'))
    ? fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')
    : '';

  const allUrls = new Map();
  let totalInternalLinks = 0;
  let v2Count = 0;
  let v1Count = 0;
  let invalidTemplateCount = 0;

  for (const e of entries) {
    // 1. 校验 6 个固定二级标题（同时兼容 V2 新版与 V1 旧版）
    const isV2 = matchesHeadingSpec(e.h2s, REQUIRED_H2_V2);
    const isV1 = !isV2 && matchesHeadingSpec(e.h2s, REQUIRED_H2_V1);
    const templateVersion = isV2 ? 'V2' : isV1 ? 'V1' : 'INVALID';

    let growthInfo = '';
    if (isV2) {
      v2Count += 1;
      const ch1Chars = countCleanChars(e.sections[0].content);
      const ch2Chars = countCleanChars(e.sections[1].content);
      const growthChars = ch1Chars + ch2Chars;
      const growthOk = growthChars >= V2_GROWTH_MIN_CHARS;
      growthInfo = ` | 前两节:${growthChars}字(${growthOk ? '✓' : '✗'})`;
      if (!growthOk) {
        errors.push(
          `[${e.slug}] V2 成长经历前两节合计字数不足：${growthChars} 字（${REQUIRED_H2_V2[0]} ${ch1Chars} 字 + ${REQUIRED_H2_V2[1]} ${ch2Chars} 字，要求不低于 ${V2_GROWTH_MIN_CHARS} 字）`
        );
      }
    } else if (isV1) {
      v1Count += 1;
    } else {
      invalidTemplateCount += 1;
      errors.push(
        `[${e.slug}] 二级标题不符合固定 6 节规范（需匹配 V2 新版或 V1 过渡旧版）：实际为 [${e.h2s.join(' | ')}]`
      );
    }

    // 2. 校验一句话定位 <= 25 字
    if (!e.oneLiner || e.oneLiner.length > 25) {
      errors.push(`[${e.slug}] oneLiner 长度不合规范 (${e.oneLiner.length} 字，应为 1-25 字)`);
    }

    // 3. 校验正文字数区间
    const isLegacyLong = LEGACY_LONG_SLUGS.has(e.slug);
    let lengthTag = 'OK';
    if (e.charCount < MIN_CHARS) {
      errors.push(`[${e.slug}] 正文字数不足：${e.charCount} 字（要求 ${MIN_CHARS}-${MAX_CHARS} 字）`);
      lengthTag = 'TOO_SHORT';
    } else if (e.charCount > MAX_CHARS) {
      if (isLegacyLong) {
        lengthTag = 'LEGACY_LONG';
      } else {
        errors.push(`[${e.slug}] 正文字数超限：${e.charCount} 字（要求 ${MIN_CHARS}-${MAX_CHARS} 字）`);
        lengthTag = 'TOO_LONG';
      }
    }

    // 4. 校验 dist 产物与站内双向内链
    const resolvedTargets = [];
    let htmlContent = '';
    if (hasDist) {
      const pagePath = path.join(DIST_DIR, 'biographies', e.slug, 'index.html');
      if (!fs.existsSync(pagePath)) {
        errors.push(`[${e.slug}] 缺少构建页面 dist/biographies/${e.slug}/index.html`);
      } else {
        htmlContent = fs.readFileSync(pagePath, 'utf8');
      }

      if (indexHtml && !indexHtml.includes(`${BASE_PATH}/biographies/${e.slug}/`)) {
        errors.push(`[${e.slug}] 首页 dist/index.html 未包含该人物链接`);
      }

      if (Array.isArray(searchIndex) && !searchIndex.some((item) => item.slug === e.slug)) {
        errors.push(`[${e.slug}] dist/search-index.json 未收录该人物`);
      }
    }

    for (const rel of e.relations) {
      const key = (rel.name || '').trim().toLowerCase();
      const targetSlug = nameToSlug.get(key);
      if (targetSlug && targetSlug !== e.slug) {
        resolvedTargets.push(`${rel.name}→${targetSlug}`);
        totalInternalLinks += 1;
        if (htmlContent) {
          const expectedHref = `${BASE_PATH}/biographies/${targetSlug}/`;
          if (!htmlContent.includes(expectedHref)) {
            errors.push(`[${e.slug}] 关联人物「${rel.name}」未渲染站内链接 ${expectedHref}`);
          }
          const targetPage = path.join(DIST_DIR, 'biographies', targetSlug, 'index.html');
          if (!fs.existsSync(targetPage)) {
            errors.push(`[${e.slug}] 站内目标页不存在：${targetPage}`);
          }
        }
      }
    }

    // 5. 收集参考来源 URL
    if (e.sources.length === 0) {
      errors.push(`[${e.slug}] 缺少参考来源 sources`);
    }
    for (const src of e.sources) {
      try {
        const u = new URL(src.url);
        if (!['http:', 'https:'].includes(u.protocol)) {
          errors.push(`[${e.slug}] 非法协议 URL：${src.url}`);
        } else {
          if (!allUrls.has(src.url)) allUrls.set(src.url, []);
          allUrls.get(src.url).push(e.slug);
        }
      } catch {
        errors.push(`[${e.slug}] 无效 URL：${src.url}`);
      }
    }

    const linkSummary = resolvedTargets.length > 0 ? resolvedTargets.join(', ') : '无已收录关联人物';
    const templateLabel = isV2 ? 'V2' : isV1 ? 'V1待升级' : '模板异常';
    console.log(
      `  • ${e.name} (${e.slug}) | [${templateLabel}] | ${e.charCount} 字 [${lengthTag}]${growthInfo} | 6节H2:${templateVersion === 'INVALID' ? '✗' : '✓'} | 内链(${resolvedTargets.length}): ${linkSummary}`
    );
  }

  const invalidSuffix = invalidTemplateCount > 0 ? ` / 模板异常 ${invalidTemplateCount} 篇` : '';
  console.log(`\n📋 模板版本统计：V2 新版 ${v2Count} 篇 / V1 待升级 ${v1Count} 篇${invalidSuffix}（共 ${entries.length} 篇）`);
  console.log(`🔗 站内人物关联内链总数：${totalInternalLinks} 条`);
  console.log(`📑 去重外部参考来源总数：${allUrls.size} 条`);

  if (checkUrls) {
    console.log('\n🌐 正在联网核验参考来源 URL 可访问性...');
    const entriesList = [...allUrls.entries()];
    const results = await runWithConcurrency(entriesList, 6, async ([url, slugs]) => {
      const r = await verifyUrl(url);
      return { url, slugs, ...r };
    });
    for (const r of results) {
      if (r.ok) {
        console.log(`  ✓ [${r.status}] ${r.url}`);
      } else {
        // 某些官网（如 SEC / 部分新闻站点）对自动化 UA 返回 403/429，区分 404/DNS 与反爬拦截
        if (r.status === 403 || r.status === 429) {
          warnings.push(`URL 返回 ${r.status}（可能为反爬限制，请人工复核）：${r.url} (${r.slugs.join(', ')})`);
          console.log(`  ⚠ [${r.status}] ${r.url}`);
        } else {
          errors.push(`URL 无法访问 [${r.status}]：${r.url} (${r.slugs.join(', ')})`);
          console.log(`  ✗ [${r.status}] ${r.url}`);
        }
      }
    }
  }

  if (warnings.length > 0) {
    console.log('\n⚠️ 提示 / 警告：');
    for (const w of warnings) console.log(`  - ${w}`);
  }

  if (errors.length > 0) {
    console.error('\n❌ 校验未通过，发现以下错误：');
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log('\n✅ 全量校验通过，零错误！\n');
}

main().catch((err) => {
  console.error('❌ 脚本运行异常：', err);
  process.exit(1);
});
