// ManiDala Scheduler Worker - 定时任务调度器
// 负责触发并行同步任务，提高同步效率

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { 
    status, 
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" } 
  });
}

// 记录同步日志
async function logSync(db, type, status, details) {
  const now = new Date().toISOString();
  try {
    await db.prepare(`
      INSERT INTO sync_logs (type, status, details, created_at) 
      VALUES (?, ?, ?, ?)
    `).bind(type, status, JSON.stringify(details), now).run();
  } catch (e) {
    console.error('Failed to log sync:', e);
  }
}

// 并行触发多个同步任务
async function triggerParallelSync(env, type, config) {
  const { url, pages, concurrency = 5 } = config;
  const tasks = [];
  const results = [];
  
  console.log(`[Scheduler] Starting parallel sync: ${type}, pages: ${pages}, concurrency: ${concurrency}`);
  
  // 分批并行执行
  for (let i = 0; i < pages; i += concurrency) {
    const batch = [];
    for (let j = 0; j < concurrency && (i + j) < pages; j++) {
      const page = i + j + 1;
      batch.push(
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ page, limit: 100 }),
          signal: AbortSignal.timeout(60000) // 60秒超时
        }).then(res => res.json())
          .then(data => ({ page, success: true, data }))
          .catch(err => ({ page, success: false, error: err.message }))
      );
    }
    
    const batchResults = await Promise.all(batch);
    results.push(...batchResults);
    
    // 批次之间短暂延迟，避免过载
    if (i + concurrency < pages) {
      await new Promise(r => setTimeout(r, 100));
    }
  }
  
  const successCount = results.filter(r => r.success).length;
  const failCount = results.filter(r => !r.success).length;
  
  console.log(`[Scheduler] Parallel sync completed: ${successCount} success, ${failCount} failed`);
  
  return {
    total: results.length,
    success: successCount,
    failed: failCount,
    results: results.filter(r => !r.success) // 只返回失败的
  };
}

// 增量同步：只同步最近更新的产品
async function incrementalSync(env) {
  const startTime = Date.now();
  console.log('[Scheduler] Starting incremental sync...');
  
  try {
    // 1. 同步基础产品列表（最近更新的）
    const listRes = await fetch(`${env.ADMIN_WORKER_URL}/api/v2/sync/base-products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pages: 5 }) // 只同步前5页
    });
    const listData = await listRes.json();
    
    // 2. 同步产品详情（批量）
    const detailRes = await fetch(`${env.ADMIN_WORKER_URL}/api/v2/sync/base-products/detail`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ batchSize: 20 })
    });
    const detailData = await detailRes.json();
    
    // 3. 验证价格
    const priceRes = await fetch(`${env.ADMIN_WORKER_URL}/api/v2/sync/base-products/prices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ batchSize: 100 })
    });
    const priceData = await priceRes.json();
    
    const duration = Date.now() - startTime;
    const result = {
      type: 'incremental',
      duration,
      list: listData.data,
      detail: detailData.data,
      price: priceData.data
    };
    
    await logSync(env.DB, 'incremental', 'success', result);
    
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    await logSync(env.DB, 'incremental', 'error', { error: error.message, duration });
    throw error;
  }
}

// 全量同步：并行调用 SDS Worker
async function fullSync(env) {
  const startTime = Date.now();
  console.log('[Scheduler] Starting full sync with parallel SDS Workers...');
  
  try {
    // 配置：5个并行任务，每个处理10页
    const parallelCount = 5;
    const pagesPerWorker = 10;
    const totalPages = parallelCount * pagesPerWorker; // 50页
    
    // 1. 并行调用 SDS Worker 同步列表
    const listTasks = [];
    for (let i = 0; i < parallelCount; i++) {
      const startPage = i * pagesPerWorker + 1;
      const endPage = startPage + pagesPerWorker - 1;
      
      listTasks.push(
        fetch(`${env.SDS_WORKER_URL}/api/sync/list`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ startPage, endPage }),
          signal: AbortSignal.timeout(120000) // 2分钟超时
        })
        .then(res => res.json())
        .then(data => ({ startPage, endPage, success: true, data }))
        .catch(err => ({ startPage, endPage, success: false, error: err.message }))
      );
    }
    
    console.log(`[Scheduler] Launching ${parallelCount} parallel SDS sync tasks...`);
    const listResults = await Promise.all(listTasks);
    
    const listSuccess = listResults.filter(r => r.success).length;
    const listCreated = listResults.reduce((sum, r) => sum + (r.data?.data?.created || 0), 0);
    const listUpdated = listResults.reduce((sum, r) => sum + (r.data?.data?.updated || 0), 0);
    
    console.log(`[Scheduler] List sync done: ${listSuccess}/${parallelCount} success, created=${listCreated}, updated=${listUpdated}`);
    
    // 2. 并行同步产品详情
    const detailTasks = [];
    for (let i = 0; i < parallelCount; i++) {
      detailTasks.push(
        fetch(`${env.SDS_WORKER_URL}/api/sync/detail`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ batchSize: 20 }),
          signal: AbortSignal.timeout(120000)
        })
        .then(res => res.json())
        .then(data => ({ success: true, data }))
        .catch(err => ({ success: false, error: err.message }))
      );
    }
    
    const detailResults = await Promise.all(detailTasks);
    const detailSynced = detailResults.reduce((sum, r) => sum + (r.data?.data?.synced || 0), 0);
    
    console.log(`[Scheduler] Detail sync done: synced=${detailSynced}`);
    
    const duration = Date.now() - startTime;
    const result = {
      type: 'full-parallel',
      duration,
      parallelCount,
      list: {
        success: listSuccess,
        created: listCreated,
        updated: listUpdated,
        results: listResults
      },
      detail: {
        synced: detailSynced,
        results: detailResults
      }
    };
    
    await logSync(env.DB, 'full-parallel', 'success', result);
    
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    await logSync(env.DB, 'full-parallel', 'error', { error: error.message, duration });
    throw error;
  }
}

// Shoplazza 同步
async function syncShoplazza(env) {
  const startTime = Date.now();
  console.log('[Scheduler] Starting Shoplazza sync...');
  
  try {
    const tasks = [];
    // 并行同步5页
    for (let page = 1; page <= 5; page++) {
      tasks.push(
        fetch(`${env.SHOPLAZZA_WORKER_URL}/api/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ page, limit: 50 })
        }).then(res => res.json())
      );
    }
    
    const results = await Promise.all(tasks);
    const duration = Date.now() - startTime;
    
    const result = {
      type: 'shoplazza',
      duration,
      results
    };
    
    await logSync(env.DB, 'shoplazza', 'success', result);
    
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    await logSync(env.DB, 'shoplazza', 'error', { error: error.message, duration });
    throw error;
  }
}

export default {
  // Cron Trigger 处理
  async scheduled(event, env, ctx) {
    console.log('[Scheduler] Cron triggered at:', new Date().toISOString());
    
    try {
      // 执行全量同步
      const result = await fullSync(env);
      console.log('[Scheduler] Full sync completed:', result);
      
      // 同步 Shoplazza（可选）
      // const shoplazzaResult = await syncShoplazza(env);
      // console.log('[Scheduler] Shoplazza sync completed:', shoplazzaResult);
      
    } catch (error) {
      console.error('[Scheduler] Cron job failed:', error);
    }
  },
  
  // HTTP 请求处理
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }
    
    const url = new URL(request.url);
    const path = url.pathname;
    
    try {
      // GET /health
      if (path === '/health') {
        return json({ status: 'ok', worker: 'manidala-scheduler' });
      }
      
      // POST /sync/incremental - 手动触发增量同步
      if (path === '/sync/incremental') {
        const result = await incrementalSync(env);
        return json({ code: 200, msg: '增量同步完成', data: result });
      }
      
      // POST /sync/full - 手动触发全量同步
      if (path === '/sync/full') {
        const result = await fullSync(env);
        return json({ code: 200, msg: '全量同步完成', data: result });
      }
      
      // POST /sync/shoplazza - 手动触发 Shoplazza 同步
      if (path === '/sync/shoplazza') {
        const result = await syncShoplazza(env);
        return json({ code: 200, msg: 'Shoplazza 同步完成', data: result });
      }
      
      // GET /sync/logs - 查看同步日志
      if (path === '/sync/logs') {
        const limit = parseInt(url.searchParams.get('limit') || '20');
        const logs = await env.DB.prepare(
          'SELECT * FROM sync_logs ORDER BY created_at DESC LIMIT ?'
        ).bind(limit).all();
        
        return json({ code: 200, data: logs.results });
      }
      
      // GET /sync/status - 查看同步状态
      if (path === '/sync/status') {
        const lastSync = await env.DB.prepare(
          'SELECT * FROM sync_logs ORDER BY created_at DESC LIMIT 1'
        ).first();
        
        const stats = await env.DB.prepare(`
          SELECT 
            type,
            COUNT(*) as total,
            SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as success,
            SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as failed
          FROM sync_logs
          WHERE created_at > datetime('now', '-7 days')
          GROUP BY type
        `).all();
        
        return json({ 
          code: 200, 
          data: { 
            lastSync, 
            stats: stats.results 
          } 
        });
      }
      
      return json({ code: 404, msg: 'Not Found' }, 404);
      
    } catch (error) {
      console.error('[Scheduler] Error:', error);
      return json({ code: 500, msg: error.message }, 500);
    }
  }
};
