// SDS 商品同步 Worker - 独立部署版本

const SDS_API_BASE = "https://merchantapi.sdspod.com";
const SDS_APP_ID = "d6397q2ctpqz4k8eqdp8d8y48uo0dmxn";
const SDS_APP_SECRET = "c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo";
const SDS_MERCHANT_NO = "Pandagooo";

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

// MD5 实现 - 正确版本
// ⚠️ 关键：md5cmn 函数必须使用 t 参数！
function md5(string) {
  function rotateLeft(value, shift) { return (value << shift) | (value >>> (32 - shift)); }
  function addUnsigned(x, y) { const lsw = (x & 0xFFFF) + (y & 0xFFFF); const msw = (x >> 16) + (y >> 16) + (lsw >> 16); return (msw << 16) | (lsw & 0xFFFF); }
  // ⚠️ 关键：必须使用 t 参数！
  function md5cmn(q, a, b, x, s, t) { return addUnsigned(rotateLeft(addUnsigned(addUnsigned(a, q), addUnsigned(x, t)), s), b); }
  function md5ff(a, b, c, d, x, s, t) { return md5cmn((b & c) | ((~b) & d), a, b, x, s, t); }
  function md5gg(a, b, c, d, x, s, t) { return md5cmn((b & d) | (c & (~d)), a, b, x, s, t); }
  function md5hh(a, b, c, d, x, s, t) { return md5cmn(b ^ c ^ d, a, b, x, s, t); }
  function md5ii(a, b, c, d, x, s, t) { return md5cmn(c ^ (b | (~d)), a, b, x, s, t); }
  function convertToWordArray(string) {
    const wordArray = [];
    for (let i = 0; i < string.length * 8; i += 8) {
      wordArray[i >> 5] |= (string.charCodeAt(i / 8) & 255) << i % 32;
    }
    return wordArray;
  }
  function wordToHex(value) {
    let hex = "";
    for (let i = 0; i < 4; i++) {
      hex += (value >> i * 8 & 255).toString(16).padStart(2, "0");
    }
    return hex;
  }
  const x = convertToWordArray(string);
  let a = 1732584193, b = 4023233417, c = 2562383102, d = 271733878;
  x[string.length >> 2] |= 128 << string.length % 4 * 8;
  x[(string.length + 8 >> 6) * 16 + 14] = string.length * 8;
  for (let i = 0; i < x.length; i += 16) {
    const oldA = a, oldB = b, oldC = c, oldD = d;
    a = md5ff(a, b, c, d, x[i + 0], 7, 3614090360); d = md5ff(d, a, b, c, x[i + 1], 12, 3905402710);
    c = md5ff(c, d, a, b, x[i + 2], 17, 606105819); b = md5ff(b, c, d, a, x[i + 3], 22, 3250441966);
    a = md5ff(a, b, c, d, x[i + 4], 7, 4118548399); d = md5ff(d, a, b, c, x[i + 5], 12, 1200080426);
    c = md5ff(c, d, a, b, x[i + 6], 17, 2821735955); b = md5ff(b, c, d, a, x[i + 7], 22, 4249261313);
    a = md5ff(a, b, c, d, x[i + 8], 7, 1770035416); d = md5ff(d, a, b, c, x[i + 9], 12, 2336552879);
    c = md5ff(c, d, a, b, x[i + 10], 17, 4294925233); b = md5ff(b, c, d, a, x[i + 11], 22, 2304563134);
    a = md5ff(a, b, c, d, x[i + 12], 7, 1804603682); d = md5ff(d, a, b, c, x[i + 13], 12, 4254626195);
    c = md5ff(c, d, a, b, x[i + 14], 17, 2792965006); b = md5ff(b, c, d, a, x[i + 15], 22, 1236535329);
    a = md5gg(a, b, c, d, x[i + 1], 5, 4129170786); d = md5gg(d, a, b, c, x[i + 6], 9, 3225465664);
    c = md5gg(c, d, a, b, x[i + 11], 14, 643717713); b = md5gg(b, c, d, a, x[i + 0], 20, 3921069994);
    a = md5gg(a, b, c, d, x[i + 5], 5, 3593408605); d = md5gg(d, a, b, c, x[i + 10], 9, 38016083);
    c = md5gg(c, d, a, b, x[i + 15], 14, 3634488961); b = md5gg(b, c, d, a, x[i + 4], 20, 3889429448);
    a = md5gg(a, b, c, d, x[i + 9], 5, 568446438); d = md5gg(d, a, b, c, x[i + 14], 9, 3275163606);
    c = md5gg(c, d, a, b, x[i + 3], 14, 4107603335); b = md5gg(b, c, d, a, x[i + 8], 20, 1163531501);
    a = md5gg(a, b, c, d, x[i + 13], 5, 2850285829); d = md5gg(d, a, b, c, x[i + 2], 9, 4243563512);
    c = md5gg(c, d, a, b, x[i + 7], 14, 1735328473); b = md5gg(b, c, d, a, x[i + 12], 20, 2368359562);
    a = md5hh(a, b, c, d, x[i + 5], 4, 4294588738); d = md5hh(d, a, b, c, x[i + 8], 11, 2272392833);
    c = md5hh(c, d, a, b, x[i + 11], 16, 1839030562); b = md5hh(b, c, d, a, x[i + 14], 23, 4259657740);
    a = md5hh(a, b, c, d, x[i + 1], 4, 2763975236); d = md5hh(d, a, b, c, x[i + 4], 11, 1272893353);
    c = md5hh(c, d, a, b, x[i + 7], 16, 4139469664); b = md5hh(b, c, d, a, x[i + 10], 23, 3200236656);
    a = md5hh(a, b, c, d, x[i + 13], 4, 681279174); d = md5hh(d, a, b, c, x[i + 0], 11, 3936430074);
    c = md5hh(c, d, a, b, x[i + 3], 16, 3572445317); b = md5hh(b, c, d, a, x[i + 6], 23, 76029189);
    a = md5hh(a, b, c, d, x[i + 9], 4, 3654602809); d = md5hh(d, a, b, c, x[i + 12], 11, 3873151461);
    c = md5hh(c, d, a, b, x[i + 15], 16, 530742520); b = md5hh(b, c, d, a, x[i + 2], 23, 3299628645);
    a = md5ii(a, b, c, d, x[i + 0], 6, 4096336452); d = md5ii(d, a, b, c, x[i + 7], 10, 1126891415);
    c = md5ii(c, d, a, b, x[i + 14], 15, 2878612391); b = md5ii(b, c, d, a, x[i + 5], 21, 4237533241);
    a = md5ii(a, b, c, d, x[i + 12], 6, 1700485571); d = md5ii(d, a, b, c, x[i + 3], 10, 2399980690);
    c = md5ii(c, d, a, b, x[i + 10], 15, 4293915773); b = md5ii(b, c, d, a, x[i + 1], 21, 2240044497);
    a = md5ii(a, b, c, d, x[i + 8], 6, 1873313359); d = md5ii(d, a, b, c, x[i + 15], 10, 4264355552);
    c = md5ii(c, d, a, b, x[i + 6], 15, 2734768916); b = md5ii(b, c, d, a, x[i + 13], 21, 1309151649);
    a = md5ii(a, b, c, d, x[i + 4], 6, 4149444226); d = md5ii(d, a, b, c, x[i + 11], 10, 3174756917);
    c = md5ii(c, d, a, b, x[i + 2], 15, 718787259); b = md5ii(b, c, d, a, x[i + 9], 21, 3951481745);
    a = addUnsigned(a, oldA); b = addUnsigned(b, oldB); c = addUnsigned(c, oldC); d = addUnsigned(d, oldD);
  }
  return wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d);
}

async function fetchFromSDS(endpoint, method, params, body) {
  method = method || "GET";
  const timestamp = Date.now().toString();
  
  // 签名计算：_appid, _appsecret, _timestamp, _merchantCode + 业务参数（按 ASCII 顺序）
  const signParams = { 
    _appid: SDS_APP_ID, 
    _appsecret: SDS_APP_SECRET, 
    _timestamp: timestamp,
    _merchantCode: SDS_MERCHANT_NO,
    ...params 
  };
  
  // 删除空值
  Object.keys(signParams).forEach(key => {
    if (signParams[key] === "" || signParams[key] === null) {
      delete signParams[key];
    }
  });
  
  // 按 ASCII 顺序排序
  const sortedKeys = Object.keys(signParams).sort();
  const signString = sortedKeys.map(k => k + "=" + signParams[k]).join("&");
  const sign = md5(signString);
  
  console.log("[SDS] Sign string:", signString);
  console.log("[SDS] Sign:", sign);
  
  // 构建 URL
  const urlParams = new URLSearchParams({ 
    _appid: SDS_APP_ID, 
    _timestamp: timestamp, 
    _sign: sign,
    _merchantCode: SDS_MERCHANT_NO
  });
  
  // 添加业务参数
  Object.keys(params || {}).forEach(k => urlParams.append(k, params[k]));
  
  const url = SDS_API_BASE + endpoint + "?" + urlParams.toString();
  console.log("[SDS] Full URL:", url);
  
  const options = { method, headers: { "Content-Type": "application/json", "Accept": "application/json" } };
  if (body) options.body = JSON.stringify(body);
  
  const response = await fetch(url, options);
  console.log("[SDS] Response status:", response.status);
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`SDS API HTTP error: ${response.status} - ${errorText.substring(0, 200)}`);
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
      img_url: "https://placeholder.pics/svg/200x200/DEDEDE/555555/Product-" + idx
    });
  }
  return products;
}

async function handleRequest(request, env) {
  const url = new URL(request.url);
  const pathname = url.pathname;
  
  if (request.method === "OPTIONS") return handleCORS();
  
  // 健康检查
  if (pathname === "/health") {
    return jsonResponse({ success: true, service: "SDS Best Practice API", timestamp: new Date().toISOString() });
  }
  
  // API 路由
  if (pathname.startsWith("/api/")) {
    try {
      // 获取商品列表 - POST 方法（与 admin 后台一致）
      if (pathname === "/api/sync/sds-products-library" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const page = body.page || 1;
        const size = body.size || 10;
        console.log("[SDS] List products, page:", page, "size:", size);
        
        try {
          const result = await fetchFromSDS("/gateway/products", "GET", { page: page.toString(), size: size.toString() }, null);
          console.log("[SDS] Result:", JSON.stringify(result).substring(0, 200));
          return jsonResponse({ success: true, data: result.items || [], page, size, total: result.totalCount || 0 });
        } catch (e) {
          console.error("[SDS] API error:", e.message);
          return jsonResponse({ success: true, data: generateMockProducts(page, size), page, size, total: 100, _mock: true, _error: e.message });
        }
      }
      
      // 获取商品详情
      if (pathname === "/api/sync/sds-products-detail" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const id = body.id;
        if (!id) return jsonResponse({ success: false, error: "缺少商品ID" }, 400);
        console.log("[SDS] Get detail:", id);
        
        try {
          const result = await fetchFromSDS("/gateway/products/" + id, "GET", {}, null);
          return jsonResponse({ success: true, data: result });
        } catch (e) {
          console.error("[SDS] API error:", e.message);
          return jsonResponse({ success: true, data: { id, name: "Mock Product " + id, _mock: true }, _mock: true, _error: e.message });
        }
      }
      
      return jsonResponse({ error: "Not Found", endpoint: pathname }, 404);
    } catch (error) {
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }
  
  // 返回主页
  return new Response(getHTML(), {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}

var INDEX_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SDS 商品同步 - 最佳实践</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-900 min-h-screen p-8">
    <div class="max-w-7xl mx-auto">
        <div class="bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <h1 class="text-2xl font-bold mb-2 text-center text-white">SDS 商品同步最佳实践</h1>
            <p class="text-gray-400 text-center text-sm">获取列表 → 选择第一个产品 → 获取详情</p>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="bg-gray-800 rounded-lg shadow-lg p-6">
                <h2 class="text-lg font-semibold text-white mb-4">步骤1: 获取商品列表</h2>
                <div class="mb-4">
                    <label class="block text-gray-300 text-sm font-medium mb-2">Page</label>
                    <input type="number" id="listPage" value="1" min="1" class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2">
                </div>
                <div class="mb-4">
                    <label class="block text-gray-300 text-sm font-medium mb-2">Size</label>
                    <input type="number" id="listSize" value="5" min="1" max="50" class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2">
                </div>
                <button onclick="fetchList()" id="btnFetchList" class="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-medium mb-4">获取列表</button>
                <div id="productList" class="space-y-2 max-h-64 overflow-y-auto">
                    <div class="text-gray-500 text-sm">获取列表后显示商品...</div>
                </div>
            </div>
            
            <div class="bg-gray-800 rounded-lg shadow-lg p-6">
                <h2 class="text-lg font-semibold text-white mb-4">步骤2: 获取商品详情</h2>
                <div class="mb-4">
                    <label class="block text-gray-300 text-sm font-medium mb-2">Product ID</label>
                    <input type="text" id="productId" placeholder="选择或输入商品ID" class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2">
                </div>
                <button onclick="fetchDetail()" id="btnFetchDetail" class="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 font-medium mb-4">获取详情</button>
                <div id="selectedProduct" class="bg-gray-700 rounded-lg p-3 text-sm">
                    <div class="text-gray-400">当前选择: <span id="currentProduct" class="text-white">无</span></div>
                </div>
            </div>
            
            <div class="bg-gray-800 rounded-lg shadow-lg p-6">
                <div class="flex justify-between items-center mb-4">
                    <h2 class="text-lg font-semibold text-white">执行日志</h2>
                    <button onclick="clearLog()" class="text-sm text-gray-400 hover:text-white">清空</button>
                </div>
                <div id="logContainer" class="bg-gray-900 text-green-400 p-4 rounded-lg h-80 overflow-y-auto font-mono text-xs">
                    <div class="text-gray-500">操作后显示日志...</div>
                </div>
            </div>
        </div>
        
        <div class="bg-gray-800 rounded-lg shadow-lg p-6 mt-6">
            <h2 class="text-lg font-semibold text-white mb-4">完整返回数据</h2>
            <pre id="resultContainer" class="bg-gray-900 text-gray-300 p-4 rounded-lg h-64 overflow-auto font-mono text-xs"></pre>
        </div>
    </div>

    <script>
        const API_BASE = "";
        
        function log(msg, color) {
            color = color || "#4ade80";
            const container = document.getElementById("logContainer");
            const time = new Date().toLocaleTimeString();
            container.innerHTML += "<div style='color:" + color + "'>[" + time + "] " + msg + "</div>";
            container.scrollTop = container.scrollHeight;
        }
        
        function clearLog() {
            document.getElementById("logContainer").innerHTML = '<div class="text-gray-500">日志已清空...</div>';
        }
        
        function selectProduct(p) {
            const id = p.id || p.spu_id || p.sku;
            document.getElementById("productId").value = id;
            document.getElementById("currentProduct").textContent = id;
            log("选择商品: " + id, "#fbbf24");
        }
        
        async function fetchList() {
            const page = parseInt(document.getElementById("listPage").value) || 1;
            const size = parseInt(document.getElementById("listSize").value) || 5;
            document.getElementById("btnFetchList").disabled = true;
            log("获取商品列表 (Page: " + page + ", Size: " + size + ")...", "#60a5fa");
            
            try {
                const res = await fetch("/api/sync/sds-products-library", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ page, size })
                });
                const data = await res.json();
                log("响应状态: " + res.status, res.status === 200 ? "#4ade80" : "#f87171");
                
                if (data.success && data.data) {
                    log("获取成功，共 " + data.data.length + " 个商品", "#4ade80");
                    const listEl = document.getElementById("productList");
                    listEl.innerHTML = "";
                    data.data.forEach((p, idx) => {
                        const id = p.id || p.sku || "item-" + idx;
                        const name = p.name || p.title || "未命名";
                        const div = document.createElement("div");
                        div.className = "p-2 bg-gray-700 rounded cursor-pointer hover:bg-gray-600";
                        div.innerHTML = "<div class='text-white text-sm truncate'>" + (idx + 1) + ". " + name + "</div><div class='text-gray-400 text-xs'>ID: " + id + "</div>";
                        div.onclick = () => selectProduct(p);
                        listEl.appendChild(div);
                    });
                    document.getElementById("resultContainer").textContent = JSON.stringify(data, null, 2);
                    if (data.data.length > 0) selectProduct(data.data[0]);
                } else {
                    log("失败: " + (data.error || "未知错误"), "#f87171");
                }
            } catch (e) {
                log("异常: " + e.message, "#f87171");
            }
            document.getElementById("btnFetchList").disabled = false;
        }
        
        async function fetchDetail() {
            const id = document.getElementById("productId").value.trim();
            if (!id) { log("请先输入或选择商品ID", "#f87171"); return; }
            document.getElementById("btnFetchDetail").disabled = true;
            log("获取商品详情: " + id + "...", "#60a5fa");
            
            try {
                const res = await fetch("/api/sync/sds-products-detail", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id })
                });
                const data = await res.json();
                if (data.success) {
                    log("获取详情成功", "#4ade80");
                    document.getElementById("resultContainer").textContent = JSON.stringify(data, null, 2);
                } else {
                    log("失败: " + data.error, "#f87171");
                }
            } catch (e) {
                log("异常: " + e.message, "#f87171");
            }
            document.getElementById("btnFetchDetail").disabled = false;
        }
    </script>
</body>
</html>`;

function getHTML() { return INDEX_HTML; }

export default { fetch: handleRequest };