/**
 * 批量处理现有图片 - 添加向量
 * 方案：LLaVA 生成描述 + BGE 文本嵌入 (768 维)
 */

// 从 D1 获取所有图片
async function getAllImages(db) {
  const result = await db.query(`
    SELECT id, spu_code, title, 
           COALESCE(url, image_url) as url_original, 
           ai_status 
    FROM images 
    WHERE status = 'active'
    ORDER BY created_at DESC
  `);
  return result.data || [];
}

// 处理单张图片 - 使用原生 Vectorize API
async function processImage(db, env, image, logger) {
  const { id, spu_code, title, url_original } = image;
  
  try {
    let finalVector = null;
    let description = title || 'mandala art pattern';
    
    // 1. 如果有图片 URL，尝试用 LLaVA 生成描述
    if (url_original) {
      try {
        logger.info(`尝试 LLaVA 分析图片: ${spu_code}`);
        const vlmResult = await env.AI.run('@cf/llava-hf/llava-1.5-7b-hf', {
          image: url_original,
          prompt: 'Describe this image briefly for search. Include: subject, style, colors, mood.',
          max_tokens: 100
        });
        const vlmDesc = vlmResult?.description || vlmResult?.response || '';
        if (vlmDesc && vlmDesc.length > 10) {
          description = vlmDesc;
          logger.info(`LLaVA 描述: ${description.substring(0, 50)}...`);
        }
      } catch (err) {
        logger.warn(`LLaVA 失败，使用标题: ${err.message}`);
      }
    }
    
    // 2. 使用 BGE 模型编码描述（768 维）
    try {
      logger.info(`BGE 编码: "${description.substring(0, 30)}..."`);
      const result = await env.AI.run('@cf/baai/bge-base-en-v1.5', { text: [description] });
      finalVector = result?.data?.[0];
      if (finalVector && Array.isArray(finalVector)) {
        logger.info(`向量成功，维度: ${finalVector.length}`);
      } else {
        logger.warn(`向量格式异常`);
        finalVector = null;
      }
    } catch (err) {
      logger.error(`BGE 编码失败: ${err.message}`);
    }
    
    if (!finalVector) {
      logger.error(`图片 ${spu_code} 无法生成向量`);
      return { success: false, reason: 'no_vector' };
    }
    
    // 3. 直接用原生 Vectorize API 存储
    logger.info(`存储向量到 Vectorize: ${spu_code}`);
    await env.VECTORIZE.upsert([{
      id: spu_code,
      values: finalVector,
      metadata: {
        spu_code,
        title: title || '',
        description: description.substring(0, 200),
        type: 'image',
        indexed_at: new Date().toISOString()
      }
    }]);
    
    // 4. 更新数据库状态
    await db.query(`
      UPDATE images 
      SET ai_status = 'completed', 
          vector_id = ?,
          updated_at = ?
      WHERE id = ?
    `, [spu_code, new Date().toISOString(), id]);
    
    logger.info(`✅ 图片 ${spu_code} 处理完成`);
    return { success: true, spu_code, description };
    
  } catch (err) {
    logger.error(`❌ 图片 ${spu_code} 处理失败: ${err.message}`);
    return { success: false, error: err.message };
  }
}

// 主函数 - 处理所有图片
export async function handleBatchVectorize(request, env, ai, db, vectorize, logger) {
  try {
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit')) || 50, 100);
    const offset = parseInt(url.searchParams.get('offset')) || 0;
    const force = url.searchParams.get('force') === 'true';
    
    logger.info(`开始批量处理图片... 限制: ${limit}, 偏移: ${offset}, 强制: ${force}`);
    
    // 获取需要处理的图片
    const images = await getAllImages(db);
    
    // 过滤
    const toProcess = images.filter(img => {
      if (!force && img.ai_status === 'completed') return false;
      return true;
    }).slice(offset, offset + limit);
    
    if (toProcess.length === 0) {
      return {
        success: true,
        message: '没有需要处理的图片',
        data: { processed: 0, skipped: images.length - toProcess.length }
      };
    }
    
    logger.info(`需要处理 ${toProcess.length} 张图片`);
    
    // 批量处理
    let success = 0;
    let failed = 0;
    let skipped = 0;
    
    for (const image of toProcess) {
      if (!force && image.ai_status === 'completed') {
        skipped++;
        continue;
      }
      
      const result = await processImage(db, env, image, logger);
      if (result.success) success++;
      else failed++;
      
      // 避免请求过快
      await new Promise(r => setTimeout(r, 500));
    }
    
    return {
      success: true,
      message: '批量处理完成',
      data: {
        total: images.length,
        processed: success,
        failed,
        skipped,
        offset: offset + limit,
        hasMore: offset + limit < images.length
      }
    };
    
  } catch (err) {
    logger.error(`批量处理失败: ${err.message}`);
    return { success: false, error: err.message };
  }
}

// 获取处理状态
export async function handleVectorizeStatus(request, db, vectorize, logger) {
  try {
    const totalImages = await db.query('SELECT COUNT(*) as count FROM images WHERE status = ?', ['active']);
    const completedImages = await db.query("SELECT COUNT(*) as count FROM images WHERE ai_status = 'completed'");
    const pendingImages = await db.query("SELECT COUNT(*) as count FROM images WHERE ai_status IS NULL OR ai_status != 'completed'");
    
    let vectorCount = 0;
    try {
      const stats = await vectorize.stats();
      vectorCount = stats.count || 0;
    } catch (e) {}
    
    return {
      success: true,
      data: {
        images: {
          total: totalImages.data?.[0]?.count || 0,
          completed: completedImages.data?.[0]?.count || 0,
          pending: pendingImages.data?.[0]?.count || 0
        },
        vectors: vectorCount
      }
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export default { handleBatchVectorize, handleVectorizeStatus };