// ============================================
// SDS 同步测试 - 提取自 mnd-admin 工作代码
// 用于测试"新方法同步全部"功能
// ============================================

// SDS 配置 - 直接硬编码用于测试
const SDS_CONFIG = {
  api_base: 'https://merchantapi.sdspod.com',
  app_id: 'd6397q2ctpqz4k8eqdp8d8y48uo0dmxn',
  app_secret: 'c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo',
  merchant_no: 'Pandagooo'
};

// ============================================
// MD5 实现 - 复制自 manidala-admin/src/index.js (正确版本，md5cmn 使用 t 参数)
// ============================================
function md5(string) {
  function rotateLeft(value, shift) { return (value << shift) | (value >>> (32 - shift)); }
  function addUnsigned(x, y) { const lsw = (x & 0xFFFF) + (y & 0xFFFF); const msw = (x >> 16) + (y >> 16) + (lsw >> 16); return (msw << 16) | (lsw & 0xFFFF); }
  function md5cmn(q, a, b, x, s, t) {
    return addUnsigned(rotateLeft(addUnsigned(addUnsigned(a, q), addUnsigned(x, t)), s), b);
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

// ============================================
// 签名生成 - 修复版：需要包含业务参数
// ============================================
function generateSdsSignature(appId, appSecret, timestamp, requestParams = {}) {
  // 构建签名字符串：凭证参数 + 业务参数（按字母排序）
  let signString = `_appid=${appId}&_appsecret=${appSecret}&_timestamp=${timestamp}`;
  
  // 添加业务参数（按 key 的字母顺序排序）
  const sortedKeys = Object.keys(requestParams).sort();
  for (const key of sortedKeys) {
    signString += `&${key}=${requestParams[key]}`;
  }
  
  return md5(signString);
}

// ============================================
// JSON 响应
// ============================================
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

function handleCORS() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

// ============================================
// Worker 入口
// ============================================
export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return handleCORS();
    
    const url = new URL(request.url);
    const path = url.pathname;
    
    // 健康检查
    if (path === '/' || path === '/health') {
      return jsonResponse({
        status: 'ok',
        service: 'SDS Sync Test Worker',
        timestamp: new Date().toISOString(),
        endpoints: [
          'GET /test/md5 - 测试 MD5 实现',
          'GET /test/signature - 测试签名生成',
          'GET /test/sds-products?page=1&size=5 - 测试 SDS 产品列表 API',
          'GET /test/sds-product/{id} - 测试 SDS 产品详情 API',
          'POST /test/fetch-all-product-ids - 模拟 fetchAllProductIds',
          'GET /test/proxy-mnd-admin - 代理调用 mnd-admin API',
          'GET /test/browser - 浏览器测试页面'
        ]
      });
    }
    
    // ========== 浏览器测试页面 ==========
    if (path === '/test/browser') {
      const html = `<!DOCTYPE html>
<html>
<head>
  <title>SDS API 测试</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
    button { padding: 10px 20px; margin: 5px; cursor: pointer; }
    pre { background: #f5f5f5; padding: 15px; overflow-x: auto; white-space: pre-wrap; }
    .success { color: green; }
    .error { color: red; }
  </style>
</head>
<body>
  <h1>SDS API 测试</h1>
  
  <h2>1. 测试 MD5</h2>
  <button onclick="testMD5()">测试 MD5</button>
  <pre id="md5Result">点击按钮测试...</pre>
  
  <h2>2. 测试签名生成</h2>
  <button onclick="testSignature()">测试签名</button>
  <pre id="signatureResult">点击按钮测试...</pre>
  
  <h2>3. 测试 SDS 产品列表 API</h2>
  <button onclick="testSdsProducts()">测试 SDS API</button>
  <pre id="sdsResult">点击按钮测试...</pre>
  
  <h2>4. 调用 mnd-admin API</h2>
  <button onclick="testMndAdmin()">调用 mnd-admin</button>
  <pre id="mndAdminResult">点击按钮测试...</pre>
  
  <h2>5. 直接调用 mnd-admin (跨域)</h2>
  <button onclick="directMndAdmin()">直接调用</button>
  <pre id="directResult">点击按钮测试...</pre>
  
  <script>
    async function testMD5() {
      const res = await fetch('/test/md5');
      const data = await res.json();
      document.getElementById('md5Result').textContent = JSON.stringify(data, null, 2);
      document.getElementById('md5Result').className = data.match ? 'success' : 'error';
    }
    
    async function testSignature() {
      const res = await fetch('/test/signature');
      const data = await res.json();
      document.getElementById('signatureResult').textContent = JSON.stringify(data, null, 2);
    }
    
    async function testSdsProducts() {
      const res = await fetch('/test/sds-products?page=1&size=5');
      const data = await res.json();
      document.getElementById('sdsResult').textContent = JSON.stringify(data, null, 2);
      document.getElementById('sdsResult').className = data.response?.ok ? 'success' : 'error';
    }
    
    async function testMndAdmin() {
      const res = await fetch('/test/proxy-mnd-admin');
      const data = await res.json();
      document.getElementById('mndAdminResult').textContent = JSON.stringify(data, null, 2);
    }
    
    async function directMndAdmin() {
      try {
        const res = await fetch('https://admin.manidala.com/api/sync/fetch-all-product-ids', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ startPage: 1, pages: 1 })
        });
        const data = await res.json();
        document.getElementById('directResult').textContent = JSON.stringify(data, null, 2);
        document.getElementById('directResult').className = data.success ? 'success' : 'error';
      } catch (e) {
        document.getElementById('directResult').textContent = 'Error: ' + e.message;
        document.getElementById('directResult').className = 'error';
      }
    }
  </script>
</body>
</html>`;
      return new Response(html, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
    
    // ========== 测试1: MD5 验证 ==========
    if (path === '/test/md5') {
      const testStr = '_appid=wx012e99156c141abc&_appsecret=71f991087d210c0b3870511375777a5b&_timestamp=1544407499000&password=ziguang&username=admin';
      const expected = 'cc319b4c5c271360ecac66c68a019b79';
      const result = md5(testStr);
      return jsonResponse({
        test: 'MD5',
        input: testStr,
        expected: expected,
        result: result,
        match: result === expected
      });
    }
    
    // ========== 测试2: 签名生成 ==========
    if (path === '/test/signature') {
      const timestamp = Date.now().toString();
      const signString = `_appid=${SDS_CONFIG.app_id}&_appsecret=${SDS_CONFIG.app_secret}&_timestamp=${timestamp}`;
      const signature = generateSdsSignature(SDS_CONFIG.app_id, SDS_CONFIG.app_secret, timestamp, {});
      
      return jsonResponse({
        test: 'Signature Generation',
        config: {
          app_id: SDS_CONFIG.app_id,
          app_secret_length: SDS_CONFIG.app_secret.length,
          app_secret_prefix: SDS_CONFIG.app_secret.substring(0, 10),
          app_secret_suffix: SDS_CONFIG.app_secret.substring(SDS_CONFIG.app_secret.length - 10)
        },
        timestamp: timestamp,
        sign_string: signString.substring(0, 80) + '...',
        signature: signature
      });
    }
    
    // ========== 测试3: SDS API 产品列表 (核心测试) ==========
    if (path === '/test/sds-products') {
      try {
        const page = url.searchParams.get('page') || '1';
        const size = url.searchParams.get('size') || '10';
        
        const timestamp = Date.now().toString();
        // 修复：签名需要包含业务参数
        const signature = generateSdsSignature(SDS_CONFIG.app_id, SDS_CONFIG.app_secret, timestamp, { page, size });
        
        // 构建签名字符串用于调试
        const signString = `_appid=${SDS_CONFIG.app_id}&_appsecret=${SDS_CONFIG.app_secret}&_timestamp=${timestamp}&page=${page}&size=${size}`;
        
        // 构建 URL
        const listUrl = SDS_CONFIG.api_base + '/gateway/products?page=' + page + '&size=' + size + '&_appid=' + SDS_CONFIG.app_id + '&_timestamp=' + timestamp + '&_sign=' + signature;
        
        console.log('[test/sds-products] URL:', listUrl);
        
        const response = await fetch(listUrl, { signal: AbortSignal.timeout(15000) });
        const responseText = await response.text();
        
        let responseData;
        try {
          responseData = JSON.parse(responseText);
        } catch (e) {
          responseData = { parseError: e.message, rawText: responseText.substring(0, 500) };
        }
        
        return jsonResponse({
          test: 'SDS Products API (Fixed)',
          debug: {
            sign_string_preview: signString.substring(0, 60) + '...',
            signature: signature
          },
          request: {
            url: listUrl.replace(signature, '***'),
            timestamp: timestamp
          },
          response: {
            status: response.status,
            ok: response.ok,
            totalCount: responseData.totalCount,
            itemsCount: responseData.items?.length || 0,
            ret: responseData.ret,
            msg: responseData.msg
          }
        });
      } catch (error) {
        return jsonResponse({
          test: 'SDS Products API',
          error: error.message
        }, 500);
      }
    }
    
    // ========== 测试3c: 尝试不同签名方式 ==========
    if (path === '/test/sds-sign-variants') {
      try {
        const timestamp = Date.now().toString();
        const page = '1';
        const size = '10';
        
        // 方式1: 只有凭证参数 (当前方式)
        const sign1String = `_appid=${SDS_CONFIG.app_id}&_appsecret=${SDS_CONFIG.app_secret}&_timestamp=${timestamp}`;
        const sign1 = md5(sign1String);
        
        // 方式2: 包含业务参数，按字母排序
        const sign2String = `_appid=${SDS_CONFIG.app_id}&_appsecret=${SDS_CONFIG.app_secret}&_timestamp=${timestamp}&page=${page}&size=${size}`;
        const sign2 = md5(sign2String);
        
        // 方式3: 所有参数按字母排序（包括下划线参数）
        const params3 = {
          '_appid': SDS_CONFIG.app_id,
          '_appsecret': SDS_CONFIG.app_secret,
          '_timestamp': timestamp,
          'page': page,
          'size': size
        };
        const sign3String = Object.keys(params3).sort().map(k => `${k}=${params3[k]}`).join('&');
        const sign3 = md5(sign3String);
        
        // 方式4: 业务参数在前
        const sign4String = `page=${page}&size=${size}&_appid=${SDS_CONFIG.app_id}&_appsecret=${SDS_CONFIG.app_secret}&_timestamp=${timestamp}`;
        const sign4 = md5(sign4String);
        
        // 测试每种签名
        const results = [];
        
        for (const [name, signature, signStr] of [
          ['方式1: 只有凭证参数', sign1, sign1String],
          ['方式2: 凭证+业务参数', sign2, sign2String],
          ['方式3: 全部参数排序', sign3, sign3String],
          ['方式4: 业务参数在前', sign4, sign4String]
        ]) {
          const testUrl = `${SDS_CONFIG.api_base}/gateway/products?page=${page}&size=${size}&_appid=${SDS_CONFIG.app_id}&_timestamp=${timestamp}&_sign=${signature}`;
          
          try {
            const res = await fetch(testUrl, { signal: AbortSignal.timeout(10000) });
            const data = await res.json();
            results.push({
              name,
              signString: signStr.substring(0, 60) + '...',
              signature,
              status: res.status,
              ret: data.ret,
              msg: data.msg,
              success: res.status === 200 && !data.ret
            });
          } catch (e) {
            results.push({
              name,
              signature,
              error: e.message
            });
          }
          
          await new Promise(r => setTimeout(r, 500));
        }
        
        return jsonResponse({
          test: 'Signature Variants Test',
          timestamp,
          results
        });
      } catch (error) {
        return jsonResponse({
          test: 'Signature Variants Test',
          error: error.message
        }, 500);
      }
    }
    
    // ========== 测试3b: 直接代理 mnd-admin 的调用 ==========
    if (path === '/test/proxy-mnd-admin') {
      try {
        // 直接调用 mnd-admin 的 API，看它返回什么
        const response = await fetch('https://admin.manidala.com/api/sync/fetch-all-product-ids', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ startPage: 1, pages: 1 })
        });
        const data = await response.json();
        
        return jsonResponse({
          test: 'Proxy mnd-admin API',
          response: data
        });
      } catch (error) {
        return jsonResponse({
          test: 'Proxy mnd-admin API',
          error: error.message
        }, 500);
      }
    }
    
    // ========== 测试4: SDS API 单个产品详情 ==========
    if (path.startsWith('/test/sds-product/')) {
      try {
        const productId = path.split('/').pop();
        
        const timestamp = Date.now().toString();
        const signature = generateSdsSignature(SDS_CONFIG.app_id, SDS_CONFIG.app_secret, timestamp, {});
        
        const detailUrl = SDS_CONFIG.api_base + '/gateway/products/' + productId + '?_appid=' + SDS_CONFIG.app_id + '&_timestamp=' + timestamp + '&_sign=' + signature;
        
        console.log('[test/sds-product] URL:', detailUrl);
        
        const response = await fetch(detailUrl, { signal: AbortSignal.timeout(15000) });
        const responseText = await response.text();
        
        let responseData;
        try {
          responseData = JSON.parse(responseText);
        } catch (e) {
          responseData = { parseError: e.message, rawText: responseText.substring(0, 500) };
        }
        
        return jsonResponse({
          test: 'SDS Product Detail API',
          productId: productId,
          request: {
            url: detailUrl.replace(signature, '***'),
            timestamp: timestamp,
            signature: signature
          },
          response: {
            status: response.status,
            ok: response.ok,
            data: responseData
          }
        });
      } catch (error) {
        return jsonResponse({
          test: 'SDS Product Detail API',
          error: error.message
        }, 500);
      }
    }
    
    // ========== 测试5: 模拟 fetchAllProductIds ==========
    if (path === '/test/fetch-all-product-ids') {
      try {
        const body = await request.json().catch(() => ({}));
        const { startPage = 1, pages = 1 } = body;
        
        let results = [];
        let sdsTotalCount = 0;
        
        for (let i = 0; i < pages; i++) {
          const currentPage = startPage + i;
          const pageSize = 100;
          const timestamp = Date.now().toString();
          const requestParams = { page: currentPage.toString(), size: pageSize.toString() };
          const signature = generateSdsSignature(SDS_CONFIG.app_id, SDS_CONFIG.app_secret, timestamp, requestParams);
          
          const listUrl = SDS_CONFIG.api_base + '/gateway/products?page=' + currentPage + '&size=' + pageSize + '&_appid=' + SDS_CONFIG.app_id + '&_timestamp=' + timestamp + '&_sign=' + signature;
          
          const listRes = await fetch(listUrl, { signal: AbortSignal.timeout(15000) });
          const listData = await listRes.json();
          
          results.push({
            page: currentPage,
            status: listRes.status,
            ok: listRes.ok,
            ret: listData.ret,
            msg: listData.msg,
            itemsCount: listData.items?.length || 0,
            totalCount: listData.totalCount || 0
          });
          
          sdsTotalCount = listData.totalCount || sdsTotalCount;
          
          if (listData.ret || !listRes.ok) break;
          if ((listData.items?.length || 0) < pageSize) break;
          
          await new Promise(r => setTimeout(r, 200));
        }
        
        return jsonResponse({
          test: 'fetchAllProductIds Simulation',
          params: { startPage, pages },
          sdsTotalCount: sdsTotalCount,
          results: results
        });
      } catch (error) {
        return jsonResponse({
          test: 'fetchAllProductIds Simulation',
          error: error.message
        }, 500);
      }
    }
    
    // 404
    return jsonResponse({
      error: 'Not Found',
      available_endpoints: [
        'GET /health',
        'GET /test/md5',
        'GET /test/signature',
        'GET /test/sds-products?page=1&size=10',
        'GET /test/sds-product/{id}',
        'POST /test/fetch-all-product-ids'
      ]
    }, 404);
  }
};
