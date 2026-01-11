// Cloudflare Pages Functions - SPA 路由处理
export function onRequest(context) {
  const { request, next, rewrite } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  // 排除静态资源
  if (
    path.startsWith('/assets/') ||
    path.startsWith('/images/') ||
    path.endsWith('.ico') ||
    path.endsWith('.png') ||
    path.endsWith('.jpg') ||
    path.endsWith('.svg') ||
    path.endsWith('.css') ||
    path.endsWith('.js')
  ) {
    return next();
  }

  // SPA 路由重写到 index.html
  return rewrite('/index.html');
}
