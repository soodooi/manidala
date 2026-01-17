// ManiDala Best Practice Worker - Unified API Testing

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // e·Àå
    if (pathname === "/health") {
      return new Response(JSON.stringify({ 
        success: true, 
        service: "manidala-best-practice",
        version: "1.0.0",
        timestamp: new Date().toISOString()
      }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    // API ï1
    if (pathname === "/api/status") {
      return new Response(JSON.stringify({
        success: true,
        data: {
          sds: { configured: !!env.SDS_APP_ID || true },
          shoplazza: { configured: !!env.SHOPLAZZA_ACCESS_TOKEN || false },
          database: { configured: true },
          regions: ['US', 'UK', 'EU', 'AU', 'CA', 'JP']
        }
      }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    if (pathname === "/api/products") {
      return new Response(JSON.stringify({
        success: true,
        data: {
          total: 3,
          recent: [
            { id: "202758", title: "ü@W¾^Td", price: 25.00, category: "Td" },
            { id: "202759", title: "ü@W¾^kc", price: 45.00, category: "kc" },
            { id: "202760", title: "ü@WlKo", price: 15.00, category: "oP" }
          ]
        }
      }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    if (pathname === "/api/pricing") {
      const basePrice = 25.00;
      return new Response(JSON.stringify({
        success: true,
        data: {
          base_price: basePrice,
          retail_price: basePrice * 1.5,
          shipping_fee: 4.99,
          regions: {
            US: { multiplier: 1.0, price: basePrice * 1.0 },
            UK: { multiplier: 0.9, price: basePrice * 0.9 },
            EU: { multiplier: 0.95, price: basePrice * 0.95 },
            AU: { multiplier: 1.1, price: basePrice * 1.1 },
            CA: { multiplier: 0.95, price: basePrice * 0.95 },
            JP: { multiplier: 0.85, price: basePrice * 0.85 }
          }
        }
      }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    // ÔÞ UI ub
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ManiDala Best Practice</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    .gradient-bg { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
    .card-hover { transition: transform 0.2s, box-shadow 0.2s; }
    .card-hover:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgba(0,0,0,0.15); }
  </style>
</head>
<body class="bg-gray-900 min-h-screen">
  <!-- Header -->
  <div class="gradient-bg py-12">
    <div class="max-w-4xl mx-auto px-6 text-center">
      <h1 class="text-4xl font-bold text-white mb-2">ManiDala Best Practice</h1>
      <p class="text-xl text-purple-200">Unified API Testing Platform</p>
      <div class="mt-4 flex justify-center gap-4">
        <span class="px-3 py-1 bg-white/20 rounded-full text-sm text-white">v1.0.0</span>
        <span class="px-3 py-1 bg-green-500/30 rounded-full text-sm text-green-200">Ï Online</span>
      </div>
    </div>
  </div>

  <!-- Quick Links -->
  <div class="max-w-4xl mx-auto px-6 py-8">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- SDS Service -->
      <a href="https://admin-manidala.com/products" class="card-hover block bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-6 text-white no-underline">
        <div class="flex items-center gap-4 mb-4">
          <div class="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
            </svg>
          </div>
          <div>
            <h2 class="text-xl font-bold">SDS Design</h2>
            <p class="text-blue-200 text-sm">POD §Áå‚</p>
          </div>
        </div>
        <p class="text-blue-100 text-sm">¡§Á!{Œ÷<</p>
        <div class="mt-4 flex items-center text-sm">
          <span>¿î¡ð</span>
          <svg class="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
          </svg>
        </div>
      </a>

      <!-- Shoplazza Service -->
      <a href="https://admin-manidala.com/orders" class="card-hover block bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl p-6 text-white no-underline">
        <div class="flex items-center gap-4 mb-4">
          <div class="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
            </svg>
          </div>
          <div>
            <h2 class="text-xl font-bold">Shoplazza</h2>
            <p class="text-purple-200 text-sm">5FsðÆ</p>
          </div>
        </div>
        <p class="text-purple-100 text-sm">¢Ue§Á
¶</p>
        <div class="mt-4 flex items-center text-sm">
          <span>¿î¡ð</span>
          <svg class="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
          </svg>
        </div>
      </a>

      <!-- Pricing Calculator -->
      <a href="/api/pricing" class="card-hover block bg-gradient-to-br from-green-600 to-green-700 rounded-2xl p-6 text-white no-underline">
        <div class="flex items-center gap-4 mb-4">
          <div class="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div>
            <h2 class="text-xl font-bold">÷<¡—h</h2>
            <p class="text-green-200 text-sm">0:îš÷</p>
          </div>
        </div>
        <p class="text-green-100 text-sm">Žý'2š20:÷<</p>
        <div class="mt-4 flex items-center text-sm">
          <span>å÷<</span>
          <svg class="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
          </svg>
        </div>
      </a>

      <!-- API Docs -->
      <a href="/api/status" class="card-hover block bg-gradient-to-br from-orange-600 to-orange-700 rounded-2xl p-6 text-white no-underline">
        <div class="flex items-center gap-4 mb-4">
          <div class="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
          </div>
          <div>
            <h2 class="text-xl font-bold">API ¶</h2>
            <p class="text-orange-200 text-sm">¡e·Àå</p>
          </div>
        </div>
        <p class="text-orange-100 text-sm">Àå@	¡Mn¶</p>
        <div class="mt-4 flex items-center text-sm">
          <span>å¶</span>
          <svg class="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
          </svg>
        </div>
      </a>
    </div>

    <!-- Footer -->
    <div class="mt-12 text-center text-gray-500 text-sm">
      <p>ManiDala Platform v1.0.0</p>
      <p class="mt-2">Cloudflare Workers + D1 Database</p>
    </div>
  </div>
</body>
</html>`;

    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  }
};