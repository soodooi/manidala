// ============================================
// SDS 产品同步 API - 新版（字段与 SDS 一致）
// 添加到 manidala-admin worker
// ============================================

// ========== 同步 SDS 产品列表到 products 表 ==========
// POST /api/v2/sync/products
// 参数: { pages: 10 }
async function syncSdsProductsList(request, env, config, generateSdsSignature) {
  const body = await request.json().catch(() => ({}));
  const pages = Math.min(Math.max(parseInt(body.pages) || 5, 1), 100);
  
  let created = 0, updated = 0, skipped = 0, totalCount = 0;
  const now = new Date().toISOString();
  
  for (let page = 1; page <= pages; page++) {
    const timestamp = Date.now().toString();
    const requestParams = { page: page.toString(), size: '100' };
    const signature = generateSdsSignature(config.app_id, config.app_secret, timestamp, requestParams);
    
    const url = `${config.api_base}/gateway/products?page=${page}&size=100&_appid=${config.app_id}&_timestamp=${timestamp}&_sign=${signature}`;
    
    console.log(`[SyncList] Page ${page}/${pages}`);
    
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const data = await res.json();
    
    if (data.ret) {
      console.error('[SyncList] API error:', data);
      break;
    }
    
    const items = data.items || [];
    totalCount = data.totalCount || 0;
    
    for (const p of items) {
      try {
        const rawJson = JSON.stringify(p);
        
        // 检查是否存在
        const existing = await env.DB.prepare('SELECT id FROM products WHERE sds_id = ?').bind(p.id).first();
        
        if (existing) {
          // 更新
          await env.DB.prepare(`
            UPDATE products SET
              name = ?, english_name = ?, sku = ?, img_url = ?, thumb_img_url = ?,
              parent_id = ?, category_id = ?, raw_list_data = ?, updated_at = ?, synced_at = ?
            WHERE sds_id = ?
          `).bind(
            p.name || '', p.english_name || '', p.sku || '', p.img_url || '', p.thumbImgUrl || '',
            p.parent_id || null, p.category_id || null, rawJson, now, now,
            p.id
          ).run();
          updated++;
        } else {
          // 插入
          await env.DB.prepare(`
            INSERT INTO products (
              sds_id, name, english_name, sku, img_url, thumb_img_url,
              parent_id, category_id, raw_list_data, has_detail, status, created_at, updated_at, synced_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'active', ?, ?, ?)
          `).bind(
            p.id, p.name || '', p.english_name || '', p.sku || '', p.img_url || '', p.thumbImgUrl || '',
            p.parent_id || null, p.category_id || null, rawJson, now, now, now
          ).run();
          created++;
        }
      } catch (err) {
        console.error(`[SyncList] Error saving ${p.id}:`, err.message);
        skipped++;
      }
    }
    
    if (items.length < 100) break;
    await new Promise(r => setTimeout(r, 100));
  }
  
  return { created, updated, skipped, totalCount };
}

// ========== 补全产品详情 ==========
// POST /api/v2/sync/details
// 参数: { batchSize: 10 }
async function syncSdsProductsDetail(request, env, config, generateSdsSignature) {
  const body = await request.json().catch(() => ({}));
  const batchSize = Math.min(Math.max(parseInt(body.batchSize) || 10, 1), 50);
  
  // 查找没有详情的产品
  const result = await env.DB.prepare(
    'SELECT sds_id FROM products WHERE has_detail = 0 LIMIT ?'
  ).bind(batchSize).all();
  
  const ids = result.results?.map(r => r.sds_id) || [];
  
  if (ids.length === 0) {
    return { synced: 0, failed: 0, message: 'All products have details' };
  }
  
  let synced = 0, failed = 0;
  const now = new Date().toISOString();
  
  for (const sdsId of ids) {
    try {
      const timestamp = Date.now().toString();
      const signature = generateSdsSignature(config.app_id, config.app_secret, timestamp, {});
      
      const url = `${config.api_base}/gateway/products/${sdsId}?_appid=${config.app_id}&_timestamp=${timestamp}&_sign=${signature}`;
      
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      const data = await res.json();
      
      if (data.ret) {
        console.error(`[SyncDetail] API error for ${sdsId}:`, data);
        failed++;
        continue;
      }
      
      const rawJson = JSON.stringify(data);
      
      // 更新详情字段
      await env.DB.prepare(`
        UPDATE products SET
          cost_price = ?, recommended_price = ?, current_price = ?, original_price = ?,
          description = ?, weight = ?,
          categories = ?, texture = ?, subproducts = ?, print_areas = ?, dimensions = ?, images = ?,
          raw_detail_data = ?, has_detail = 1, detail_synced_at = ?, updated_at = ?
        WHERE sds_id = ?
      `).bind(
        data.cost_price || null, data.recommended_price || null, data.currentPrice || null, data.originalPrice || null,
        data.description || '', data.weight || null,
        JSON.stringify(data.categories || []), JSON.stringify(data.texture || null),
        JSON.stringify(data.subproducts || null), JSON.stringify(data.print_areas || []),
        JSON.stringify(data.dimensions || null), JSON.stringify(data.images || []),
        rawJson, now, now,
        sdsId
      ).run();
      
      synced++;
      console.log(`[SyncDetail] ${sdsId} done`);
      
      await new Promise(r => setTimeout(r, 200));
    } catch (err) {
      console.error(`[SyncDetail] Error for ${sdsId}:`, err.message);
      failed++;
    }
  }
  
  return { synced, failed, remaining: ids.length - synced };
}

// ========== 获取产品列表 ==========
// GET /api/v2/products
async function getProducts(request, env) {
  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get('page') || '1');
  const limit = parseInt(url.searchParams.get('limit') || '20');
  const search = url.searchParams.get('search');
  const hasDetail = url.searchParams.get('has_detail');
  const offset = (page - 1) * limit;
  
  let where = 'WHERE 1=1';
  const params = [];
  
  if (search) {
    where += ' AND (name LIKE ? OR sku LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  
  if (hasDetail !== null && hasDetail !== '') {
    where += ' AND has_detail = ?';
    params.push(parseInt(hasDetail));
  }
  
  const countResult = await env.DB.prepare(`SELECT COUNT(*) as total FROM products ${where}`).bind(...params).first();
  const total = countResult?.total || 0;
  
  const sql = `SELECT * FROM products ${where} ORDER BY sds_id DESC LIMIT ? OFFSET ?`;
  const result = await env.DB.prepare(sql).bind(...params, limit, offset).all();
  
  // 解析 JSON 字段
  const products = (result.results || []).map(p => ({
    ...p,
    categories: tryParseJson(p.categories),
    texture: tryParseJson(p.texture),
    subproducts: tryParseJson(p.subproducts),
    print_areas: tryParseJson(p.print_areas),
    dimensions: tryParseJson(p.dimensions),
    images: tryParseJson(p.images),
  }));
  
  return {
    code: 200,
    msg: 'success',
    data: products,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
}

// ========== 获取同步状态 ==========
// GET /api/v2/sync/status
async function getSyncStatus(env) {
  const total = await env.DB.prepare('SELECT COUNT(*) as c FROM products').first();
  const withDetail = await env.DB.prepare('SELECT COUNT(*) as c FROM products WHERE has_detail = 1').first();
  
  return {
    code: 200,
    msg: 'success',
    data: {
      total: total?.c || 0,
      withDetail: withDetail?.c || 0,
      withoutDetail: (total?.c || 0) - (withDetail?.c || 0),
      progress: total?.c > 0 ? Math.round((withDetail?.c || 0) / total.c * 100) : 0
    }
  };
}

function tryParseJson(str) {
  if (!str) return null;
  try { return JSON.parse(str); } catch { return str; }
}

// 导出
module.exports = {
  syncSdsProductsList,
  syncSdsProductsDetail,
  getProducts,
  getSyncStatus
};
