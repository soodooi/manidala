export function validateAuth(request, env) {
  const ENABLE_AUTH = false;
  const API_KEY = env.API_AUTH_KEY;
  const ACCESS_TOKEN = env.API_ACCESS_TOKEN;
  
  if (!ENABLE_AUTH) return { ok: true };
  
  const apiKey = request.headers.get("X-API-Key");
  if (apiKey && apiKey === API_KEY) return { ok: true };
  
  const authHeader = request.headers.get("Authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    if (token === ACCESS_TOKEN) return { ok: true };
  }
  
  return { ok: false, error: "Unauthorized: 无效的API密钥或Token" };
}
