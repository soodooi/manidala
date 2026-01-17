// ============================================
// SDS 产品同步 Best Practice Worker
// 完整的 SDS API 集成示例
// ============================================

// ============================================
// MD5 实现 - 正确版本
// 关键：md5cmn 函数必须使用 t 参数！
// ============================================
function md5(string) {
  function rotateLeft(value, shift) { 
    return (value << shift) | (value >>> (32 - shift)); 
  }
  
  function addUnsigned(x, y) { 
    const lsw = (x & 0xFFFF) + (y & 0xFFFF); 
    const msw = (x >> 16) + (y >> 16) + (lsw >> 16); 
    return (msw << 16) | (lsw & 0xFFFF); 
  }
  
  // ⚠️ 关键：必须使用 t 参数！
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
// SDS API 签名生成
// ⚠️ 关键：签名字符串必须包含业务参数！
// ============================================
function generateSdsSignature(appId, appSecret, timestamp, requestParams = {}) {
  // 1. 构建基础签名字符串：凭证参数
  let signString = `_appid=${appId}&_appsecret=${appSecret}&_timestamp=${timestamp}`;
  
  // 2. 添加业务参数（按 key 的字母顺序排序）
  const sortedKeys = Object.keys(requestParams).sort();
  for (const key of sortedKeys) {
    signString += `&${key}=${requestParams[key]}`;
  }
  
  // 3. MD5 加密
  return md5(signString);
}

// ============================================
// SDS API 调用封装
// ============================================
async function callSdsApi(config, endpoint, params = {}) {
  const timestamp = Date.now().toString();
  const signature = generateSdsSignature(config.app_id, config.app_secret, timestamp, params);
  
  // 构建 URL
  let url = `${config.api_base}${endpoint}?_appid=${config.app_id}&_timestamp=${timestamp}&_sign=${signature}`;
  
  // 添加业务参数到 URL
  for (const [key, value] of Object.entries(params)) {
    url += `&${key}=${encodeURIComponent(value)}`;
  }
  
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  const data = await response.json();
  
  return {
    status: response.status,
    ok: response.status === 200 && !data.ret,
    data
  };
}

// ============================================
// JSON 响应
// ============================================
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

// ============================================
// HTML 响应
// ============================================
function htmlResponse(html) {
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

// ============================================
// HTML 测试页面
// ============================================
function getTestPage() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SDS API 同步测试 - Best Practice</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; padding: 20px; }
    .container { max-width: 1200px; margin: 0 auto; }
    h1 { color: #333; margin-bottom: 20px; font-size: 24px; }
    .card { background: white; border-radius: 8px; padding: 20px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .card h2 { font-size: 18px; color: #333; margin-bottom: 15px; border-bottom: 1px solid #eee; padding-bottom: 10px; }
    .btn { padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; margin-right: 10px; margin-bottom: 10px; transition: all 0.2s; }
    .btn-primary { background: #007bff; color: white; }
    .btn-primary:hover { background: #0056b3; }
    .btn-success { background: #28a745; color: white; }
    .btn-success:hover { background: #1e7e34; }
    .btn-warning { background: #ffc107; color: #333; }
    .btn-warning:hover { background: #e0a800; }
    .btn-danger { background: #dc3545; color: white; }
    .btn-danger:hover { background: #c82333; }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .result { background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 6px; padding: 15px; margin-top: 15px; max-height: 400px; overflow: auto; }
    .result pre { white-space: pre-wrap; word-wrap: break-word; font-size: 13px; line-height: 1.5; }
    .status { padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .status-success { background: #d4edda; color: #155724; }
    .status-error { background: #f8d7da; color: #721c24; }
    .status-pending { background: #fff3cd; color: #856404; }
    .input-group { margin-bottom: 15px; }
    .input-group label { display: block; margin-bottom: 5px; font-weight: 500; color: #555; }
    .input-group input { width: 100%; padding: 8px 12px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
    .log { font-family: monospace; font-size: 12px; background: #1e1e1e; color: #d4d4d4; padding: 15px; border-radius: 6px; max-height: 300px; overflow: auto; }
    .log .info { color: #4fc3f7; }
    .log .success { color: #81c784; }
    .log .error { color: #e57373; }
    .log .warn { color: #ffb74d; }
    .highlight { background: #fff3cd; padding: 10px; border-radius: 4px; margin-bottom: 15px; font-size: 13px; }
    .highlight code { background: #ffeeba; padding: 2px 6px; border-radius: 3px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🔧 SDS API 同步测试 - Best Practice</h1>
    
    <div class="highlight">
      <strong>⚠️ 关键点：</strong>签名字符串必须包含业务参数！格式：<code>_appid=xxx&_appsecret=xxx&_timestamp=xxx&page=1&size=10</code>
    </div>
    
    <div class="grid">
      <!-- 配置测试 -->
      <div class="card">
        <h2>📋 配置测试</h2>
        <button class="btn btn-primary" onclick="testConfig()">测试配置</button>
        <button class="btn btn-warning" onclick="testMd5()">测试 MD5</button>
        <div id="configResult" class="result" style="display:none;"></div>
      </div>
      
      <!-- 签名测试 -->
      <div class="card">
        <h2>🔐 签名算法测试</h2>
        <p style="margin-bottom:10px;color:#666;font-size:13px;">对比不同签名方式的结果</p>
        <button class="btn btn-primary" onclick="testSignature()">测试签名</button>
        <div id="signResult" class="result" style="display:none;"></div>
      </div>
    </div>
    
    <div class="grid">
      <!-- 产品列表 -->
      <div class="card">
        <h2>📦 获取产品列表</h2>
        <div class="input-group">
          <label>页码</label>
          <input type="number" id="listPage" value="1" min="1">
        </div>
        <div class="input-group">
          <label>每页数量</label>
          <input type="number" id="listSize" value="10" min="1" max="100">
        </div>
        <button class="btn btn-success" onclick="getProductList()">获取列表</button>
        <div id="listResult" class="result" style="display:none;"></div>
      </div>
      
      <!-- 产品详情 -->
      <div class="card">
        <h2>🔍 获取产品详情</h2>
        <div class="input-group">
          <label>产品 ID</label>
          <input type="text" id="productId" placeholder="输入 SDS 产品 ID">
        </div>
        <button class="btn btn-success" onclick="getProductDetail()">获取详情</button>
        <div id="detailResult" class="result" style="display:none;"></div>
      </div>
    </div>
    
    <!-- 日志 -->
    <div class="card">
      <h2>📝 操作日志</h2>
      <button class="btn btn-danger" onclick="clearLog()">清空日志</button>
      <div id="logArea" class="log" style="margin-top:15px;"></div>
    </div>
  </div>
  
  <script>
    const API_BASE = '';
    
    function log(msg, type = 'info') {
      const logArea = document.getElementById('logArea');
      const time = new Date().toLocaleTimeString();
      logArea.innerHTML += '<div class="' + type + '">[' + time + '] ' + msg + '</div>';
      logArea.scrollTop = logArea.scrollHeight;
    }
    
    function clearLog() {
      document.getElementById('logArea').innerHTML = '';
    }
    
    function showResult(elementId, data, success = true) {
      const el = document.getElementById(elementId);
      el.style.display = 'block';
      const statusClass = success ? 'status-success' : 'status-error';
      const statusText = success ? '成功' : '失败';
      el.innerHTML = '<span class="status ' + statusClass + '">' + statusText + '</span><pre>' + JSON.stringify(data, null, 2) + '</pre>';
    }
    
    async function testConfig() {
      log('测试配置...', 'info');
      try {
        const res = await fetch(API_BASE + '/api/test/config');
        const data = await res.json();
        showResult('configResult', data, data.success);
        log('配置测试完成: ' + (data.success ? '成功' : '失败'), data.success ? 'success' : 'error');
      } catch (e) {
        showResult('configResult', { error: e.message }, false);
        log('配置测试失败: ' + e.message, 'error');
      }
    }
    
    async function testMd5() {
      log('测试 MD5 实现...', 'info');
      try {
        const res = await fetch(API_BASE + '/api/test/md5');
        const data = await res.json();
        showResult('configResult', data, data.match);
        log('MD5 测试: ' + (data.match ? '通过 ✓' : '失败 ✗'), data.match ? 'success' : 'error');
      } catch (e) {
        showResult('configResult', { error: e.message }, false);
        log('MD5 测试失败: ' + e.message, 'error');
      }
    }
    
    async function testSignature() {
      log('测试签名算法...', 'info');
      try {
        const res = await fetch(API_BASE + '/api/test/signature');
        const data = await res.json();
        showResult('signResult', data, data.success);
        log('签名测试: ' + (data.success ? '成功 ✓ 共 ' + data.totalCount + ' 个产品' : '失败 ✗'), data.success ? 'success' : 'error');
      } catch (e) {
        showResult('signResult', { error: e.message }, false);
        log('签名测试失败: ' + e.message, 'error');
      }
    }
    
    async function getProductList() {
      const page = document.getElementById('listPage').value || 1;
      const size = document.getElementById('listSize').value || 10;
      log('获取产品列表: page=' + page + ', size=' + size, 'info');
      try {
        const res = await fetch(API_BASE + '/api/products?page=' + page + '&size=' + size);
        const data = await res.json();
        showResult('listResult', data, data.ok);
        log('获取列表: ' + (data.ok ? '成功, 共 ' + (data.data?.totalCount || 0) + ' 个产品' : '失败'), data.ok ? 'success' : 'error');
      } catch (e) {
        showResult('listResult', { error: e.message }, false);
        log('获取列表失败: ' + e.message, 'error');
      }
    }
    
    async function getProductDetail() {
      const productId = document.getElementById('productId').value;
      if (!productId) {
        log('请输入产品 ID', 'warn');
        return;
      }
      log('获取产品详情: ' + productId, 'info');
      try {
        const res = await fetch(API_BASE + '/api/products/' + productId);
        const data = await res.json();
        showResult('detailResult', data, data.ok);
        log('获取详情: ' + (data.ok ? '成功' : '失败'), data.ok ? 'success' : 'error');
      } catch (e) {
        showResult('detailResult', { error: e.message }, false);
        log('获取详情失败: ' + e.message, 'error');
      }
    }
    
    // 页面加载时自动测试配置
    window.onload = () => {
      log('页面加载完成', 'info');
    };
  </script>
</body>
</html>`;
}


// ============================================
// SDS 配置（硬编码用于测试）
// ============================================
const SDS_CONFIG = {
  api_base: 'https://merchantapi.sdspod.com',
  app_id: 'd6397q2ctpqz4k8eqdp8d8y48uo0dmxn',
  app_secret: 'c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo',
  merchant_no: 'Pandagooo'
};

// ============================================
// Worker 导出
// ============================================
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    
    // CORS 预检
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type'
        }
      });
    }
    
    // 首页 - 测试页面
    if (path === '/' || path === '') {
      return htmlResponse(getTestPage());
    }
    
    // ========== 测试端点 ==========
    
    // 配置测试
    if (path === '/api/test/config') {
      return jsonResponse({
        success: true,
        config: {
          api_base: SDS_CONFIG.api_base,
          app_id: SDS_CONFIG.app_id,
          merchant_no: SDS_CONFIG.merchant_no,
          has_secret: !!SDS_CONFIG.app_secret,
          secret_length: SDS_CONFIG.app_secret?.length || 0
        }
      });
    }
    
    // MD5 测试
    if (path === '/api/test/md5') {
      // 使用官方示例验证
      const testStr = '_appid=wx012e99156c141abc&_appsecret=71f991087d210c0b3870511375777a5b&_timestamp=1544407499000&password=ziguang&username=admin';
      const expected = 'cc319b4c5c271360ecac66c68a019b79';
      const result = md5(testStr);
      return jsonResponse({
        test: 'MD5 官方示例验证',
        input: testStr,
        expected: expected,
        result: result,
        match: result === expected
      });
    }
    
    // 签名算法测试
    if (path === '/api/test/signature') {
      const timestamp = Date.now().toString();
      
      // 正确方式: 凭证 + 业务参数
      const signString = `_appid=${SDS_CONFIG.app_id}&_appsecret=${SDS_CONFIG.app_secret}&_timestamp=${timestamp}&page=1&size=10`;
      const signature = md5(signString);
      const apiUrl = `${SDS_CONFIG.api_base}/gateway/products?page=1&size=10&_appid=${SDS_CONFIG.app_id}&_timestamp=${timestamp}&_sign=${signature}`;
      
      try {
        const res = await fetch(apiUrl, { signal: AbortSignal.timeout(10000) });
        const data = await res.json();
        const success = res.status === 200 && !data.ret;
        
        return jsonResponse({
          test: '签名算法测试',
          timestamp: timestamp,
          signString: signString.substring(0, 80) + '...',
          signature: signature,
          status: res.status,
          success: success,
          totalCount: data.totalCount,
          itemsCount: data.items?.length
        });
      } catch (e) {
        return jsonResponse({ test: '签名算法测试', error: e.message, success: false });
      }
    }
    
    // ========== API 端点 ==========
    
    // 获取产品列表
    if (path === '/api/products') {
      const page = url.searchParams.get('page') || '1';
      const size = url.searchParams.get('size') || '10';
      
      const result = await callSdsApi(SDS_CONFIG, '/gateway/products', { page, size });
      return jsonResponse(result);
    }
    
    // 获取产品详情
    if (path.startsWith('/api/products/')) {
      const productId = path.split('/').pop();
      if (!productId || productId === 'products') {
        return jsonResponse({ ok: false, error: '请提供产品 ID' }, 400);
      }
      
      const result = await callSdsApi(SDS_CONFIG, `/gateway/products/${productId}`, {});
      return jsonResponse(result);
    }
    
    // 健康检查
    if (path === '/health') {
      return jsonResponse({ status: 'ok', timestamp: new Date().toISOString() });
    }
    
    // 404
    return jsonResponse({ error: 'Not Found', path: path }, 404);
  }
};
