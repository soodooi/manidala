// ============================================
// Shoplazza 同步 Best Practice Worker
// 完整版：API 同步 + Webhook 实时通知
// 
// 功能：
// 1. API 方式获取产品列表和详情
// 2. Webhook 接收产品创建/更新/删除事件
// 3. Webhook 接收订单创建/更新/支付事件
// 4. HMAC-SHA256 签名验证
// 5. 同步到本地数据库（designs 表）
// ============================================

// ============================================
// 工具函数
// ============================================
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Shoplazza-Hmac-Sha256, X-Shoplazza-Topic, X-Shoplazza-Shop-Domain'
    }
  });
}

function htmlResponse(html) {
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

// HMAC-SHA256 签名验证（Shoplazza Webhook）
async function verifyWebhookSignature(payload, signature, secret) {
  if (!signature || !secret) {
    console.log('[Webhook] Missing signature or secret');
    return false;
  }
  
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    
    const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
    const computedSignature = btoa(String.fromCharCode(...new Uint8Array(signatureBuffer)));
    
    const isValid = computedSignature === signature;
    console.log('[Webhook] Signature valid:', isValid);
    return isValid;
  } catch (e) {
    console.error('[Webhook] Verification error:', e.message);
    return false;
  }
}

// ============================================
// 配置
// ============================================
function getConfig(env) {
  return {
    shop_name: env.SHOPLAZZA_SHOP_NAME || 'manidala',
    access_token: env.SHOPLAZZA_ACCESS_TOKEN || '',
    webhook_secret: env.SHOPLAZZA_WEBHOOK_SECRET || '',
    api_version: '2022-01'
  };
}

// ============================================
// Shoplazza API 调用
// ============================================
async function callShoplazzaApi(config, endpoint, method = 'GET', body = null) {
  if (!config.shop_name || !config.access_token) {
    throw new Error('Shoplazza 配置缺失');
  }
  
  const url = `https://${config.shop_name}.myshoplaza.com${endpoint}`;
  console.log('[Shoplazza] Calling:', method, url);
  
  const options = {
    method,
    headers: {
      'Access-Token': config.access_token,
      'Content-Type': 'application/json'
    },
    signal: AbortSignal.timeout(30000)
  };
  
  if (body && (method === 'POST' || method === 'PUT')) {
    options.body = JSON.stringify(body);
  }
  
  const response = await fetch(url, options);
  const text = await response.text();
  
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { status: response.status, ok: false, error: text.substring(0, 500) };
  }
  
  return { status: response.status, ok: response.ok, data };
}


// ============================================
// Webhook 处理函数
// ============================================

// 处理产品创建
async function handleProductCreate(data, env) {
  console.log('[Webhook] Product created:', data.id);
  if (!env.DB) return { processed: false, error: 'No DB' };
  
  try {
    const product = data;
    const now = new Date().toISOString();
    const thumbnail = product.image?.src || product.images?.[0]?.src || '';
    const price = parseFloat(product.variants?.[0]?.price || 0);
    const status = product.published_at ? 1 : 0;
    
    // 检查是否已存在
    const existing = await env.DB.prepare(
      'SELECT id FROM designs WHERE external_id = ?'
    ).bind(product.id.toString()).first();
    
    if (existing) {
      return await handleProductUpdate(data, env);
    }
    
    await env.DB.prepare(`
      INSERT INTO designs 
      (external_id, name, description, preview_image, thumbnail, price, currency, status, factory_code, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      product.id.toString(),
      product.title || '',
      product.body_html || '',
      thumbnail,
      thumbnail,
      price,
      'USD',
      status,
      'shoplazza',
      now,
      now
    ).run();
    
    return { processed: true, action: 'created' };
  } catch (e) {
    console.error('[Webhook] Create error:', e.message);
    return { processed: false, error: e.message };
  }
}

// 处理产品更新
async function handleProductUpdate(data, env) {
  console.log('[Webhook] Product updated:', data.id);
  if (!env.DB) return { processed: false, error: 'No DB' };
  
  try {
    const product = data;
    const now = new Date().toISOString();
    const thumbnail = product.image?.src || product.images?.[0]?.src || '';
    const price = parseFloat(product.variants?.[0]?.price || 0);
    const status = product.published_at ? 1 : 0;
    
    const existing = await env.DB.prepare(
      'SELECT id FROM designs WHERE external_id = ?'
    ).bind(product.id.toString()).first();
    
    if (existing) {
      await env.DB.prepare(`
        UPDATE designs 
        SET name = ?, description = ?, preview_image = ?, thumbnail = ?, 
            price = ?, status = ?, updated_at = ?
        WHERE id = ?
      `).bind(
        product.title || '',
        product.body_html || '',
        thumbnail,
        thumbnail,
        price,
        status,
        now,
        existing.id
      ).run();
      return { processed: true, action: 'updated' };
    } else {
      return await handleProductCreate(data, env);
    }
  } catch (e) {
    console.error('[Webhook] Update error:', e.message);
    return { processed: false, error: e.message };
  }
}

// 处理产品删除
async function handleProductDelete(data, env) {
  console.log('[Webhook] Product deleted:', data.id);
  if (!env.DB) return { processed: false, error: 'No DB' };
  
  try {
    const now = new Date().toISOString();
    await env.DB.prepare(`
      UPDATE designs SET status = 2, updated_at = ? WHERE external_id = ?
    `).bind(now, data.id.toString()).run();
    return { processed: true, action: 'deleted' };
  } catch (e) {
    console.error('[Webhook] Delete error:', e.message);
    return { processed: false, error: e.message };
  }
}

// 处理订单创建
async function handleOrderCreate(data, env) {
  console.log('[Webhook] Order created:', data.id);
  if (!env.DB) return { processed: false, error: 'No DB' };
  
  try {
    const order = data;
    const now = new Date().toISOString();
    
    // 检查是否已存在
    const existing = await env.DB.prepare(
      'SELECT id FROM orders WHERE shoplazza_id = ?'
    ).bind(order.id.toString()).first();
    
    if (existing) {
      return await handleOrderUpdate(data, env);
    }
    
    // 提取客户信息
    const customerName = order.customer?.first_name 
      ? `${order.customer.first_name} ${order.customer.last_name || ''}`.trim()
      : order.shipping_address?.name || '';
    
    await env.DB.prepare(`
      INSERT INTO orders 
      (shoplazza_id, order_number, email, phone, customer_name, total_price, subtotal_price, currency, 
       financial_status, fulfillment_status, line_items, shipping_address, billing_address, note, tags, 
       created_at, updated_at, paid_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      order.id.toString(),
      order.order_number || order.name || '',
      order.email || order.customer?.email || '',
      order.phone || order.shipping_address?.phone || '',
      customerName,
      parseFloat(order.total_price || 0),
      parseFloat(order.subtotal_price || 0),
      order.currency || 'USD',
      order.financial_status || 'pending',
      order.fulfillment_status || 'unfulfilled',
      JSON.stringify(order.line_items || []),
      JSON.stringify(order.shipping_address || {}),
      JSON.stringify(order.billing_address || {}),
      order.note || '',
      order.tags || '',
      order.created_at || now,
      now,
      order.financial_status === 'paid' ? now : null
    ).run();
    
    return { processed: true, action: 'order_created', order_number: order.order_number || order.name };
  } catch (e) {
    console.error('[Webhook] Order create error:', e.message);
    return { processed: false, error: e.message };
  }
}

// 处理订单更新
async function handleOrderUpdate(data, env) {
  console.log('[Webhook] Order updated:', data.id);
  if (!env.DB) return { processed: false, error: 'No DB' };
  
  try {
    const order = data;
    const now = new Date().toISOString();
    
    const existing = await env.DB.prepare(
      'SELECT id FROM orders WHERE shoplazza_id = ?'
    ).bind(order.id.toString()).first();
    
    if (!existing) {
      return await handleOrderCreate(data, env);
    }
    
    const customerName = order.customer?.first_name 
      ? `${order.customer.first_name} ${order.customer.last_name || ''}`.trim()
      : order.shipping_address?.name || '';
    
    await env.DB.prepare(`
      UPDATE orders SET
        order_number = ?, email = ?, phone = ?, customer_name = ?, 
        total_price = ?, subtotal_price = ?, currency = ?,
        financial_status = ?, fulfillment_status = ?, 
        line_items = ?, shipping_address = ?, billing_address = ?,
        note = ?, tags = ?, updated_at = ?
      WHERE id = ?
    `).bind(
      order.order_number || order.name || '',
      order.email || order.customer?.email || '',
      order.phone || order.shipping_address?.phone || '',
      customerName,
      parseFloat(order.total_price || 0),
      parseFloat(order.subtotal_price || 0),
      order.currency || 'USD',
      order.financial_status || 'pending',
      order.fulfillment_status || 'unfulfilled',
      JSON.stringify(order.line_items || []),
      JSON.stringify(order.shipping_address || {}),
      JSON.stringify(order.billing_address || {}),
      order.note || '',
      order.tags || '',
      now,
      existing.id
    ).run();
    
    return { processed: true, action: 'order_updated', order_number: order.order_number || order.name };
  } catch (e) {
    console.error('[Webhook] Order update error:', e.message);
    return { processed: false, error: e.message };
  }
}

// 处理订单支付
async function handleOrderPaid(data, env) {
  console.log('[Webhook] Order paid:', data.id);
  if (!env.DB) return { processed: false, error: 'No DB' };
  
  try {
    const order = data;
    const now = new Date().toISOString();
    
    const existing = await env.DB.prepare(
      'SELECT id FROM orders WHERE shoplazza_id = ?'
    ).bind(order.id.toString()).first();
    
    if (!existing) {
      // 如果订单不存在，先创建
      const createResult = await handleOrderCreate(data, env);
      if (!createResult.processed) return createResult;
    }
    
    await env.DB.prepare(`
      UPDATE orders SET financial_status = 'paid', paid_at = ?, updated_at = ?
      WHERE shoplazza_id = ?
    `).bind(now, now, order.id.toString()).run();
    
    return { processed: true, action: 'order_paid', order_number: order.order_number || order.name };
  } catch (e) {
    console.error('[Webhook] Order paid error:', e.message);
    return { processed: false, error: e.message };
  }
}

// 处理订单取消
async function handleOrderCancelled(data, env) {
  console.log('[Webhook] Order cancelled:', data.id);
  if (!env.DB) return { processed: false, error: 'No DB' };
  
  try {
    const order = data;
    const now = new Date().toISOString();
    
    await env.DB.prepare(`
      UPDATE orders SET financial_status = 'cancelled', cancelled_at = ?, updated_at = ?
      WHERE shoplazza_id = ?
    `).bind(now, now, order.id.toString()).run();
    
    return { processed: true, action: 'order_cancelled' };
  } catch (e) {
    console.error('[Webhook] Order cancel error:', e.message);
    return { processed: false, error: e.message };
  }
}

// 处理订单完成
async function handleOrderFinished(data, env) {
  console.log('[Webhook] Order finished:', data.id);
  if (!env.DB) return { processed: false, error: 'No DB' };
  
  try {
    const order = data;
    const now = new Date().toISOString();
    
    await env.DB.prepare(`
      UPDATE orders SET fulfillment_status = 'fulfilled', closed_at = ?, updated_at = ?
      WHERE shoplazza_id = ?
    `).bind(now, now, order.id.toString()).run();
    
    return { processed: true, action: 'order_finished' };
  } catch (e) {
    console.error('[Webhook] Order finish error:', e.message);
    return { processed: false, error: e.message };
  }
}


// ============================================
// Worker 主入口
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
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, X-Shoplazza-Hmac-Sha256, X-Shoplazza-Topic, X-Shoplazza-Shop-Domain'
        }
      });
    }
    
    // 首页
    if (path === '/' || path === '') {
      return htmlResponse(getTestPage());
    }
    
    // 健康检查
    if (path === '/health') {
      return jsonResponse({ status: 'ok', timestamp: new Date().toISOString() });
    }
    
    // ========== Webhook 端点 ==========
    if (path === '/webhook' && request.method === 'POST') {
      try {
        const config = getConfig(env);
        const rawBody = await request.text();
        const signature = request.headers.get('X-Shoplazza-Hmac-Sha256');
        const topic = request.headers.get('X-Shoplazza-Topic');
        const shopDomain = request.headers.get('X-Shoplazza-Shop-Domain');
        
        console.log('[Webhook] Received:', topic, 'from', shopDomain);
        
        // 验证签名（如果配置了 secret）
        if (config.webhook_secret) {
          const isValid = await verifyWebhookSignature(rawBody, signature, config.webhook_secret);
          if (!isValid) {
            console.error('[Webhook] Invalid signature');
            return jsonResponse({ error: 'Invalid signature' }, 401);
          }
        }
        
        // 解析数据
        let data;
        try {
          data = JSON.parse(rawBody);
        } catch (e) {
          return jsonResponse({ error: 'Invalid JSON' }, 400);
        }
        
        // 记录 Webhook 日志
        if (env.DB) {
          try {
            await env.DB.prepare(`
              INSERT INTO webhook_logs (topic, shop_domain, payload, signature, status, created_at)
              VALUES (?, ?, ?, ?, ?, ?)
            `).bind(topic, shopDomain, rawBody.substring(0, 10000), signature, 'received', new Date().toISOString()).run();
          } catch (e) {
            console.log('[Webhook] Log table may not exist:', e.message);
          }
        }
        
        // 处理不同类型的 Webhook
        let result = { processed: false };
        
        if (topic === 'products/create') {
          result = await handleProductCreate(data, env);
        } else if (topic === 'products/update') {
          result = await handleProductUpdate(data, env);
        } else if (topic === 'products/delete') {
          result = await handleProductDelete(data, env);
        } else if (topic === 'orders/create') {
          result = await handleOrderCreate(data, env);
        } else if (topic === 'orders/update') {
          result = await handleOrderUpdate(data, env);
        } else if (topic === 'orders/paid') {
          result = await handleOrderPaid(data, env);
        } else if (topic === 'orders/cancelled') {
          result = await handleOrderCancelled(data, env);
        } else if (topic === 'orders/finished') {
          result = await handleOrderFinished(data, env);
        } else if (topic === 'orders/fulfilled') {
          result = await handleOrderFinished(data, env);
        } else {
          console.log('[Webhook] Unhandled topic:', topic);
          result = { processed: false, note: 'Unhandled topic' };
        }
        
        return jsonResponse({ success: true, topic, ...result });
      } catch (e) {
        console.error('[Webhook] Error:', e.message);
        return jsonResponse({ error: e.message }, 500);
      }
    }
    
    // Webhook 测试端点（模拟发送）
    if (path === '/webhook/test' && request.method === 'POST') {
      try {
        const body = await request.json();
        const topic = body.topic || 'products/update';
        const data = body.data || { id: 'test-123', title: 'Test Product' };
        
        let result;
        if (topic === 'products/create') {
          result = await handleProductCreate(data, env);
        } else if (topic === 'products/update') {
          result = await handleProductUpdate(data, env);
        } else if (topic === 'products/delete') {
          result = await handleProductDelete(data, env);
        } else if (topic === 'orders/create') {
          result = await handleOrderCreate(data, env);
        } else if (topic === 'orders/update') {
          result = await handleOrderUpdate(data, env);
        } else if (topic === 'orders/paid') {
          result = await handleOrderPaid(data, env);
        } else if (topic === 'orders/cancelled') {
          result = await handleOrderCancelled(data, env);
        } else {
          result = { processed: false, note: 'Unknown topic' };
        }
        
        return jsonResponse({ ok: true, topic, result });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // Webhook 日志查询
    if (path === '/api/webhooks/logs') {
      try {
        if (!env.DB) return jsonResponse({ ok: false, error: '数据库未配置' }, 500);
        
        const limit = parseInt(url.searchParams.get('limit') || '50');
        const logs = await env.DB.prepare(
          'SELECT * FROM webhook_logs ORDER BY id DESC LIMIT ?'
        ).bind(limit).all().catch(() => ({ results: [] }));
        
        return jsonResponse({ ok: true, data: logs.results || [] });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // ========== Webhook 管理 API (Shoplazza 2020-01) ==========
    
    // 获取已注册的 Webhooks 列表
    if (path === '/api/webhooks' && request.method === 'GET') {
      try {
        const config = getConfig(env);
        // Webhook API 使用 2020-01 版本
        const result = await callShoplazzaApi(config, '/openapi/2020-01/webhooks');
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 创建/注册新的 Webhook
    if (path === '/api/webhooks' && request.method === 'POST') {
      try {
        const config = getConfig(env);
        const body = await request.json();
        
        // 必须提供 topic 和 address
        if (!body.topic || !body.address) {
          return jsonResponse({ ok: false, error: '缺少 topic 或 address 参数' }, 400);
        }
        
        // Shoplazza Webhook API 直接使用字段，不需要嵌套
        const webhookData = {
          topic: body.topic,
          address: body.address,
          format: body.format || 'json'
        };
        
        const result = await callShoplazzaApi(config, '/openapi/2020-01/webhooks', 'POST', webhookData);
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 删除 Webhook
    if (path.match(/^\/api\/webhooks\/\d+$/) && request.method === 'DELETE') {
      try {
        const webhookId = path.split('/').pop();
        const config = getConfig(env);
        const result = await callShoplazzaApi(config, `/openapi/2020-01/webhooks/${webhookId}`, 'DELETE');
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 获取单个 Webhook 详情
    if (path.match(/^\/api\/webhooks\/\d+$/) && request.method === 'GET') {
      try {
        const webhookId = path.split('/').pop();
        const config = getConfig(env);
        const result = await callShoplazzaApi(config, `/openapi/2020-01/webhooks/${webhookId}`);
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 批量注册常用 Webhooks（便捷接口）
    if (path === '/api/webhooks/register-all' && request.method === 'POST') {
      try {
        const config = getConfig(env);
        const body = await request.json().catch(() => ({}));
        const callbackUrl = body.callbackUrl || `${url.origin}/webhook`;
        
        // 要注册的 Webhook topics
        const topics = [
          'products/create', 'products/update', 'products/delete',
          'orders/create', 'orders/update', 'orders/paid', 'orders/cancelled', 'orders/fulfilled'
        ];
        
        const results = [];
        for (const topic of topics) {
          try {
            const webhookData = {
              topic,
              address: callbackUrl,
              format: 'json'
            };
            const result = await callShoplazzaApi(config, '/openapi/2020-01/webhooks', 'POST', webhookData);
            results.push({ topic, success: result.ok, data: result.data, error: result.error });
            // 避免请求过快
            await new Promise(r => setTimeout(r, 300));
          } catch (e) {
            results.push({ topic, success: false, error: e.message });
          }
        }
        
        const successCount = results.filter(r => r.success).length;
        return jsonResponse({
          ok: true,
          message: `注册完成: ${successCount}/${topics.length} 成功`,
          callbackUrl,
          results
        });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 删除所有 Webhooks
    if (path === '/api/webhooks/delete-all' && request.method === 'DELETE') {
      try {
        const config = getConfig(env);
        
        // 先获取所有 webhooks
        const listResult = await callShoplazzaApi(config, '/openapi/2020-01/webhooks');
        if (!listResult.ok || !listResult.data?.webhooks) {
          return jsonResponse({ ok: false, error: '获取 Webhook 列表失败', detail: listResult });
        }
        
        const webhooks = listResult.data.webhooks;
        const results = [];
        
        for (const webhook of webhooks) {
          try {
            const result = await callShoplazzaApi(config, `/openapi/2020-01/webhooks/${webhook.id}`, 'DELETE');
            results.push({ id: webhook.id, topic: webhook.topic, success: result.ok || result.status === 200 });
            await new Promise(r => setTimeout(r, 200));
          } catch (e) {
            results.push({ id: webhook.id, topic: webhook.topic, success: false, error: e.message });
          }
        }
        
        const successCount = results.filter(r => r.success).length;
        return jsonResponse({
          ok: true,
          message: `删除完成: ${successCount}/${webhooks.length}`,
          results
        });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }

    
    // ========== API 端点 ==========
    
    // 配置测试
    if (path === '/api/test/config') {
      const config = getConfig(env);
      return jsonResponse({
        success: !!config.shop_name && !!config.access_token,
        shop_name: config.shop_name,
        has_token: !!config.access_token,
        has_webhook_secret: !!config.webhook_secret,
        api_version: config.api_version
      });
    }
    
    // 店铺信息
    if (path === '/api/shop') {
      try {
        const config = getConfig(env);
        const result = await callShoplazzaApi(config, '/openapi/2022-01/shop');
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 获取产品列表
    if (path === '/api/products' && request.method === 'GET') {
      try {
        const config = getConfig(env);
        const page = url.searchParams.get('page') || '1';
        const limit = url.searchParams.get('limit') || '50';
        const result = await callShoplazzaApi(config, `/openapi/2022-01/products?page=${page}&limit=${limit}`);
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 获取产品详情
    if (path.startsWith('/api/products/') && request.method === 'GET') {
      try {
        const productId = path.split('/').pop();
        const config = getConfig(env);
        const result = await callShoplazzaApi(config, `/openapi/2022-01/products/${productId}`);
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 同步产品到数据库
    if (path === '/api/sync' && request.method === 'POST') {
      try {
        const config = getConfig(env);
        const body = await request.json().catch(() => ({}));
        const pages = Math.min(body.pages || 1, 10);
        const limit = 50;
        const syncAll = body.syncAll || false;
        
        let allProducts = [];
        for (let i = 1; i <= pages; i++) {
          const result = await callShoplazzaApi(config, `/openapi/2022-01/products?page=${i}&limit=${limit}`);
          if (result.ok && result.data?.products) {
            allProducts = allProducts.concat(result.data.products);
          }
          if (!result.data?.products || result.data.products.length < limit) break;
          await new Promise(r => setTimeout(r, 200));
        }
        
        if (!env.DB) {
          return jsonResponse({ ok: false, error: '数据库未配置', fetched: allProducts.length }, 500);
        }
        
        let created = 0, updated = 0, skipped = 0, failed = 0;
        const now = new Date().toISOString();
        
        for (const product of allProducts) {
          try {
            const existing = await env.DB.prepare(
              'SELECT id FROM designs WHERE external_id = ?'
            ).bind(product.id.toString()).first();
            
            const thumbnail = product.image?.src || product.images?.[0]?.src || '';
            const price = parseFloat(product.variants?.[0]?.price || 0);
            const status = product.published_at ? 1 : 0;
            
            if (existing) {
              if (syncAll) {
                await env.DB.prepare(`
                  UPDATE designs SET name = ?, description = ?, preview_image = ?, thumbnail = ?, price = ?, status = ?, updated_at = ?
                  WHERE id = ?
                `).bind(product.title || '', product.body_html || '', thumbnail, thumbnail, price, status, now, existing.id).run();
                updated++;
              } else {
                skipped++;
              }
            } else {
              await env.DB.prepare(`
                INSERT INTO designs (external_id, name, description, preview_image, thumbnail, price, currency, status, factory_code, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              `).bind(product.id.toString(), product.title || '', product.body_html || '', thumbnail, thumbnail, price, 'USD', status, 'shoplazza', now, now).run();
              created++;
            }
          } catch (err) {
            console.error('[Sync] Error:', product.id, err.message);
            failed++;
          }
        }
        
        return jsonResponse({
          ok: true,
          synced: created + updated,
          added: created,
          updated: updated,
          skipped: skipped,
          failed: failed,
          message: `同步完成: 新增 ${created}, 更新 ${updated}, 跳过 ${skipped}, 失败 ${failed}`
        });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 同步状态
    if (path === '/api/sync/status') {
      try {
        if (!env.DB) return jsonResponse({ ok: false, error: '数据库未配置' }, 500);
        
        const total = await env.DB.prepare("SELECT COUNT(*) as c FROM designs WHERE factory_code = 'shoplazza'").first();
        const active = await env.DB.prepare("SELECT COUNT(*) as c FROM designs WHERE factory_code = 'shoplazza' AND status = 1").first();
        const last = await env.DB.prepare("SELECT updated_at FROM designs WHERE factory_code = 'shoplazza' ORDER BY updated_at DESC LIMIT 1").first();
        
        return jsonResponse({
          ok: true,
          lastSyncAt: last?.updated_at || null,
          totalProducts: total?.c || 0,
          syncedProducts: active?.c || 0
        });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // ========== 订单 API ==========
    
    // 从 Shoplazza 获取订单列表
    if (path === '/api/orders/shoplazza' && request.method === 'GET') {
      try {
        const config = getConfig(env);
        const page = url.searchParams.get('page') || '1';
        const limit = url.searchParams.get('limit') || '50';
        const status = url.searchParams.get('status') || '';
        let endpoint = `/openapi/2022-01/orders?page=${page}&limit=${limit}`;
        if (status) endpoint += `&financial_status=${status}`;
        const result = await callShoplazzaApi(config, endpoint);
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 从 Shoplazza 获取订单详情
    if (path.match(/^\/api\/orders\/shoplazza\/[^/]+$/) && request.method === 'GET') {
      try {
        const orderId = path.split('/').pop();
        const config = getConfig(env);
        const result = await callShoplazzaApi(config, `/openapi/2022-01/orders/${orderId}`);
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 同步订单到数据库
    if (path === '/api/orders/sync' && request.method === 'POST') {
      try {
        const config = getConfig(env);
        const body = await request.json().catch(() => ({}));
        const pages = Math.min(body.pages || 1, 5);
        const limit = 50;
        
        let allOrders = [];
        for (let i = 1; i <= pages; i++) {
          const result = await callShoplazzaApi(config, `/openapi/2022-01/orders?page=${i}&limit=${limit}`);
          if (result.ok && result.data?.orders) {
            allOrders = allOrders.concat(result.data.orders);
          }
          if (!result.data?.orders || result.data.orders.length < limit) break;
          await new Promise(r => setTimeout(r, 200));
        }
        
        if (!env.DB) {
          return jsonResponse({ ok: false, error: '数据库未配置', fetched: allOrders.length }, 500);
        }
        
        let created = 0, updated = 0, failed = 0;
        
        for (const order of allOrders) {
          try {
            const result = await handleOrderCreate(order, env);
            if (result.action === 'order_created') created++;
            else if (result.action === 'order_updated') updated++;
          } catch (err) {
            console.error('[Sync] Order error:', order.id, err.message);
            failed++;
          }
        }
        
        return jsonResponse({
          ok: true,
          synced: created + updated,
          added: created,
          updated: updated,
          failed: failed,
          message: `订单同步完成: 新增 ${created}, 更新 ${updated}, 失败 ${failed}`
        });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 本地订单列表
    if (path === '/api/orders' && request.method === 'GET') {
      try {
        if (!env.DB) return jsonResponse({ ok: false, error: '数据库未配置' }, 500);
        
        const page = parseInt(url.searchParams.get('page') || '1');
        const limit = parseInt(url.searchParams.get('limit') || '20');
        const status = url.searchParams.get('status') || '';
        const search = url.searchParams.get('search') || '';
        const offset = (page - 1) * limit;
        
        let where = 'WHERE 1=1';
        const params = [];
        
        if (status) {
          where += ' AND financial_status = ?';
          params.push(status);
        }
        if (search) {
          where += ' AND (order_number LIKE ? OR customer_name LIKE ? OR email LIKE ?)';
          params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }
        
        const countResult = await env.DB.prepare(`SELECT COUNT(*) as total FROM orders ${where}`).bind(...params).first();
        const orders = await env.DB.prepare(`SELECT * FROM orders ${where} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...params, limit, offset).all();
        
        const data = (orders.results || []).map(o => ({
          id: o.id,
          shoplazzaId: o.shoplazza_id,
          orderNumber: o.order_number,
          customerName: o.customer_name,
          email: o.email,
          totalPrice: o.total_price,
          currency: o.currency,
          financialStatus: o.financial_status,
          fulfillmentStatus: o.fulfillment_status,
          lineItems: JSON.parse(o.line_items || '[]'),
          createdAt: o.created_at,
          paidAt: o.paid_at
        }));
        
        return jsonResponse({
          ok: true,
          data,
          meta: { page, limit, total: countResult?.total || 0, totalPages: Math.ceil((countResult?.total || 0) / limit) }
        });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 本地订单详情
    if (path.match(/^\/api\/orders\/\d+$/) && request.method === 'GET') {
      try {
        if (!env.DB) return jsonResponse({ ok: false, error: '数据库未配置' }, 500);
        
        const orderId = path.split('/').pop();
        const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
        
        if (!order) {
          return jsonResponse({ ok: false, error: '订单不存在' }, 404);
        }
        
        return jsonResponse({
          ok: true,
          data: {
            ...order,
            lineItems: JSON.parse(order.line_items || '[]'),
            shippingAddress: JSON.parse(order.shipping_address || '{}'),
            billingAddress: JSON.parse(order.billing_address || '{}')
          }
        });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 订单统计
    if (path === '/api/orders/stats') {
      try {
        if (!env.DB) return jsonResponse({ ok: false, error: '数据库未配置' }, 500);
        
        const total = await env.DB.prepare('SELECT COUNT(*) as c FROM orders').first();
        const pending = await env.DB.prepare("SELECT COUNT(*) as c FROM orders WHERE financial_status = 'pending'").first();
        const paid = await env.DB.prepare("SELECT COUNT(*) as c FROM orders WHERE financial_status = 'paid'").first();
        const cancelled = await env.DB.prepare("SELECT COUNT(*) as c FROM orders WHERE financial_status = 'cancelled'").first();
        const revenue = await env.DB.prepare("SELECT SUM(total_price) as sum FROM orders WHERE financial_status = 'paid'").first();
        
        return jsonResponse({
          ok: true,
          data: {
            total: total?.c || 0,
            pending: pending?.c || 0,
            paid: paid?.c || 0,
            cancelled: cancelled?.c || 0,
            revenue: revenue?.sum || 0
          }
        });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    // 成品列表
    if (path === '/api/end-products') {
      try {
        if (!env.DB) return jsonResponse({ ok: false, error: '数据库未配置' }, 500);
        
        const page = parseInt(url.searchParams.get('page') || '1');
        const limit = parseInt(url.searchParams.get('limit') || '20');
        const search = url.searchParams.get('search') || '';
        const status = url.searchParams.get('status');
        const offset = (page - 1) * limit;
        
        let where = "WHERE factory_code = 'shoplazza'";
        const params = [];
        
        if (status !== null && status !== '') {
          where += ' AND status = ?';
          params.push(parseInt(status));
        }
        if (search) {
          where += ' AND name LIKE ?';
          params.push(`%${search}%`);
        }
        
        const countResult = await env.DB.prepare(`SELECT COUNT(*) as total FROM designs ${where}`).bind(...params).first();
        const products = await env.DB.prepare(`SELECT * FROM designs ${where} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...params, limit, offset).all();
        
        const data = (products.results || []).map(p => ({
          id: p.id,
          name: p.name,
          price: p.price || 0,
          status: p.status,
          statusText: p.status === 1 ? '已上架' : p.status === 2 ? '已下架' : '待审核',
          thumbnail: p.thumbnail || p.preview_image,
          shoplazzaId: p.external_id,
          createdAt: p.created_at,
          updatedAt: p.updated_at
        }));
        
        return jsonResponse({
          ok: true,
          data,
          meta: { page, limit, total: countResult?.total || 0, totalPages: Math.ceil((countResult?.total || 0) / limit) }
        });
      } catch (e) {
        return jsonResponse({ ok: false, error: e.message }, 500);
      }
    }
    
    return jsonResponse({ error: 'Not Found', path }, 404);
  }
};


// ============================================
// HTML 测试页面
// ============================================
function getTestPage() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Shoplazza 同步测试 - API + Webhook</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; padding: 20px; min-height: 100vh; }
    .container { max-width: 1200px; margin: 0 auto; }
    h1 { color: #f8fafc; margin-bottom: 8px; font-size: 24px; }
    .subtitle { color: #94a3b8; margin-bottom: 24px; font-size: 14px; }
    .card { background: #1e293b; border-radius: 12px; padding: 20px; margin-bottom: 20px; border: 1px solid #334155; }
    .card h2 { font-size: 16px; margin-bottom: 16px; color: #f1f5f9; display: flex; align-items: center; gap: 8px; }
    .card h2::before { content: ''; width: 4px; height: 16px; background: #3b82f6; border-radius: 2px; }
    .btn { padding: 10px 16px; border: none; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500; margin-right: 8px; margin-bottom: 8px; transition: all 0.2s; }
    .btn-primary { background: #3b82f6; color: white; }
    .btn-primary:hover { background: #2563eb; }
    .btn-success { background: #10b981; color: white; }
    .btn-success:hover { background: #059669; }
    .btn-warning { background: #f59e0b; color: #1e293b; }
    .btn-warning:hover { background: #d97706; }
    .btn-danger { background: #ef4444; color: white; }
    .btn-danger:hover { background: #dc2626; }
    .result { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 16px; margin-top: 16px; max-height: 300px; overflow: auto; }
    .result pre { font-size: 12px; white-space: pre-wrap; color: #94a3b8; }
    .input-group { margin-bottom: 16px; }
    .input-group label { display: block; margin-bottom: 6px; font-size: 14px; color: #94a3b8; }
    .input-group input, .input-group select { width: 100%; padding: 10px 12px; border: 1px solid #334155; border-radius: 8px; background: #0f172a; color: #e2e8f0; font-size: 14px; }
    .input-group input:focus, .input-group select:focus { outline: none; border-color: #3b82f6; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 20px; }
    .log { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 16px; font-family: 'Monaco', monospace; font-size: 12px; max-height: 200px; overflow: auto; }
    .log .info { color: #60a5fa; }
    .log .success { color: #34d399; }
    .log .error { color: #f87171; }
    .log .warn { color: #fbbf24; }
    .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; }
    .badge-blue { background: #1e40af; color: #93c5fd; }
    .badge-green { background: #065f46; color: #6ee7b7; }
    .badge-yellow { background: #78350f; color: #fcd34d; }
    .tabs { display: flex; gap: 4px; margin-bottom: 16px; }
    .tab { padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 14px; background: transparent; color: #94a3b8; border: 1px solid transparent; }
    .tab.active { background: #334155; color: #f1f5f9; border-color: #475569; }
    .tab:hover:not(.active) { background: #1e293b; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🛒 Shoplazza 同步测试</h1>
    <p class="subtitle">API 同步 + Webhook 实时通知 | Best Practice</p>
    
    <div class="grid">
      <!-- 配置测试 -->
      <div class="card">
        <h2>配置测试</h2>
        <button class="btn btn-primary" onclick="testConfig()">测试配置</button>
        <button class="btn btn-success" onclick="getShopInfo()">店铺信息</button>
        <div id="configResult" class="result" style="display:none;"></div>
      </div>
      
      <!-- 产品列表 -->
      <div class="card">
        <h2>获取产品列表</h2>
        <div class="input-group">
          <label>页码 / 数量</label>
          <div style="display:flex;gap:8px;">
            <input type="number" id="page" value="1" min="1" style="width:50%;">
            <input type="number" id="limit" value="10" min="1" max="250" style="width:50%;">
          </div>
        </div>
        <button class="btn btn-success" onclick="getProducts()">获取列表</button>
        <div id="productsResult" class="result" style="display:none;"></div>
      </div>
      
      <!-- 产品详情 -->
      <div class="card">
        <h2>产品详情</h2>
        <div class="input-group">
          <label>产品 ID</label>
          <input type="text" id="productId" placeholder="输入 Shoplazza 产品 ID">
        </div>
        <button class="btn btn-success" onclick="getDetail()">获取详情</button>
        <div id="detailResult" class="result" style="display:none;"></div>
      </div>
      
      <!-- 同步到数据库 -->
      <div class="card">
        <h2>同步到数据库</h2>
        <div class="input-group">
          <label>同步页数 (每页50个)</label>
          <input type="number" id="syncPages" value="1" min="1" max="10">
        </div>
        <button class="btn btn-primary" onclick="syncProducts(false)">增量同步</button>
        <button class="btn btn-warning" onclick="syncProducts(true)">全量覆盖</button>
        <div id="syncResult" class="result" style="display:none;"></div>
      </div>
      
      <!-- Webhook 管理 -->
      <div class="card">
        <h2>Webhook 管理 (Shoplazza API)</h2>
        <button class="btn btn-primary" onclick="listWebhooks()">查看已注册</button>
        <button class="btn btn-success" onclick="registerAllWebhooks()">一键注册全部</button>
        <button class="btn btn-danger" onclick="deleteAllWebhooks()">删除全部</button>
        <div class="input-group" style="margin-top:12px;">
          <label>单独注册 - Topic</label>
          <select id="registerTopic">
            <option value="products/create">products/create</option>
            <option value="products/update">products/update</option>
            <option value="products/delete">products/delete</option>
            <option value="orders/create">orders/create</option>
            <option value="orders/update">orders/update</option>
            <option value="orders/paid">orders/paid</option>
            <option value="orders/cancelled">orders/cancelled</option>
            <option value="orders/fulfilled">orders/fulfilled</option>
          </select>
        </div>
        <button class="btn btn-success" onclick="registerSingleWebhook()">注册此 Webhook</button>
        <div id="webhookMgmtResult" class="result" style="display:none;"></div>
      </div>
      
      <!-- Webhook 测试 -->
      <div class="card">
        <h2>Webhook 测试 (模拟)</h2>
        <div class="input-group">
          <label>事件类型</label>
          <select id="webhookTopic">
            <option value="products/create">products/create</option>
            <option value="products/update">products/update</option>
            <option value="products/delete">products/delete</option>
            <option value="orders/create">orders/create</option>
            <option value="orders/update">orders/update</option>
            <option value="orders/paid">orders/paid</option>
            <option value="orders/cancelled">orders/cancelled</option>
          </select>
        </div>
        <div class="input-group">
          <label>测试数据 (JSON)</label>
          <input type="text" id="webhookData" value='{"id":"test-123","title":"Test Product"}'>
        </div>
        <button class="btn btn-warning" onclick="testWebhook()">模拟 Webhook</button>
        <button class="btn btn-primary" onclick="getWebhookLogs()">查看日志</button>
        <div id="webhookResult" class="result" style="display:none;"></div>
      </div>
      
      <!-- 订单管理 -->
      <div class="card">
        <h2>订单管理</h2>
        <button class="btn btn-success" onclick="getShoplazzaOrders()">Shoplazza订单</button>
        <button class="btn btn-primary" onclick="syncOrders()">同步订单</button>
        <button class="btn btn-success" onclick="getLocalOrders()">本地订单</button>
        <button class="btn btn-warning" onclick="getOrderStats()">订单统计</button>
        <div id="ordersResult" class="result" style="display:none;"></div>
      </div>
      
      <!-- 成品列表 -->
      <div class="card">
        <h2>成品列表 (数据库)</h2>
        <button class="btn btn-success" onclick="getEndProducts()">获取成品</button>
        <button class="btn btn-primary" onclick="getSyncStatus()">同步状态</button>
        <div id="endProductsResult" class="result" style="display:none;"></div>
      </div>
    </div>
    
    <!-- 日志 -->
    <div class="card">
      <h2>操作日志</h2>
      <button class="btn btn-danger" onclick="clearLog()">清空日志</button>
      <div id="log" class="log" style="margin-top:12px;"></div>
    </div>
  </div>
  
  <script>
    function log(msg, type='info') {
      const el = document.getElementById('log');
      const t = new Date().toLocaleTimeString();
      el.innerHTML += '<div class="'+type+'">['+t+'] '+msg+'</div>';
      el.scrollTop = el.scrollHeight;
    }
    function clearLog() { document.getElementById('log').innerHTML = ''; }
    function show(id, data) {
      const el = document.getElementById(id);
      el.style.display = 'block';
      el.innerHTML = '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
    }
    
    async function testConfig() {
      log('测试配置...');
      try {
        const res = await fetch('/api/test/config');
        const data = await res.json();
        show('configResult', data);
        log('配置: ' + (data.success ? '正常 ✓' : '缺失 ✗'), data.success ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function getShopInfo() {
      log('获取店铺信息...');
      try {
        const res = await fetch('/api/shop');
        const data = await res.json();
        show('configResult', data);
        log('店铺: ' + (data.ok ? (data.data?.shop?.name || '成功') : '失败'), data.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function getProducts() {
      const page = document.getElementById('page').value;
      const limit = document.getElementById('limit').value;
      log('获取产品 page=' + page + ' limit=' + limit);
      try {
        const res = await fetch('/api/products?page=' + page + '&limit=' + limit);
        const data = await res.json();
        show('productsResult', data);
        const count = data.data?.products?.length || 0;
        log('产品: ' + count + ' 个', data.ok ? 'success' : 'error');
        if (count > 0) {
          document.getElementById('productId').value = data.data.products[0].id;
        }
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function getDetail() {
      const id = document.getElementById('productId').value;
      if (!id) { log('请输入产品ID', 'warn'); return; }
      log('获取详情: ' + id);
      try {
        const res = await fetch('/api/products/' + id);
        const data = await res.json();
        show('detailResult', data);
        log('详情: ' + (data.ok ? '成功 ✓' : '失败 ✗'), data.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function syncProducts(syncAll) {
      const pages = document.getElementById('syncPages').value;
      log('开始' + (syncAll ? '全量' : '增量') + '同步 ' + pages + ' 页...');
      try {
        const res = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pages: parseInt(pages), syncAll })
        });
        const data = await res.json();
        show('syncResult', data);
        log('同步: ' + (data.ok ? '成功 - ' + data.message : '失败'), data.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function testWebhook() {
      const topic = document.getElementById('webhookTopic').value;
      let data;
      try { data = JSON.parse(document.getElementById('webhookData').value); } 
      catch (e) { log('JSON 格式错误', 'error'); return; }
      log('模拟 Webhook: ' + topic);
      try {
        const res = await fetch('/webhook/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, data })
        });
        const result = await res.json();
        show('webhookResult', result);
        log('Webhook: ' + (result.ok ? '处理成功 ✓' : '失败'), result.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function getWebhookLogs() {
      log('获取 Webhook 日志...');
      try {
        const res = await fetch('/api/webhooks/logs?limit=20');
        const data = await res.json();
        show('webhookResult', data);
        log('日志: ' + (data.data?.length || 0) + ' 条', 'success');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function getEndProducts() {
      log('获取成品列表...');
      try {
        const res = await fetch('/api/end-products?limit=10');
        const data = await res.json();
        show('endProductsResult', data);
        log('成品: ' + (data.data?.length || 0) + ' 个, 共 ' + (data.meta?.total || 0), data.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function getSyncStatus() {
      log('获取同步状态...');
      try {
        const res = await fetch('/api/sync/status');
        const data = await res.json();
        show('endProductsResult', data);
        log('状态: 共 ' + data.totalProducts + ' 个, 已上架 ' + data.syncedProducts, 'success');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    // ========== 订单相关函数 ==========
    async function getShoplazzaOrders() {
      log('获取 Shoplazza 订单...');
      try {
        const res = await fetch('/api/orders/shoplazza?limit=10');
        const data = await res.json();
        show('ordersResult', data);
        const count = data.data?.orders?.length || 0;
        log('Shoplazza 订单: ' + count + ' 个', data.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function syncOrders() {
      log('同步订单到数据库...');
      try {
        const res = await fetch('/api/orders/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pages: 2 })
        });
        const data = await res.json();
        show('ordersResult', data);
        log('订单同步: ' + (data.ok ? data.message : '失败'), data.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function getLocalOrders() {
      log('获取本地订单...');
      try {
        const res = await fetch('/api/orders?limit=10');
        const data = await res.json();
        show('ordersResult', data);
        log('本地订单: ' + (data.data?.length || 0) + ' 个, 共 ' + (data.meta?.total || 0), data.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function getOrderStats() {
      log('获取订单统计...');
      try {
        const res = await fetch('/api/orders/stats');
        const data = await res.json();
        show('ordersResult', data);
        if (data.ok) {
          log('订单统计: 总计 ' + data.data.total + ', 待付款 ' + data.data.pending + ', 已付款 ' + data.data.paid + ', 收入 $' + (data.data.revenue || 0).toFixed(2), 'success');
        }
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    // ========== Webhook 管理函数 ==========
    async function listWebhooks() {
      log('获取已注册的 Webhooks...');
      try {
        const res = await fetch('/api/webhooks');
        const data = await res.json();
        show('webhookMgmtResult', data);
        const count = data.data?.webhooks?.length || 0;
        log('已注册 Webhooks: ' + count + ' 个', data.ok ? 'success' : 'error');
        if (count > 0) {
          data.data.webhooks.forEach(w => {
            log('  - ' + w.topic + ' → ' + w.address, 'info');
          });
        }
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function registerAllWebhooks() {
      log('一键注册所有 Webhooks...');
      try {
        const res = await fetch('/api/webhooks/register-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        });
        const data = await res.json();
        show('webhookMgmtResult', data);
        log('注册结果: ' + data.message, data.ok ? 'success' : 'error');
        if (data.results) {
          data.results.forEach(r => {
            log('  - ' + r.topic + ': ' + (r.success ? '✓' : '✗ ' + (r.error || '')), r.success ? 'success' : 'warn');
          });
        }
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function deleteAllWebhooks() {
      if (!confirm('确定要删除所有已注册的 Webhooks 吗？')) return;
      log('删除所有 Webhooks...');
      try {
        const res = await fetch('/api/webhooks/delete-all', { method: 'DELETE' });
        const data = await res.json();
        show('webhookMgmtResult', data);
        log('删除结果: ' + data.message, data.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    async function registerSingleWebhook() {
      const topic = document.getElementById('registerTopic').value;
      log('注册 Webhook: ' + topic);
      try {
        const res = await fetch('/api/webhooks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic,
            address: window.location.origin + '/webhook'
          })
        });
        const data = await res.json();
        show('webhookMgmtResult', data);
        log('注册 ' + topic + ': ' + (data.ok ? '成功 ✓' : '失败 - ' + (data.error || '')), data.ok ? 'success' : 'error');
      } catch (e) { log('错误: ' + e.message, 'error'); }
    }
    
    // 页面加载
    window.onload = () => { log('页面加载完成', 'info'); testConfig(); };
  </script>
</body>
</html>`;
}
