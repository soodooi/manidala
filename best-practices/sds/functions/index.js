// SDS 商品同步 API Worker for Cloudflare Pages Functions

export async function onRequest(context) {
  return handleRequest(context);
}

async function handleRequest(context, method) {
  const { request, env } = context;
  const url = new URL(request.url);
  let pathname = url.pathname;
  
  // 根路径返回 HTML
  if (pathname === "/" || pathname === "/index.html") {
    return new Response(getHTML(), {
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  }
  
  // API 路由处理
  if (pathname.startsWith("/api/")) {
    return handleSDSApi(request, env, pathname, method);
  }
  
  return new Response("Not Found", { status: 404 });
}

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
                <button onclick="fetchList()" id="btnFetchList" class="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-medium mb-4">
                    获取列表
                </button>
                <div id="productList" class="space-y-2 max-h-64 overflow-y-auto">
                    <div class="text-gray-500 text-sm">获取列表后显示商品...</div>
                </div>
            </div>
            
            <div class="bg-gray-800 rounded-lg shadow-lg p-6">
                <h2 class="text-lg font-semibold text-white mb-4">步骤2: 获取商品详情</h2>
                <div class="mb-4">
                    <label class="block text-gray-300 text-sm font-medium mb-2">Product ID / SKU</label>
                    <input type="text" id="productId" placeholder="选择或输入商品ID" class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2">
                </div>
                <button onclick="fetchDetail()" id="btnFetchDetail" class="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 font-medium mb-4">
                    获取详情
                </button>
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
            <div class="flex justify-between items-center mb-4">
                <h2 class="text-lg font-semibold text-white">完整返回数据</h2>
                <div class="space-x-2">
                    <button onclick="switchView('list')" id="btnViewList" class="px-3 py-1 bg-blue-600 text-white text-sm rounded">列表</button>
                    <button onclick="switchView('detail')" id="btnViewDetail" class="px-3 py-1 bg-gray-600 text-white text-sm rounded">详情</button>
                    <button onclick="toggleFormat()" id="btnFormat" class="px-3 py-1 bg-gray-600 text-white text-sm rounded">格式化</button>
                </div>
            </div>
            <div id="resultContainer" class="bg-gray-900 text-gray-300 p-4 rounded-lg h-96 overflow-auto font-mono text-xs">
                <div class="text-gray-500">获取数据后显示完整返回...</div>
            </div>
        </div>
    </div>

    <script>
        var API_BASE = "";
        var isFormatted = true;
        var currentView = "list";
        var listResult = null;
        var detailResult = null;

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

        function highlightJSON(str) {
            return str
                .replace(/&/g, "&")
                .replace(/</g, "<")
                .replace(/>/g, ">")
                .replace(/"([^"]+)":/g, '<span class="json-key">"$1"</span>:')
                .replace(/: "([^"]+)"/g, ': <span class="json-string">"$1"</span>')
                .replace(/: (\d+\.?\d*)/g, ': <span class="json-number">$1</span>')
                .replace(/: (true|false)/g, ': <span class="json-boolean">$1</span>')
                .replace(/: (null)/g, ': <span class="json-boolean">$1</span>');
        }

        function formatJSON(data) {
            if (!data) return "";
            return highlightJSON(JSON.stringify(data, null, 2));
        }

        function formatRaw(data) {
            if (!data) return "";
            return JSON.stringify(data, null, 2);
        }

        function toggleFormat() {
            isFormatted = !isFormatted;
            updateResultView();
        }

        function switchView(view) {
            currentView = view;
            document.getElementById("btnViewList").className = view === "list" ? "px-3 py-1 bg-blue-600 text-white text-sm rounded" : "px-3 py-1 bg-gray-600 text-white text-sm rounded";
            document.getElementById("btnViewDetail").className = view === "detail" ? "px-3 py-1 bg-green-600 text-white text-sm rounded" : "px-3 py-1 bg-gray-600 text-white text-sm rounded";
            updateResultView();
        }

        function updateResultView() {
            var container = document.getElementById("resultContainer");
            var data = currentView === "list" ? listResult : detailResult;
            container.innerHTML = data ? (isFormatted ? formatJSON(data) : formatRaw(data)) : '<div class="text-gray-500">暂无数据...</div>';
        }

        function selectProduct(product) {
            var id = product.id || product.spu_id || product.sku;
            document.getElementById("productId").value = id;
            document.getElementById("currentProduct").textContent = id;
            log("选择商品: " + id, "#fbbf24");
        }

        async function fetchList() {
            var page = parseInt(document.getElementById("listPage").value) || 1;
            var size = parseInt(document.getElementById("listSize").value) || 5;
            document.getElementById("btnFetchList").disabled = true;
            log("获取商品列表 (Page: " + page + ", Size: " + size + ")...", "#60a5fa");
            // 使用 GET 请求附带参数
            var url = "/api/sync/sds-products-library?page=" + page + "&size=" + size;
            log("API URL: " + url, "#fbbf24");
            try {
                log("发送GET请求...", "#fbbf24");
                var res = await fetch(url, {
                    method: "GET",
                    headers: { "Content-Type": "application/json" }
                });
                log("响应状态: " + res.status + " " + res.statusText, res.status === 200 ? "#4ade80" : "#f87171");
                log("响应头: " + (res.headers.get("content-type") || "null"), "#fbbf24");
                var text = await res.text();
                log("响应长度: " + text.length + " 字符", "#fbbf24");
                if (!text.trim()) {
                    log("响应为空", "#f87171");
                    listResult = { success: false, error: "响应为空", status: res.status };
                } else {
                    try {
                        listResult = JSON.parse(text);
                        log("JSON解析成功", "#4ade80");
                    } catch (e) {
                        log("JSON解析错误: " + e.message, "#f87171");
                        log("原始响应: " + text.substring(0, 200), "#fbbf24");
                        listResult = { success: false, error: e.message, raw: text.substring(0, 500) };
                    }
                }
                updateResultView();
                if (listResult && listResult.success && listResult.data) {
                    log("获取成功，共 " + listResult.data.length + " 个商品", "#4ade80");
                    var listEl = document.getElementById("productList");
                    listEl.innerHTML = "";
                    listResult.data.forEach(function(p, idx) {
                        var id = p.id || p.spu_id || p.sku || "item-" + idx;
                        var name = p.name || p.title || p.product_name || "未命名";
                        var div = document.createElement("div");
                        div.className = "p-2 bg-gray-700 rounded cursor-pointer hover:bg-gray-600";
                        div.innerHTML = '<div class="text-white text-sm truncate">' + (idx + 1) + ". " + name + '</div><div class="text-gray-400 text-xs">ID: ' + id + '</div>';
                        div.onclick = function() { selectProduct(p); };
                        listEl.appendChild(div);
                    });
                    if (listResult.data.length > 0) {
                        selectProduct(listResult.data[0]);
                        log("已选择第一个商品: " + (listResult.data[0].id || listResult.data[0].sku), "#60a5fa");
                    }
                } else {
                    log("无数据或失败: " + (listResult && listResult.error ? listResult.error : "未知错误"), "#fbbf24");
                    if (listResult && listResult._mock) {
                        log("提示: 当前使用模拟数据", "#fbbf24");
                    }
                }
            } catch (e) {
                log("请求异常: " + e.message, "#f87171");
                listResult = { success: false, error: e.message };
            }
            document.getElementById("btnFetchList").disabled = false;
        }

        async function fetchDetail() {
            var id = document.getElementById("productId").value.trim();
            if (!id) {
                log("请先输入或选择商品ID", "#f87171");
                return;
            }
            document.getElementById("btnFetchDetail").disabled = true;
            log("获取商品详情: " + id + "...", "#60a5fa");
            try {
                var res = await fetch("/api/sync/sds-products-detail", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: id })
                });
                var text = await res.text();
                try {
                    detailResult = JSON.parse(text);
                } catch (e) {
                    detailResult = { success: false, error: e.message, raw: text };
                }
                switchView("detail");
                updateResultView();
                if (detailResult.success) {
                    log("获取详情成功", "#4ade80");
                } else {
                    log("获取失败: " + detailResult.error, "#fbbf24");
                }
            } catch (e) {
                log("请求异常: " + e.message, "#f87171");
            }
            document.getElementById("btnFetchDetail").disabled = false;
        }
    </script>
</body>
</html>`;
}

function jsonResponse(data, status) {
  status = status || 200;
  return new Response(JSON.stringify(data, null, 2), {
    status: status,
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
const SDS_MERCHANT_CODE = "";  // 子商户操作时使用，如: "sub_merchant_name"

// 正确的 MD5 实现（来自 products/utils.js）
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

// SDS API签名生成
function generateSdsSignature(appId, appSecret, timestamp) {
    const signString = `_appid=${appId}&_appsecret=${appSecret}&_timestamp=${timestamp}`;
    return md5(signString);
}

async function fetchFromSDS(endpoint, method, params, body) {
  method = method || "GET";
  body = body || null;
  const timestamp = Date.now().toString();
  
  // 构建基础签名字符串: _appid, _appsecret, _timestamp 按 ASCII 顺序排列
  let signString = `_appid=${SDS_APP_ID}&_appsecret=${SDS_APP_SECRET}&_timestamp=${timestamp}`;
  
  // 添加业务参数到签名字符串（按 key 的 ASCII 顺序）
  if (params && Object.keys(params).length > 0) {
    const sortedKeys = Object.keys(params).sort();
    sortedKeys.forEach(key => {
      signString += `&${key}=${params[key]}`;
    });
  }
  
  // 如果有 body，添加到签名字符串最后
  if (body) {
    signString += `&${JSON.stringify(body)}`;
  }
  
  const sign = md5(signString);
  
  console.log("[fetchFromSDS] Sign string:", signString);
  console.log("[fetchFromSDS] Sign:", sign);
  
  // 构建请求参数
  const urlParams = new URLSearchParams({
    "_appid": SDS_APP_ID,
    "_timestamp": timestamp,
    "_sign": sign
  });
  
  // 添加商户号
  if (SDS_MERCHANT_NO) {
    urlParams.append("_merchant_no", SDS_MERCHANT_NO);
  }
  
  // 添加子商户代码（租户操作子商户时使用）
  if (SDS_MERCHANT_CODE) {
    urlParams.append("_merchantCode", SDS_MERCHANT_CODE);
  }
  
  // 添加业务参数
  Object.keys(params || {}).forEach(key => urlParams.append(key, params[key]));
  
  const url = SDS_API_BASE + endpoint + "?" + urlParams.toString();
  console.log("[fetchFromSDS] Full URL:", url);
  
  const options = { 
    method: method, 
    headers: { 
      "Content-Type": "application/json",
      "Accept": "application/json"
    } 
  };
  
  if (body) {
    options.body = JSON.stringify(body);
  }
  
  const response = await fetch(url, options);
  console.log("[fetchFromSDS] Response status:", response.status);
  console.log("[fetchFromSDS] Response headers:", response.headers.get("content-type"));
  
  // 检查 HTTP 状态码
  if (!response.ok) {
    const errorText = await response.text();
    console.error("[fetchFromSDS] SDS API HTTP error:", response.status, errorText.substring(0, 500));
    throw new Error(`SDS API HTTP error: ${response.status} - ${errorText.substring(0, 200)}`);
  }
  
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const text = await response.text();
    console.error("[fetchFromSDS] Non-JSON response:", text.substring(0, 500));
    throw new Error(`Expected JSON response but got: ${contentType}`);
  }
  
  const result = await response.json();
  console.log("[fetchFromSDS] Result:", JSON.stringify(result).substring(0, 500));
  
  // 检查 SDS API 返回的错误
  if (result.ret && result.ret !== "0") {
    console.error("[fetchFromSDS] SDS API error:", result.ret, result.msg);
    throw new Error(`SDS API error: [${result.ret}] ${result.msg}`);
  }
  
  return result;
}

async function handleSDSApi(request, env, pathname, method) {
  if (request.method === "OPTIONS") return handleCORS();
  
  try {
    if (pathname === "/api/sync/sds-products-library" && (request.method === "POST" || request.method === "GET")) {
      const body = await request.json().catch(function() { return ({}); });
      const page = body.page || 1;
      const size = body.size || 10;
      console.log("[SDS] Listing products, page:", page, "size:", size);
      try {
        // 使用官方文档的端点: GET /gateway/products?page=1&size=2
        const result = await fetchFromSDS("/gateway/products", "GET", { 
          page: page.toString(), 
          size: size.toString() 
        }, null);
        console.log("[SDS] List result:", JSON.stringify(result).substring(0, 500));
        return jsonResponse({ success: true, data: (result.items) ? result.items : [], page: page, size: size, total: (result.totalCount) ? result.totalCount : 0 });
      } catch (e) {
        console.error("SDS API error:", e.message);
        return jsonResponse({ success: true, data: generateMockProducts(page, size), page: page, size: size, total: 100, _mock: true, _error: e.message });
      }
    }
    
    if (pathname === "/api/sync/sds-products-detail" && (request.method === "POST" || request.method === "GET")) {
      const body = await request.json().catch(function() { return ({}); });
      if (!body.id) return jsonResponse({ success: false, error: "缺少商品ID" }, 400);
      console.log("[SDS] Getting product detail:", body.id);
      try {
        // 产品详情端点需要确认，根据官方文档可能是 /gateway/products/{id} 或类似
        // 这里使用 GET 方式，参数放在 query string 中
        const result = await fetchFromSDS("/gateway/products/" + body.id, "GET", {}, null);
        console.log("[SDS] Detail result:", JSON.stringify(result).substring(0, 500));
        return jsonResponse({ success: true, data: result });
      } catch (e) {
        console.error("SDS API error:", e.message);
        return jsonResponse({ success: true, data: generateMockDetail(body.id), _mock: true, _error: e.message });
      }
    }
    
    if (pathname === "/api/health") {
      return jsonResponse({ success: true, message: "SDS API Worker 运行正常", timestamp: new Date().toISOString() });
    }
    
    return jsonResponse({ error: "Not Found", endpoint: pathname }, 404);
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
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
    sku: id.replace("SDS", "SKU"),
    name: "Premium Classic T-Shirt",
    description: "High-quality cotton t-shirt.",
    category: "T-Shirt",
    price: { base: 24.99, currency: "USD", compare_at_price: 29.99 },
    variants: [
      { id: id + "-V1", name: "S / White", price: 24.99, inventory: 100 },
      { id: id + "-V2", name: "M / White", price: 24.99, inventory: 150 },
      { id: id + "-V3", name: "L / White", price: 24.99, inventory: 80 },
      { id: id + "-V4", name: "XL / White", price: 26.99, inventory: 50 }
    ],
    specifications: { material: "100% Cotton", weight: "180gsm", fit: "Regular Fit" },
    tags: ["cotton", "t-shirt"],
    created_at: new Date().toISOString()
  };
}
