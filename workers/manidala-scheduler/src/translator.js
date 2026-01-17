// 智能翻译模块
// 使用 Cloudflare AI 翻译产品信息

// 翻译配置
const TRANSLATION_CONFIG = {
  batchSize: 20,          // 每批翻译 20 个产品
  maxPerDay: 1000,        // 每天最多翻译 1000 个
  delayBetweenBatch: 500, // 批次间延迟 500ms
  priority: 'new_first'   // 优先翻译新产品
};

// 使用 Cloudflare AI 翻译产品数据
async function translateProduct(ai, product) {
  // 解析产品详情
  let productDetails = {};
  if (product.raw_detail_data) {
    try {
      productDetails = JSON.parse(product.raw_detail_data);
    } catch (e) {
      console.error('Failed to parse product details:', e);
    }
  }
  
  // 构建翻译提示词
  const prompt = `You are a professional translator specializing in e-commerce product descriptions. Translate the following Chinese product information to English. Keep translations concise, professional, and suitable for an international e-commerce platform.

Product Name: ${product.name || 'N/A'}
English Name (if exists): ${product.english_name || 'N/A'}
Material Description: ${productDetails.material_description || 'N/A'}
Production Process: ${productDetails.production_process || 'N/A'}
Product Performance: ${productDetails.product_performance || 'N/A'}
Applicable Scenarios: ${productDetails.applicable_scenarios || 'N/A'}
Washing Instructions: ${productDetails.washing_instructions || 'N/A'}
Design Explanation: ${productDetails.design_explanation || 'N/A'}

Respond ONLY with a valid JSON object (no markdown, no explanation):
{
  "name_en": "English product name (concise, suitable for title)",
  "description_en": "English product description (combine all details into a comprehensive description, 2-3 paragraphs)"
}`;

  try {
    const result = await ai.run('@cf/meta/llama-3.1-8b-instruct', {
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1000
    });
    
    const responseText = result.response || '';
    
    // 尝试解析 JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        name_en: parsed.name_en || product.english_name || product.name || '',
        description_en: parsed.description_en || ''
      };
    }
    
    // 如果无法解析，返回基础翻译
    return {
      name_en: product.english_name || product.name || '',
      description_en: ''
    };
  } catch (e) {
    console.error('Translation error:', e);
    return {
      name_en: product.english_name || product.name || '',
      description_en: ''
    };
  }
}

// 记录翻译日志
async function logTranslation(db, productId, sdsId, status, errorMessage = null) {
  const now = new Date().toISOString();
  try {
    await db.prepare(`
      INSERT INTO translation_logs (product_id, sds_id, status, error_message, created_at) 
      VALUES (?, ?, ?, ?, ?)
    `).bind(productId, sdsId, status, errorMessage, now).run();
  } catch (e) {
    console.error('Failed to log translation:', e);
  }
}

// 智能翻译：只翻译需要翻译的产品
export async function smartTranslate(env, options = {}) {
  const {
    batchSize = TRANSLATION_CONFIG.batchSize,
    maxProducts = TRANSLATION_CONFIG.maxPerDay
  } = options;
  
  const startTime = Date.now();
  console.log('[Translator] Starting smart translation...');
  
  let translated = 0;
  let failed = 0;
  const errors = [];
  
  try {
    // 查询需要翻译的产品
    // 条件：1. 没有英文名称 2. 有详情数据 3. 状态不是 'translating'
    const products = await env.DB.prepare(`
      SELECT id, sds_id, name, english_name, raw_detail_data, updated_at
      FROM base_products
      WHERE (name_en IS NULL OR name_en = '')
        AND has_detail = 1
        AND (translation_status IS NULL OR translation_status != 'translating')
      ORDER BY 
        CASE 
          WHEN translated_at IS NULL THEN 0
          ELSE 1
        END,
        updated_at DESC
      LIMIT ?
    `).bind(maxProducts).all();
    
    const items = products.results || [];
    console.log(`[Translator] Found ${items.length} products to translate`);
    
    if (!items.length) {
      return {
        translated: 0,
        failed: 0,
        duration: Date.now() - startTime,
        message: 'No products need translation'
      };
    }
    
    // 分批处理
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      console.log(`[Translator] Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(items.length / batchSize)}`);
      
      // 标记为翻译中
      const batchIds = batch.map(p => p.id);
      await env.DB.prepare(`
        UPDATE base_products 
        SET translation_status = 'translating'
        WHERE id IN (${batchIds.join(',')})
      `).run();
      
      // 并行翻译批次中的产品
      const translationPromises = batch.map(async (product) => {
        try {
          const translation = await translateProduct(env.AI, product);
          const now = new Date().toISOString();
          
          // 更新数据库
          await env.DB.prepare(`
            UPDATE base_products 
            SET name_en = ?, 
                description_en = ?,
                translated_at = ?,
                translation_status = 'completed'
            WHERE id = ?
          `).bind(translation.name_en, translation.description_en, now, product.id).run();
          
          await logTranslation(env.DB, product.id, product.sds_id, 'success');
          translated++;
          
          return { success: true, productId: product.id };
        } catch (error) {
          console.error(`[Translator] Failed to translate product ${product.id}:`, error);
          
          // 标记为失败
          await env.DB.prepare(`
            UPDATE base_products 
            SET translation_status = 'failed'
            WHERE id = ?
          `).bind(product.id).run();
          
          await logTranslation(env.DB, product.id, product.sds_id, 'failed', error.message);
          failed++;
          errors.push({ productId: product.id, error: error.message });
          
          return { success: false, productId: product.id, error: error.message };
        }
      });
      
      await Promise.all(translationPromises);
      
      // 批次之间延迟
      if (i + batchSize < items.length) {
        await new Promise(r => setTimeout(r, TRANSLATION_CONFIG.delayBetweenBatch));
      }
    }
    
    const duration = Date.now() - startTime;
    console.log(`[Translator] Translation completed: ${translated} success, ${failed} failed, ${duration}ms`);
    
    return {
      translated,
      failed,
      duration,
      errors: errors.length > 0 ? errors : undefined
    };
    
  } catch (error) {
    console.error('[Translator] Smart translation failed:', error);
    throw error;
  }
}

// 获取翻译统计
export async function getTranslationStats(env) {
  try {
    const stats = await env.DB.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN name_en IS NOT NULL AND name_en != '' THEN 1 ELSE 0 END) as translated,
        SUM(CASE WHEN translation_status = 'pending' OR translation_status IS NULL THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN translation_status = 'failed' THEN 1 ELSE 0 END) as failed
      FROM base_products
      WHERE has_detail = 1
    `).first();
    
    const recentLogs = await env.DB.prepare(`
      SELECT status, COUNT(*) as count
      FROM translation_logs
      WHERE created_at > datetime('now', '-7 days')
      GROUP BY status
    `).all();
    
    return {
      total: stats.total || 0,
      translated: stats.translated || 0,
      pending: stats.pending || 0,
      failed: stats.failed || 0,
      recentLogs: recentLogs.results || []
    };
  } catch (error) {
    console.error('[Translator] Failed to get stats:', error);
    return null;
  }
}
