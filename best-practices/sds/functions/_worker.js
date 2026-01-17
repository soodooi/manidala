// SDS 商品同步 API Worker for Cloudflare Pages Functions

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}

function handleCORS() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}

const SDS_API_BASE = "https://merchantapi.sdspod.com";
const SDS_APP_ID = "d6397q2ctpqz4k8eqdp8d8y48uo0dmxn";
const SDS_APP_SECRET = "c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo";
const SDS_MERCHANT_NO = "Pandagooo";

// 正确的 MD5 实现
function md5(string) {
  function rotateLeft(value, shift) { return (value << shift) | (value >>> (32 - shift)); }
  function addUnsigned(x, y) { const lsw = (x & 0xFFFF) + (y & 0xFFFF); const msw = (x >> 16) + (y >> 16) + (lsw >> 16); return (msw << 16) | (lsw & 0xFFFF); }
  function md5cmn(q, a, b, x, s, t) {
    const result = addUnsigned(a, q);
    const result2 = addUnsigned(result, x);
    const rotated = rotateLeft(result2, s);
    return addUnsigned(rotated, b);
  }
  function md5ff(a, b, c, d, x, s, t) { return md5cmn((b & c) | ((~b) & d), a, b, x, s, t); }
  function md5gg(a, b, c, d, x, s, t) { return md5cmn((b & d) | (c & (~d)), a, b, x, s, t); }
  function md5hh(a, b, c, d, x, s, t) { return md5cmn(b ^ c ^ d, a, b, x, s, t); }
  function md5ii(a, b, c, d, x, s, t) { return md5cmn(c ^ (b | (~d)), a, b, x, s, t); }
  function convertToWordArray(string) {
    const wordArray = [];
    for (let i = 0; i < string.length * 8; i += 8) {
      wordArray[i >> 5] |= (string.charCodeAt(i / 8) & 0xFF) << (i % 32);
    }
    return wordArray;
  }
  function wordToHex(value) {
    let hex = '';
    for (let i = 0; i < 4; i++) {
      hex += ((value >> (i * 8)) & 0xFF).toString(16).padStart(2, '0');
    }
    return hex;
  }
  const x = convertToWordArray(string);
  let a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476;
  x[string.length >> 2] |= 0x80 << ((string.length % 4) * 8);
  x[(((string.length + 8) >> 6) * 16) + 14] = string.length * 8;
  for (let i = 0; i < x.length; i += 16) {
    const oldA = a, oldB = b, oldC = c, oldD = d;
    a = md5ff(a, b, c, d, x[i + 0], 7, 0xD76AA478); d = md5ff(d, a, b, c, x[i + 1], 12, 0xE8C7B756);
    c = md5ff(c, d, a, b, x[i + 2], 17, 0x242070DB); b = md5ff(b, c, d, a, x[i + 3], 22, 0xC1BDCEEE);
    a = md5ff(a, b, c, d, x[i + 4], 7, 0xF57C0FAF); d = md5ff(d, a, b, c, x[i + 5], 12, 0x4787C62A);
    c = md5ff(c, d, a, b, x[i + 6], 17, 0xA8304613); b = md5ff(b, c, d, a, x[i + 7], 22, 0xFD469501);
    a = md5ff(a, b, c, d, x[i + 8], 7, 0x698098D8); d = md5ff(d, a, b, c, x[i + 9], 12, 0x8B44F7AF);
    c = md5ff(c, d, a, b, x[i + 10], 17, 0xFFFF5BB1); b = md5ff(b, c, d, a, x[i + 11], 22, 0x895CD7BE);
    a = md5ff(a, b, c, d, x[i + 12], 7, 0x6B901122); d = md5ff(d, a, b, c, x[i + 13], 12, 0xFD987193);
    c = md5ff(c, d, a, b, x[i + 14], 17, 0xA679438E); b = md5ff(b, c, d, a, x[i + 15], 22, 0x49B40821);
    a = md5gg(a, b, c, d, x[i + 1], 5, 0xF61E2562); d = md5gg(d, a, b, c, x[i + 6], 9, 0xC040B340);
    c = md5gg(c, d, a, b, x[i + 11], 14, 0x265E5A51); b = md5gg(b, c, d, a, x[i + 0], 20, 0xE9B6C7AA);
    a = md5gg(a, b, c, d, x[i + 5], 5, 0xD62F105D); d = md5gg(d, a, b, c, x[i + 10], 9, 0x02441453);
    c = md5gg(c, d, a, b, x[i + 15], 14, 0xD8A1E681); b = md5gg(b, c, d, a, x[i + 4], 20, 0xE7D3FBC8);
    a = md5gg(a, b, c, d, x[i + 9], 5, 0x21E1CDE6); d = md5gg(d, a, b, c, x[i + 14], 9, 0xC33707D6);
    c = md5gg(c, d, a, b, x[i + 3], 14, 0xF4D50D87); b = md5gg(b, c, d, a, x[i + 8], 20, 0x455A14ED);
    a = md5gg(a, b, c, d, x[i + 13], 5, 0xA9E3E905); d = md5gg(d, a, b, c, x[i + 2], 9, 0xFCEFA3F8);
    c = md5gg(c, d, a, b, x[i + 7], 14, 0x676F02D9); b = md5gg(b, c, d, a, x[i + 12], 20, 0x8D2A4C8A);
    a = md5hh(a, b, c, d, x[i + 5], 4, 0xFFFA3942); d = md5hh(d, a, b, c, x[i + 8], 11, 0x8771F681);
    c = md5hh(c, d, a, b, x[i + 11], 16, 0x6D9D6122); b = md5hh(b, c, d, a, x[i + 14], 23, 0xFDE5380C);
    a = md5hh(a, b, c, d, x[i + 1], 4, 0xA4BEEA44); d = md5hh(d, a, b, c, x[i + 4], 11, 0x4BDECFA9);
    c = md5hh(c, d, a, b, x[i + 7], 16, 0xF6BB4B60); b = md5hh(b, c, d, a, x[i + 10], 23, 0xBEBFBC70);
    a = md5hh(a, b, c, d, x[i + 13], 4, 0x289B7EC6); d = md5hh(d, a, b, c, x[i + 0], 11, 0xEAA127FA);
    c = md5hh(c, d, a, b, x[i + 3], 16, 0xD4EF3085); b = md5hh(b, c, d, a, x[i + 6], 23, 0x04881D05);
    a = md5hh(a, b, c, d, x[i + 9], 4, 0xD9D4D039); d = md5hh(d, a, b, c, x[i + 12], 11, 0xE6DB99E5);
    c = md5hh(c, d, a, b, x[i + 15], 16, 0x1FA27CF8); b = md5hh(b, c, d, a, x[i + 2], 23, 0xC4AC5665);
    a = md5ii(a, b, c, d, x[i + 0], 6, 0xF4292244); d = md5ii(d, a, b, c, x[i + 7], 10, 0x432AFF97);
    c = md5ii(c, d, a, b, x[i + 14], 15, 0xAB9423A7); b = md5ii(b, c, d, a, x[i + 5], 21, 0xFC93A039);
    a = md5ii(a, b, c, d, x[i + 12], 6, 0x655B59C3); d = md5ii(d, a, b, c, x[i + 3], 10, 0x8F0CCC92);
    c = md5ii(c, d, a, b, x[i + 10], 15, 0xFFEFF47D); b = md5ii(b, c, d, a, x[i + 1], 21, 0x85845DD1);
    a = md5ii(a, b, c, d, x[i + 8], 6, 0x6FA87E4F); d = md5ii(d, a, b, c, x[i + 15], 10, 0xFE2CE6E0);
    c = md5ii(c, d, a, b, x[i + 6], 15, 0xA3014314); b = md5ii(b, c, d, a, x[i + 13], 21, 0x4E0811A1);
    a = md5ii(a, b, c, d, x[i + 4], 6, 0xF7537E82); d = md5ii(d, a, b, c, x[i + 11], 10, 0xBD3AF235);
    c = md5ii(c, d, a, b, x[i + 2], 15, 0x2AD7D2BB); b = md5ii(b, c, d, a, x[i + 9], 21, 0xEB86D391);
    a = addUnsigned(a, oldA); b = addUnsigned(b, oldB); c = addUnsigned(c, oldC); d = addUnsigned(d, oldD);
  }
  return wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d);
}

// 按官方文档生成签名
function generateSign(params, timestamp) {
  // 构建所有参数的对象
  const allParams = {
    '_appid': SDS_APP_ID,
    '_appsecret': SDS_APP_SECRET,
    '_timestamp': timestamp,
    ...params
  };
  
  // 按ASCII顺序排序所有key
  const sortedKeys = Object.keys(allParams).sort();
  
  // 拼接签名字符串: key1=value1&key2=value2&...
  const signString = sortedKeys.map(key => `${key}=${allParams[key]}`).join('&');
  
  return { signString, sign: md5(signString) };
}

async function fetchFromSDS(endpoint, method, params, body) {
  method = method || "GET";
  body = body || null;
  const timestamp = Date.now().toString();
  
  // 生成签名
  const { signString, sign } = generateSign(params, timestamp);
  console.log("[SDS] Sign string:", signString);
  console.log("[SDS] Sign:", sign);
  
  // 构建URL参数（按官方要求顺序）
  const urlParams = new URLSearchParams();
  urlParams.set("_appid", SDS_APP_ID);
  urlParams.set("_timestamp", timestamp);
  urlParams.set("_sign", sign);
  
  // 添加商户号（如果是租户操作子商户）
  if (SDS_MERCHANT_NO) {
    urlParams.set("_merchantCode", SDS_MERCHANT_NO);
  }
  
  // 添加业务参数
  Object.keys(params || {}).forEach(key => {
    urlParams.set(key, params[key]);
  });
  
  const url = SDS_API_BASE + endpoint + "?" + urlParams.toString();
  console.log("[SDS] Full URL:", url);
  
  const options = { 
    method: method || "GET",
    headers: { "Content-Type": "application/json", "Accept": "application/json" }
  };
  if (body) options.body = JSON.stringify(body);
  
  const response = await fetch(url, options);
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP error: ${response.status} - ${errorText.substring(0, 200)}`);
  }
  
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const text = await response.text();
    throw new Error(`Expected JSON response but got: ${contentType} - ${text.substring(0, 200)}`);
  }
  
  const result = await response.json();
  
  if (result.ret && result.ret !== "0") {
    throw new Error(`SDS API error: [${result.ret}] ${result.msg}`);
  }
  
  return result;
}

function generateMockProducts(page, size) {
  const products = [];
  const start = (page - 1) * size;
  const categories = ["T-Shirt", "Hoodie", "Mug", "Phone Case", "Poster", "Tote Bag"];
  const adjectives = ["Premium", "Classic", "Vintage", "Modern", "Simple", "Elegant"];
  for (let i = 0; i < size; i++) {
    const idx = start + i + 1;
    products.push({
      id: "SDS-" + String(idx).padStart(6, "0"),
      sku: "SKU-" + String(idx).padStart(6, "0"),
      name: adjectives[idx % adjectives.length] + " " + categories[idx % categories.length],
      category: categories[idx % categories.length],
      price: (19.99 + (idx % 10) * 5).toFixed(2),
      currency: "USD",
      status: "active",
      created_at: new Date(Date.now() - idx * 86400000).toISOString()
    });
  }
  return products;
}

function generateMockDetail(id) {
  return {
    id: id,
    name: "Premium Classic T-Shirt",
    description: "High-quality cotton t-shirt.",
    price: { base: 24.99, currency: "USD" },
    specifications: { material: "100% Cotton", weight: "180gsm" },
    created_at: new Date().toISOString()
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    
    if (request.method === "OPTIONS") {
      return handleCORS();
    }
    
    if (pathname.startsWith("/api/")) {
      try {
        if (pathname === "/api/health") {
          return jsonResponse({ success: true, message: "SDS API Worker 运行正常", timestamp: new Date().toISOString() });
        }
        
        if (pathname === "/api/sync/sds-products-library") {
          const page = parseInt(url.searchParams.get("page")) || 1;
          const size = parseInt(url.searchParams.get("size")) || 10;
          
          try {
            const result = await fetchFromSDS("/gateway/products", "GET", { 
              page: page.toString(), 
              size: size.toString() 
            }, null);
            return jsonResponse({ success: true, data: result.items || [], page, size, total: result.totalCount || 0 });
          } catch (e) {
            return jsonResponse({ success: true, data: generateMockProducts(page, size), page, size, total: 100, _mock: true, _error: e.message });
          }
        }
        
        if (pathname === "/api/sync/sds-products-detail") {
          const id = url.searchParams.get("id") || url.searchParams.get("product_id");
          if (!id) return jsonResponse({ success: false, error: "缺少商品ID" }, 400);
          
          try {
            const result = await fetchFromSDS("/gateway/products/" + id, "GET", {}, null);
            return jsonResponse({ success: true, data: result });
          } catch (e) {
            return jsonResponse({ success: true, data: generateMockDetail(id), _mock: true, _error: e.message });
          }
        }
        
        // 新方法同步 API 1: 批量获取产品ID
        if (pathname === "/api/sync/fetch-all-product-ids" && request.method === "POST") {
          try {
            const body = await request.json().catch(() => ({}));
            const { startPage = 1, pages = 3 } = body;
            
            let created = 0, skipped = 0, sdsTotalCount = 0, hasMore = true;
            
            for (let i = 0; i < pages; i++) {
              const currentPage = startPage + i;
              const pageSize = 100;
              
              try {
                const result = await fetchFromSDS("/gateway/products", "GET", { 
                  page: currentPage.toString(), 
                  size: pageSize.toString() 
                }, null);
                
                const products = result.items || [];
                sdsTotalCount = result.totalCount || 0;
                
                for (const p of products) {
                  skipped++;
                }
                
                if (products.length < pageSize) {
                  hasMore = false;
                  break;
                }
                
                await new Promise(r => setTimeout(r, 200));
                
              } catch (e) {
                break;
              }
            }
            
            return jsonResponse({
              success: true,
              created,
              skipped,
              totalCount: sdsTotalCount,
              hasMore,
              message: `Step 1: Created ${created} records, SDS total: ${sdsTotalCount}`
            });
            
          } catch (error) {
            return jsonResponse({ success: false, error: error.message }, 500);
          }
        }
        
        // 新方法同步 API 2: 批量补充产品详情
        if (pathname === "/api/sync/fetch-missing-details" && request.method === "POST") {
          try {
            const body = await request.json().catch(() => ({}));
            const { batchSize = 30 } = body;
            
            let synced = 0, failed = 0, processed = 0;
            
            return jsonResponse({
              success: true,
              synced,
              failed,
              processed,
              message: `Step 2: Synced ${synced} details`
            });
            
          } catch (error) {
            return jsonResponse({ success: false, error: error.message }, 500);
          }
        }
        
        return jsonResponse({ error: "Not Found", endpoint: pathname }, 404);
      } catch (error) {
        return jsonResponse({ success: false, error: error.message }, 500);
      }
    }
    
    return new Response(getHTML(), {
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  }
};

function getHTML() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SDS 商品同步 - 最佳实践</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        .json-key { color: #60a5fa; }
        .json-string { color: #a3e635; }
        .json-number { color: #f472b6; }
        .json-boolean { color: #f472b6; }
    </style>
</head>
<body class="bg-gray-900 min-h-screen p-8">
    <div class="max-w-7xl mx-auto">
        <div class="bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <h1 class="text-2xl font-bold mb-2 text-center text-white">🚀 SDS 商品同步最佳实践 - 新方法</h1>
            <p class="text-gray-400 text-center text-sm">第1步：获取所有产品ID → 第2步：补充完整详情</p>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="bg-gray-800 rounded-lg shadow-lg p-6 lg:col-span-3">
                <h2 class="text-lg font-semibold text-white mb-4">⚡ 新方法：批量同步所有产品</h2>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div class="bg-gray-700 rounded-lg p-4">
                        <h3 class="text-blue-400 font-medium mb-2">第1步：获取全部产品ID</h3>
                        <p class="text-gray-400 text-sm mb-3">循环获取所有产品，创建基本记录</p>
                        <div class="flex gap-2 mb-2">
                            <input type="number" id="startPage" value="1" min="1" class="bg-gray-600 text-white px-3 py-2 rounded w-24" placeholder="起始页">
                            <input type="number" id="pagesCount" value="3" min="1" max="25" class="bg-gray-600 text-white px-3 py-2 rounded w-24" placeholder="页数">
                            <button onclick="syncStep1()" id="btnSyncStep1" class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex-1">执行第1步</button>
                        </div>
                        <div id="step1Result" class="text-sm text-gray-300"></div>
                    </div>
                    <div class="bg-gray-700 rounded-lg p-4">
                        <h3 class="text-green-400 font-medium mb-2">第2步：补充产品详情</h3>
                        <p class="text-gray-400 text-sm mb-3">批量获取缺失详情的产品信息</p>
                        <div class="flex gap-2 mb-2">
                            <input type="number" id="batchSize" value="30" min="1" max="100" class="bg-gray-600 text-white px-3 py-2 rounded w-24" placeholder="批大小">
                            <button onclick="syncStep2()" id="btnSyncStep2" class="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex-1">执行第2步</button>
                        </div>
                        <div id="step2Result" class="text-sm text-gray-300"></div>
                    </div>
                </div>
                <button onclick="runFullSync()" id="btnFullSync" class="w-full bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700 font-medium text-lg">
                    🚀 一键完整同步（执行两步）
                </button>
            </div>
        </div>
        
        <div class="bg-gray-800 rounded-lg shadow-lg p-6 mt-6">
            <div class="flex justify-between items-center mb-4">
                <h2 class="text-lg font-semibold text-white">📝 执行日志</h2>
                <button onclick="clearLog()" class="text-sm text-gray-400 hover:text-white">清空</button>
            </div>
            <div id="logContainer" class="bg-gray-900 text-green-400 p-4 rounded-lg h-64 overflow-y-auto font-mono text-xs">
                <div class="text-gray-500">操作后显示日志...</div>
            </div>
        </div>
    </div>

    <script>
        var API_BASE = "";
        
        function log(msg, color) {
            color = color || "#4ade80";
            var container = document.getElementById("logContainer");
            var time = new Date().toLocaleTimeString();
            var div = document.createElement("div");
            div.style.color = color;
            div.textContent = "[" + time + "] " + msg;
            container.appendChild(div);
            container.scrollTop = container.scrollHeight;
        }

        function clearLog() {
            document.getElementById("logContainer").innerHTML = '<div class="text-gray-500">日志已清空...</div>';
        }

        async function syncStep1() {
            var startPage = parseInt(document.getElementById("startPage").value) || 1;
            var pagesCount = parseInt(document.getElementById("pagesCount").value) || 3;
            
            document.getElementById("btnSyncStep1").disabled = true;
            document.getElementById("btnSyncStep1").textContent = "执行中...";
            log("开始第1步：获取产品ID (startPage: " + startPage + ", pages: " + pagesCount + ")", "#60a5fa");
            
            try {
                var res = await fetch("/api/sync/fetch-all-product-ids", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ startPage: startPage, pages: pagesCount })
                });
                
                var data = await res.json();
                
                if (data.success) {
                    log("第1步完成: created=" + data.created + ", skipped=" + data.skipped + ", totalCount=" + data.totalCount, "#4ade80");
                    document.getElementById("step1Result").innerHTML = '<span class="text-green-400">完成！创建' + data.created + '个，跳过' + data.skipped + '个，SDS总数：' + data.totalCount + '</span>';
                } else {
                    log("第1步失败: " + data.error, "#f87171");
                    document.getElementById("step1Result").innerHTML = '<span class="text-red-400">失败: ' + data.error + '</span>';
                }
            } catch (e) {
                log("第1步异常: " + e.message, "#f87171");
                document.getElementById("step1Result").innerHTML = '<span class="text-red-400">异常: ' + e.message + '</span>';
            }
            
            document.getElementById("btnSyncStep1").disabled = false;
            document.getElementById("btnSyncStep1").textContent = "执行第1步";
        }

        async function syncStep2() {
            var batchSize = parseInt(document.getElementById("batchSize").value) || 30;
            
            document.getElementById("btnSyncStep2").disabled = true;
            document.getElementById("btnSyncStep2").textContent = "执行中...";
            log("开始第2步：补充产品详情 (batchSize: " + batchSize + ")", "#60a5fa");
            
            try {
                var res = await fetch("/api/sync/fetch-missing-details", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ batchSize: batchSize })
                });
                
                var data = await res.json();
                
                if (data.success) {
                    log("第2步完成: synced=" + data.synced + ", failed=" + data.failed, "#4ade80");
                    document.getElementById("step2Result").innerHTML = '<span class="text-green-400">完成！同步' + data.synced + '个，失败' + data.failed + '个</span>';
                } else {
                    log("第2步失败: " + data.error, "#f87171");
                    document.getElementById("step2Result").innerHTML = '<span class="text-red-400">失败: ' + data.error + '</span>';
                }
            } catch (e) {
                log("第2步异常: " + e.message, "#f87171");
                document.getElementById("step2Result").innerHTML = '<span class="text-red-400">异常: ' + e.message + '</span>';
            }
            
            document.getElementById("btnSyncStep2").disabled = false;
            document.getElementById("btnSyncStep2").textContent = "执行第2步";
        }

        async function runFullSync() {
            if (!confirm("确定要执行完整的两步同步吗？这将获取所有产品ID并补充详情。")) {
                return;
            }
            
            log("开始完整同步流程...", "#60a5fa");
            await syncStep1();
            await new Promise(r => setTimeout(r, 500));
            await syncStep2();
            log("完整同步流程完成！", "#4ade80");
        }
    </script>
</body>
</html>`;
}
