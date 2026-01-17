/**
 * 共享 CORS 处理模块
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Session-ID',
  'Access-Control-Max-Age': '86400'
};

/**
 * 处理 OPTIONS 预检请求
 */
export function handleOptions(request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: CORS_HEADERS
    });
  }
  return null;
}

/**
 * 包装响应，添加 CORS 头
 */
export function wrapResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS
    }
  });
}

export default {
  handleOptions,
  wrapResponse,
  CORS_HEADERS
};