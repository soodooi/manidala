// ManiDala Best Practice Worker - 统一的多服务 API 测试

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === "/health") {
      return new Response(JSON.stringify({ success: true, service: "manidala-best-practice" }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    // 返回简单的测试页面
    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>ManiDala Best Practice</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-900 min-h-screen p-8">
  <div class="max-w-4xl mx-auto">
    <div class="bg-gray-800 rounded-lg p-6 mb-6">
      <h1 class="text-2xl font-bold text-white">ManiDala Best Practice</h1>
      <p class="text-gray-400">统一的多服务 API 测试平台</p>
    </div>
    <div class="bg-gray-800 rounded-lg p-6">
      <h2 class="text-lg font-semibold text-white mb-4">可用 API 端点</h2>
      <ul class="space-y-2 text-gray-300">
        <li><code class="bg-gray-700 px-2 py-1 rounded">GET /api/sds/products</code> - SDS 产品列表</li>
        <li><code class="bg-gray-700 px-2 py-1 rounded">GET /api/shoplazza/products</code> - Shoplazza 产品列表</li>
        <li><code class="bg-gray-700 px-2 py-1 rounded">GET /api/status</code> - 配置状态检查</li>
        <li><code class="bg-gray-700 px-2 py-1 rounded">GET /health</code> - 健康检查</li>
      </ul>
    </div>
  </div>
</body>
</html>`;

    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  }
};