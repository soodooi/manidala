// ManiDala SDS Worker - 基础产品管理
// 表: base_products (字段与 SDS API 一致)

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json"
};

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: CORS });

// MD5 实现
function md5(str) {
  const rotl = (v, s) => (v << s) | (v >>> (32 - s));
  const add = (x, y) => { const l = (x & 0xFFFF) + (y & 0xFFFF); return ((x >> 16) + (y >> 16) + (l >> 16)) << 16 | (l & 0xFFFF); };
  const cmn = (q, a, b, x, s, t) => add(rotl(add(add(a, q), add(x, t)), s), b);
  const ff = (a, b, c, d, x, s, t) => cmn((b & c) | (~b & d), a, b, x, s, t);
  const gg = (a, b, c, d, x, s, t) => cmn((b & d) | (c & ~d), a, b, x, s, t);
  const hh = (a, b, c, d, x, s, t) => cmn(b ^ c ^ d, a, b, x, s, t);
  const ii = (a, b, c, d, x, s, t) => cmn(c ^ (b | ~d), a, b, x, s, t);
  const toHex = v => { let h = ''; for (let i = 0; i < 4; i++) h += ((v >> i * 8) & 0xFF).toString(16).padStart(2, '0'); return h; };
  
  const x = [];
  for (let i = 0; i < str.length * 8; i += 8) x[i >> 5] |= (str.charCodeAt(i / 8) & 0xFF) << (i % 32);
  x[str.length >> 2] |= 0x80 << ((str.length % 4) * 8);
  x[(((str.length + 8) >> 6) * 16) + 14] = str.length * 8;
  
  let [a, b, c, d] = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476];
  for (let i = 0; i < x.length; i += 16) {
    const [oa, ob, oc, od] = [a, b, c, d];
    a=ff(a,b,c,d,x[i],7,0xD76AA478);d=ff(d,a,b,c,x[i+1],12,0xE8C7B756);c=ff(c,d,a,b,x[i+2],17,0x242070DB);b=ff(b,c,d,a,x[i+3],22,0xC1BDCEEE);
    a=ff(a,b,c,d,x[i+4],7,0xF57C0FAF);d=ff(d,a,b,c,x[i+5],12,0x4787C62A);c=ff(c,d,a,b,x[i+6],17,0xA8304613);b=ff(b,c,d,a,x[i+7],22,0xFD469501);
    a=ff(a,b,c,d,x[i+8],7,0x698098D8);d=ff(d,a,b,c,x[i+9],12,0x8B44F7AF);c=ff(c,d,a,b,x[i+10],17,0xFFFF5BB1);b=ff(b,c,d,a,x[i+11],22,0x895CD7BE);
    a=ff(a,b,c,d,x[i+12],7,0x6B901122);d=ff(d,a,b,c,x[i+13],12,0xFD987193);c=ff(c,d,a,b,x[i+14],17,0xA679438E);b=ff(b,c,d,a,x[i+15],22,0x49B40821);
    a=gg(a,b,c,d,x[i+1],5,0xF61E2562);d=gg(d,a,b,c,x[i+6],9,0xC040B340);c=gg(c,d,a,b,x[i+11],14,0x265E5A51);b=gg(b,c,d,a,x[i],20,0xE9B6C7AA);
    a=gg(a,b,c,d,x[i+5],5,0xD62F105D);d=gg(d,a,b,c,x[i+10],9,0x02441453);c=gg(c,d,a,b,x[i+15],14,0xD8A1E681);b=gg(b,c,d,a,x[i+4],20,0xE7D3FBC8);
    a=gg(a,b,c,d,x[i+9],5,0x21E1CDE6);d=gg(d,a,b,c,x[i+14],9,0xC33707D6);c=gg(c,d,a,b,x[i+3],14,0xF4D50D87);b=gg(b,c,d,a,x[i+8],20,0x455A14ED);
    a=gg(a,b,c,d,x[i+13],5,0xA9E3E905);d=gg(d,a,b,c,x[i+2],9,0xFCEFA3F8);c=gg(c,d,a,b,x[i+7],14,0x676F02D9);b=gg(b,c,d,a,x[i+12],20,0x8D2A4C8A);
    a=hh(a,b,c,d,x[i+5],4,0xFFFA3942);d=hh(d,a,b,c,x[i+8],11,0x8771F681);c=hh(c,d,a,b,x[i+11],16,0x6D9D6122);b=hh(b,c,d,a,x[i+14],23,0xFDE5380C);
    a=hh(a,b,c,d,x[i+1],4,0xA4BEEA44);d=hh(d,a,b,c,x[i+4],11,0x4BDECFA9);c=hh(c,d,a,b,x[i+7],16,0xF6BB4B60);b=hh(b,c,d,a,x[i+10],23,0xBEBFBC70);
    a=hh(a,b,c,d,x[i+13],4,0x289B7EC6);d=hh(d,a,b,c,x[i],11,0xEAA127FA);c=hh(c,d,a,b,x[i+3],16,0xD4EF3085);b=hh(b,c,d,a,x[i+6],23,0x04881D05);
    a=hh(a,b,c,d,x[i+9],4,0xD9D4D039);d=hh(d,a,b,c,x[i+12],11,0xE6DB99E5);c=hh(c,d,a,b,x[i+15],16,0x1FA27CF8);b=hh(b,c,d,a,x[i+2],23,0xC4AC5665);
    a=ii(a,b,c,d,x[i],6,0xF4292244);d=ii(d,a,b,c,x[i+7],10,0x432AFF97);c=ii(c,d,a,b,x[i+14],15,0xAB9423A7);b=ii(b,c,d,a,x[i+5],21,0xFC93A039);
    a=ii(a,b,c,d,x[i+12],6,0x655B59C3);d=ii(d,a,b,c,x[i+3],10,0x8F0CCC92);c=ii(c,d,a,b,x[i+10],15,0xFFEFF47D);b=ii(b,c,d,a,x[i+1],21,0x85845DD1);
    a=ii(a,b,c,d,x[i+8],6,0x6FA87E4F);d=ii(d,a,b,c,x[i+15],10,0xFE2CE6E0);c=ii(c,d,a,b,x[i+6],15,0xA3014314);b=ii(b,c,d,a,x[i+13],21,0x4E0811A1);
    a=ii(a,b,c,d,x[i+4],6,0xF7537E82);d=ii(d,a,b,c,x[i+11],10,0xBD3AF235);c=ii(c,d,a,b,x[i+2],15,0x2AD7D2BB);b=ii(b,c,d,a,x[i+9],21,0xEB86D391);
    a=add(a,oa);b=add(b,ob);c=add(c,oc);d=add(d,od);
  }
  return toHex(a)+toHex(b)+toHex(c)+toHex(d);
}

// SDS 签名
function sdsSign(appId, appSecret, timestamp, params = {}) {
  const sorted = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
  const str = sorted ? `${appId}${sorted}${timestamp}${appSecret}` : `${appId}${timestamp}${appSecret}`;
  return md5(str);
}

// 调用 SDS API
async function callSds(env, endpoint, params = {}) {
  const ts = Date.now().toString();
  const sign = sdsSign(env.SDS_APP_ID, env.SDS_APP_SECRET, ts, params);
  const qs = Object.keys(params).map(k => `${k}=${params[k]}`).join('&');
  const url = `${env.SDS_API_BASE}${endpoint}?${qs}&_appid=${env.SDS_APP_ID}&_timestamp=${ts}&_sign=${sign}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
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
      // GET /api/base-products - 获取列表
      if (method === 'GET' && path === '/api/base-products') {
        const page = parseInt(url.searchParams.get('page') || '1');
        const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
        const offset = (page - 1) * limit;
        
        const [countRes, dataRes] = await Promise.all([
          db.prepare('SELECT COUNT(*) as total FROM base_products').first(),
          db.prepare('SELECT * FROM base_products ORDER BY sds_id DESC LIMIT ? OFFSET ?').bind(limit, offset).all()
        ]);
        
        return json({ code: 200, data: dataRes.results, meta: { page, limit, total: countRes?.total || 0 } });
      }

      // GET /api/products - 推荐系统使用的产品列表（简化格式）
      if (method === 'GET' && path === '/api/products') {
        const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
        
        const dataRes = await db.prepare(`
          SELECT sds_id as product_id, name as title, english_name, 
                 current_price as price, img_url as image_url, thumb_img_url as thumbnail,
                 sku, category_id as category
          FROM base_products 
          WHERE img_url IS NOT NULL
          ORDER BY sds_id DESC 
          LIMIT ?
        `).bind(limit).all();
        
        return json({ code: 200, data: dataRes.results || [] });
      }

      // GET /api/base-products/:id - 获取详情
      if (method === 'GET' && path.match(/^\/api\/base-products\/\d+$/)) {
        const sdsId = path.split('/').pop();
        const product = await db.prepare('SELECT * FROM base_products WHERE sds_id = ?').bind(sdsId).first();
        if (!product) return json({ code: 404, msg: '产品不存在' }, 404);
        return json({ code: 200, data: product });
      }

      // POST /api/sync/list - 同步 SDS 列表（支持指定页码范围）
      if (method === 'POST' && path === '/api/sync/list') {
        const body = await request.json().catch(() => ({}));
        const startPage = parseInt(body.startPage) || 1;
        const endPage = parseInt(body.endPage) || (startPage + (parseInt(body.pages) || 5) - 1);
        const now = new Date().toISOString();
        let created = 0, updated = 0, total = 0;

        console.log(`[SDS Worker] Syncing pages ${startPage} to ${endPage}`);

        for (let p = startPage; p <= endPage; p++) {
          const data = await callSds(env, '/gateway/products', { page: p.toString(), size: '100' });
          if (data.ret) break;
          
          total = data.totalCount || total;
          const items = data.items || [];
          if (!items.length) break;

          for (const item of items) {
            const raw = JSON.stringify(item);
            const exists = await db.prepare('SELECT id FROM base_products WHERE sds_id = ?').bind(item.id).first();
            
            if (exists) {
              await db.prepare(`UPDATE base_products SET name=?, english_name=?, sku=?, img_url=?, thumb_img_url=?, 
                parent_id=?, category_id=?, raw_list_data=?, synced_at=?, updated_at=? WHERE sds_id=?`)
                .bind(item.name, item.english_name, item.sku, item.img_url, item.thumb_img_url,
                  item.parent_id, item.category_id, raw, now, now, item.id).run();
              updated++;
            } else {
              await db.prepare(`INSERT INTO base_products (sds_id, name, english_name, sku, img_url, thumb_img_url,
                parent_id, category_id, raw_list_data, synced_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
                .bind(item.id, item.name, item.english_name, item.sku, item.img_url, item.thumb_img_url,
                  item.parent_id, item.category_id, raw, now, now, now).run();
              created++;
            }
          }
          if (items.length < 100) break;
          await new Promise(r => setTimeout(r, 100)); // 减少延迟
        }

        console.log(`[SDS Worker] Pages ${startPage}-${endPage} done: created=${created}, updated=${updated}`);
        return json({ code: 200, msg: '同步完成', data: { startPage, endPage, created, updated, total } });
      }

      // POST /api/sync/detail - 同步详情
      if (method === 'POST' && path === '/api/sync/detail') {
        const body = await request.json().catch(() => ({}));
        const batchSize = Math.min(parseInt(body.batchSize) || 10, 50);
        const now = new Date().toISOString();
        
        const pending = await db.prepare('SELECT sds_id FROM base_products WHERE has_detail = 0 LIMIT ?').bind(batchSize).all();
        const ids = pending.results?.map(r => r.sds_id) || [];
        
        if (!ids.length) return json({ code: 200, msg: '无待同步详情', data: { synced: 0 } });

        let synced = 0;
        for (const sdsId of ids) {
          const data = await callSds(env, `/gateway/products/${sdsId}`, {});
          if (data.ret) continue;
          
          const raw = JSON.stringify(data);
          await db.prepare(`UPDATE base_products SET cost_price=?, recommended_price=?, current_price=?, original_price=?,
            description=?, weight=?, categories=?, texture=?, subproducts=?, print_areas=?, dimensions=?, images=?,
            raw_detail_data=?, has_detail=1, detail_synced_at=?, updated_at=? WHERE sds_id=?`)
            .bind(data.cost_price, data.recommended_price, data.current_price, data.original_price,
              data.description, data.weight, JSON.stringify(data.categories), JSON.stringify(data.texture),
              JSON.stringify(data.subproducts), JSON.stringify(data.print_areas), JSON.stringify(data.dimensions),
              JSON.stringify(data.images), raw, now, now, sdsId).run();
          synced++;
          await new Promise(r => setTimeout(r, 300));
        }

        const pendingCount = await db.prepare('SELECT COUNT(*) as c FROM base_products WHERE has_detail = 0').first();
        return json({ code: 200, msg: '详情同步完成', data: { synced, pending: pendingCount?.c || 0 } });
      }

      // GET /health
      if (path === '/health') return json({ status: 'ok', worker: 'manidala-sds' });

      return json({ code: 404, msg: 'Not Found' }, 404);
    } catch (e) {
      console.error(e);
      return json({ code: 500, msg: e.message }, 500);
    }
  }
};
