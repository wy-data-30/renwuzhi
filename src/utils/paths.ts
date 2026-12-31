/**
 * 通用子路径拼接工具函数（基于 Astro `import.meta.env.BASE_URL`）
 * - 自动处理多余首尾斜杠，防止出现 `//` 或重复拼接 `/renwuzhi/renwuzhi`
 * - 对外部链接（http/https/mailto 等）与页内纯锚点（#section）原样返回
 */
export function withBase(path: string = '/'): string {
  const rawBase = import.meta.env.BASE_URL || '/';
  const cleanBase = rawBase === '/' ? '' : '/' + rawBase.replace(/^\/+|\/+$/g, '');

  if (!path || path === '/') {
    return cleanBase ? `${cleanBase}/` : '/';
  }

  // 外部协议链接、协议相对链接或页内锚点直接放行
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) {
    return path;
  }

  // 保留查询参数与 hash
  const match = path.match(/^([^?#]*)(.*)$/);
  const pathname = match ? match[1] : path;
  const suffix = match ? match[2] : '';

  // 若已包含 base 前缀则仅清理多余斜杠
  if (cleanBase && (pathname === cleanBase || pathname.startsWith(`${cleanBase}/`))) {
    return pathname.replace(/\/{2,}/g, '/') + suffix;
  }

  const cleanPath = pathname.replace(/^\/+/, '');
  if (!cleanPath) {
    return (cleanBase ? `${cleanBase}/` : '/') + suffix;
  }

  return `${cleanBase}/${cleanPath}`.replace(/\/{2,}/g, '/') + suffix;
}
