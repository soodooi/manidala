// ManiDala 通用Worker入口模板 - 适配共享模块 无需修改
import { handleOptions, wrapResponse } from '../../shared/cors.js';
import { Logger } from '../../shared/logger.js';
import { validateAuth } from '../../shared/auth.js';
import { D1DB, R2Storage, VectorizeIndex, WorkersAI } from '../../shared/cloudflare.js';

// 初始化核心工具
const workerName = 'manidala-recommendation';

// 核心业务处理
export default {
  async fetch(request, env, ctx) {
    // 处理跨域预检请求
    const optionsRes = handleOptions(request);
    if (optionsRes) return optionsRes;

    try {
      // 初始化工具（每次请求都从 env 获取）
      const logger = new Logger(workerName);
      const db = new D1DB(env.DB);
      const r2 = new R2Storage(env.R2_BUCKET);
      const vectorize = new VectorizeIndex(env.VECTORIZE);
      const ai = new WorkersAI(env.AI);

      // 鉴权校验
      const authCheck = validateAuth(request, env);
      if (!authCheck.ok) return wrapResponse({ msg: authCheck.error }, 401);

      const url = new URL(request.url);
      const path = url.pathname;
      const method = request.method;

      // ========== 业务接口写这里（AI生成填充） ==========
      if (method === 'GET' && path === '/api/health') {
        logger.info('健康检查接口调用成功');
        return wrapResponse({ code: 200, msg: 'success', data: 'ManiDala Worker 运行正常' });
      }

      // 404 兜底
      return wrapResponse({ code: 404, msg: '接口不存在' }, 404);
    } catch (err) {
      return wrapResponse({ code: 500, msg: '服务器内部错误', error: err.message }, 500);
    }
  }
};
