// ManiDala Admin Worker - 产品管理 API（适配实际数据库结构）
import { handleOptions, wrapResponse } from '../../shared/cors.js';
import { Logger } from '../../shared/logger.js';
import { validateAuth } from '../../shared/auth.js';
import { D1DB, R2Storage, VectorizeIndex, WorkersAI } from '../../shared/cloudflare.js';

// 初始化核心工具
const workerName = 'manidala-admin';

// 辅助函数：处理产品数据
function processProduct(row) {
  let images = [];
  try {
    images = row.images ? JSON.parse(row.images) : [];
  } catch (e) {}

  let features = [];
  try {
    features = row.features ? JSON.parse(row.features) : [];
  } catch (e) {}

  return {
    id: row.id,
    name: row.title,
    category: row.category,
    price: row.price,
    salesCount: 0,
    status: row.status === 'active' ? 1 : 0,
    statusText: row.status === 'active' ? '上架' : '下架',
    thumbnail: row.main_image || (images[0] || null),
    productType: row.product_type,
    handle: row.handle,
    description: row.description,
    images: images,
    features: features,
    designerUrl: row.designer_url,
    shoplazzaUrl: row.shoplazza_url,
    tags: row.tags,
  };
}

// 辅助函数：构建分页响应
function buildPaginatedResponse(data, page, limit, total) {
  return {
    code: 200,
    msg: 'success',
    data: data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// 核心业务处理
export default {
  async fetch(request, env, ctx) {
    // 处理跨域预检请求
    const optionsRes = handleOptions(request);
    if (optionsRes) return optionsRes;

    try {
      // 初始化工具
      const logger = new Logger(workerName);
      const db = new D1DB(env.DB);
      const r2 = new R2Storage(env.R2_BUCKET);
      const vectorize = new VectorizeIndex(env.VECTORIZE);
      const ai = new WorkersAI(env.AI);

      // 鉴权校验（排除健康检查）
      const url = new URL(request.url);
      const healthPath = '/api/health';
      if (!url.pathname.startsWith(healthPath)) {
        const authCheck = validateAuth(request, env);
        if (!authCheck.ok) return wrapResponse({ msg: authCheck.error }, 401);
      }

      const path = url.pathname;
      const method = request.method;
      const searchParams = url.searchParams;

      // ========== 健康检查 ==========
      if (method === 'GET' && path === '/api/health') {
        logger.info('健康检查接口调用成功');
        return wrapResponse({ code: 200, msg: 'success', data: 'ManiDala Worker 运行正常' });
      }

      // ========== 产品列表 ==========
      if (method === 'GET' && path === '/api/products') {
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search');
        const productType = searchParams.get('type'); // 'pod' or 'spu'
        const offset = (page - 1) * limit;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (productType) {
          whereClause += ' AND product_type = ?';
          params.push(productType);
        }

        if (search) {
          whereClause += ' AND (title LIKE ? OR handle LIKE ?)';
          params.push(`%${search}%`, `%${search}%`);
        }

        // 查询总数
        const countSql = `SELECT COUNT(*) as total FROM products ${whereClause}`;
        const countResult = await db.prepare(countSql, ...params).first();
        const total = countResult?.total || 0;

        // 查询产品列表
        const sql = `SELECT * FROM products ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`;
        const products = await db.prepare(sql, ...params, limit.toString(), offset.toString()).all();

        const processedProducts = products.results?.map(processProduct) || [];

        logger.info(`获取产品列表: page=${page}, limit=${limit}, total=${total}, type=${productType || 'all'}`);
        return wrapResponse(buildPaginatedResponse(processedProducts, page, limit, total));
      }

      // ========== 产品详情 ==========
      if (method === 'GET' && path.match(/^\/api\/products\/\d+$/)) {
        const productId = path.split('/').pop();
        const sql = 'SELECT * FROM products WHERE id = ?';
        const product = await db.prepare(sql, productId).first();

        if (!product) {
          return wrapResponse({ code: 404, msg: '产品不存在' }, 404);
        }

        logger.info(`获取产品详情: id=${productId}`);
        return wrapResponse({ code: 200, msg: 'success', data: processProduct(product) });
      }

      // ========== 批量上架 ==========
      if (method === 'POST' && path === '/api/products/batch/publish') {
        const { productIds } = await request.json();
        if (!productIds || !Array.isArray(productIds)) {
          return wrapResponse({ code: 400, msg: '无效的产品ID列表' }, 400);
        }

        const placeholders = productIds.map(() => '?').join(',');
        const sql = `UPDATE products SET status = 'active' WHERE id IN (${placeholders})`;
        await db.prepare(sql, ...productIds).run();

        logger.info(`批量上架产品: ${productIds.join(', ')}`);
        return wrapResponse({ code: 200, msg: '批量上架成功', data: { count: productIds.length } });
      }

      // ========== 批量下架 ==========
      if (method === 'POST' && path === '/api/products/batch/unpublish') {
        const { productIds } = await request.json();
        if (!productIds || !Array.isArray(productIds)) {
          return wrapResponse({ code: 400, msg: '无效的产品ID列表' }, 400);
        }

        const placeholders = productIds.map(() => '?').join(',');
        const sql = `UPDATE products SET status = 'inactive' WHERE id IN (${placeholders})`;
        await db.prepare(sql, ...productIds).run();

        logger.info(`批量下架产品: ${productIds.join(', ')}`);
        return wrapResponse({ code: 200, msg: '批量下架成功', data: { count: productIds.length } });
      }

      // ========== 统计概览 ==========
      if (method === 'GET' && path === '/api/dashboard/stats') {
        const podCount = await db.prepare("SELECT COUNT(*) as total FROM products WHERE product_type = 'pod'").first();
        const spuCount = await db.prepare("SELECT COUNT(*) as total FROM products WHERE product_type = 'spu'").first();
        const activeCount = await db.prepare("SELECT COUNT(*) as total FROM products WHERE status = 'active'").first();

        logger.info('获取统计数据');
        return wrapResponse({
          code: 200,
          msg: 'success',
          data: {
            totalProducts: (podCount?.total || 0) + (spuCount?.total || 0),
            podCount: podCount?.total || 0,
            spuCount: spuCount?.total || 0,
            activeCount: activeCount?.total || 0,
          }
        });
      }

      // 404 兜底
      return wrapResponse({ code: 404, msg: '接口不存在' }, 404);
    } catch (err) {
      return wrapResponse({ code: 500, msg: '服务器内部错误', error: err.message }, 500);
    }
  }
};
