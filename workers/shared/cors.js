export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, HEAD",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key, X-Requested-With",
  "Access-Control-Max-Age": "86400",
  "Access-Control-Allow-Credentials": "true"
};
export function handleOptions(request) {
  if (request.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS, status: 204 });
  return null;
}
export function wrapResponse(body, status = 200, customHeaders = {}) {
  return new Response(typeof body === "object" ? JSON.stringify(body) : body, {
    status, headers: { ...CORS_HEADERS, ...customHeaders, "Content-Type": "application/json; charset=utf-8" }
  });
}