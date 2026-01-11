// Cloudflare Pages Functions - SPA 路由处理
export function onRequest(context) {
  const { request, next, rewrite } = context;
  const url = new URL(request.url);

  // 排除静态资源
  const path = url.pathname;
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

  // API 请求直接转发到 Worker
  if (path.startsWith('/api/')) {
    const apiUrl = `https://manidala-admin.soodooi2018.workers.dev${path}${url.search}`;
    return fetch(apiUrl, {
      method: request.method,
      headers: request.headers,
      body: request.body,
    });
  }

  // SPA 路由重写到 index.html
  return rewrite('/index.html');
}
