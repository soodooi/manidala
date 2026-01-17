// ManiDala Shoplazza Worker - 成品管理
// 表: end_products (字段与 Shoplazza API 一致)

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Shoplazza-Hmac-Sha256, X-Shoplazza-Topic, X-Shoplazza-Shop-Domain",
  "Content-Type": "application/json"
};

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: CORS });

// 调用 Shoplazza API
async function callShoplazza(env, endpoint) {
  const url = `https://${env.SHOPLAZZA_SHOP_NAME}.myshoplaza.com/openapi/2022-01${endpoint}`;
  const res = await fetch(url, {
    headers: { 'Access-Token': env.SHOPLAZZA_ACCESS_TOKEN, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000)
  });
  return res.json();
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS, status: 204 });
    
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const db = env.DB;

    try {
      // GET /api/end-products - 获取列表
      if (method === 'GET' && path === '/api/end-products') {
        const page = parseInt(url.searchParams.get('page') || '1');
        const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
        const offset = (page - 1) * limit;
        
        const [countRes, dataRes] = await Promise.all([
          db.prepare('SELECT COUNT(*) as total FROM end_products').first(),
          db.prepare('SELECT * FROM end_products ORDER BY id DESC LIMIT ? OFFSET ?').bind(limit, offset).all()
        ]);
        
        return json({ code: 200, data: dataRes.results, meta: { page, limit, total: countRes?.total || 0 } });
      }

      // GET /api/end-products/:id - 获取详情
      if (method === 'GET' && path.match(/^\/api\/end-products\/\d+$/)) {
        const id = path.split('/').pop();
        const product = await db.prepare('SELECT * FROM end_products WHERE id = ?').bind(id).first();
        if (!product) return json({ code: 404, msg: '成品不存在' }, 404);
        return json({ code: 200, data: product });
      }

      // POST /api/sync - 从 Shoplazza 同步
      if (method === 'POST' && path === '/api/sync') {
        const body = await request.json().catch(() => ({}));
        const page = parseInt(body.page) || 1;
        const limit = Math.min(parseInt(body.limit) || 50, 100);
        const now = new Date().toISOString();

        const data = await callShoplazza(env, `/products?page=${page}&limit=${limit}`);
        const products = data.products || [];
        
        let created = 0, updated = 0;
        for (const p of products) {
          const raw = JSON.stringify(p);
          const imageSrc = p.image?.src || p.images?.[0]?.src || '';
          const price = parseFloat(p.variants?.[0]?.price || 0);
          const comparePrice = parseFloat(p.variants?.[0]?.compare_at_price || 0);
          const status = p.published_at ? 'active' : 'draft';

          const exists = await db.prepare('SELECT id FROM end_products WHERE shoplazza_id = ?').bind(p.id.toString()).first();
          
          if (exists) {
            await db.prepare(`UPDATE end_products SET title=?, body_html=?, vendor=?, product_type=?, handle=?, tags=?,
              image_src=?, images=?, price=?, compare_at_price=?, variants=?, options=?, published_at=?, status=?,
              raw_data=?, synced_at=?, updated_at=? WHERE shoplazza_id=?`)
              .bind(p.title, p.body_html, p.vendor, p.product_type, p.handle, p.tags,
                imageSrc, JSON.stringify(p.images), price, comparePrice, JSON.stringify(p.variants), JSON.stringify(p.options),
                p.published_at, status, raw, now, now, p.id.toString()).run();
            updated++;
          } else {
            await db.prepare(`INSERT INTO end_products (shoplazza_id, title, body_html, vendor, product_type, handle, tags,
              image_src, images, price, compare_at_price, variants, options, published_at, status, raw_data, synced_at, created_at, updated_at)
              VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
              .bind(p.id.toString(), p.title, p.body_html, p.vendor, p.product_type, p.handle, p.tags,
                imageSrc, JSON.stringify(p.images), price, comparePrice, JSON.stringify(p.variants), JSON.stringify(p.options),
                p.published_at, status, raw, now, now, now).run();
            created++;
          }
        }

        return json({ code: 200, msg: '同步完成', data: { created, updated, total: products.length } });
      }

      // POST /webhook - Shoplazza Webhook
      if (method === 'POST' && path === '/webhook') {
        const topic = request.headers.get('X-Shoplazza-Topic');
        const payload = await request.text();
        const now = new Date().toISOString();
        
        // 记录 webhook
        await db.prepare('INSERT INTO webhook_logs (topic, payload, created_at) VALUES (?,?,?)')
          .bind(topic, payload, now).run();

        const data = JSON.parse(payload);
        
        if (topic === 'products/create' || topic === 'products/update') {
          const p = data;
          const imageSrc = p.image?.src || p.images?.[0]?.src || '';
          const price = parseFloat(p.variants?.[0]?.price || 0);
          const status = p.published_at ? 'active' : 'draft';

          await db.prepare(`INSERT INTO end_products (shoplazza_id, title, body_html, vendor, product_type, image_src, price, status, raw_data, synced_at, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(shoplazza_id) DO UPDATE SET title=excluded.title, body_html=excluded.body_html,
            image_src=excluded.image_src, price=excluded.price, status=excluded.status, raw_data=excluded.raw_data, synced_at=excluded.synced_at, updated_at=excluded.updated_at`)
            .bind(p.id.toString(), p.title, p.body_html, p.vendor, p.product_type, imageSrc, price, status, JSON.stringify(p), now, now, now).run();
        }
        
        if (topic === 'products/delete') {
          await db.prepare('DELETE FROM end_products WHERE shoplazza_id = ?').bind(data.id.toString()).run();
        }

        return json({ success: true, topic });
      }

      // GET /api/sync/status - 同步状态
      if (method === 'GET' && path === '/api/sync/status') {
        const total = await db.prepare('SELECT COUNT(*) as c FROM end_products').first();
        const active = await db.prepare("SELECT COUNT(*) as c FROM end_products WHERE status = 'active'").first();
        const last = await db.prepare('SELECT synced_at FROM end_products ORDER BY synced_at DESC LIMIT 1').first();
        
        return json({ code: 200, data: {
          totalProducts: total?.c || 0,
          syncedProducts: active?.c || 0,
          lastSyncAt: last?.synced_at || null
        }});
      }

      // GET /health
      if (path === '/health') return json({ status: 'ok', worker: 'manidala-shoplazza' });

      return json({ code: 404, msg: 'Not Found' }, 404);
    } catch (e) {
      console.error(e);
      return json({ code: 500, msg: e.message }, 500);
    }
  }
};
