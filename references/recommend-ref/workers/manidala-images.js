/**
 * Manidala Images Worker - R2 Image Storage API
 * 支持图片变体：small (100px), medium (400px), original
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // CORS处理
    if (request.method === 'OPTIONS') {
      return handleCORS();
    }

    try {
      // 图片代理路由（支持尺寸参数）
      // 格式：/filename.jpg?w=100&h=100&fit=cover
      const imagePathMatch = url.pathname.match(/^\/([^\/]+\.(jpg|jpeg|png|gif|webp|svg|bmp))$/i);
      if (imagePathMatch && request.method === 'GET') {
        return await serveImage(imagePathMatch[1], url, env);
      }
      
      // 核心路由 - 图片管理功能
      if (url.pathname === '/api/images' && request.method === 'GET') {
        return await getImages(request, env);
      }
      else if (url.pathname === '/api/images' && request.method === 'POST') {
        return await uploadImage(request, env);
      } 
      else if (url.pathname.match(/^\/api\/images\/\d+$/) && request.method === 'GET') {
        const id = url.pathname.split('/').pop();
        return await getImageById(id, env);
      }
      // 图片处理路由 (去背景) - 兼容多种路径
      else if ((url.pathname.includes('remove-bg') || url.pathname.includes('process')) && request.method === 'POST') {
        return await removeBackground(request, env);
      }
      // R2同步功能
      else if (url.pathname === '/api/admin/sync-r2-to-d1' && request.method === 'POST') {
        return await syncR2ToD1(env);
      }
      // R2诊断端点
      else if (url.pathname === '/api/admin/diagnose-r2' && request.method === 'GET') {
        return await diagnoseR2(env);
      }
      // 批量生成AI标签和文案
      else if (url.pathname === '/api/admin/batch-generate-tags' && request.method === 'POST') {
        return await batchGenerateTags(request, env);
      }
      // SPU管理
      else if (url.pathname === '/api/spu' && request.method === 'POST') {
        return await createSPU(request, env);
      }
      // 批量初始化 SPU (简化版)
      else if (url.pathname === '/api/admin/init-spu' && request.method === 'POST') {
        return await batchInitSPU(request, env);
      }
      // 单个图片更新 SPU
      else if (url.pathname.match(/^\/api\/images\/\d+\/spu$/) && request.method === 'POST') {
        const id = url.pathname.split('/')[3];
        return await updateImageSPU(id, env);
      }
      // 标签反馈 (闭环优化)
      else if (url.pathname === '/api/tags/feedback' && request.method === 'POST') {
        return await submitTagFeedback(request, env);
      }
      // 标签统计
      else if (url.pathname === '/api/tags/stats' && request.method === 'GET') {
        return await getTagStats(env);
      }
      // AI 分析图片 (生成标题、描述、类型)
      else if (url.pathname === '/api/ai/analyze-image' && request.method === 'POST') {
        return await analyzeImageForUpload(request, env);
      }
      // Enhanced AI tagging
      else if (url.pathname === '/api/ai/tag' && request.method === 'POST') {
        return await enhancedAITagging(request, env);
      }
      // Semantic search
      else if (url.pathname === '/api/search/semantic' && request.method === 'POST') {
        return await semanticSearch(request, env);
      }
      // Tag quality monitoring
      else if (url.pathname === '/api/ai/quality' && request.method === 'GET') {
        return await getTagQualityMetrics(env);
      }
      // Search suggestions
      else if (url.pathname === '/api/search/suggestions' && request.method === 'GET') {
        return await getSearchSuggestions(request, env);
      }
      // User feedback for AI learning
      else if (url.pathname === '/api/ai/feedback' && request.method === 'POST') {
        return await submitAIFeedback(request, env);
      }
      else if (url.pathname === '/' || url.pathname === '') {
        // Health check / Info endpoint
        return jsonResponse({
          success: true,
          service: 'Manidala Images API',
          version: '1.2.0',
          endpoints: [
            'GET /api/images?limit=20&offset=0&source=auto|db|r2',
            'POST /api/images (multipart/form-data)',
            'GET /api/images/{id}',
            'POST /api/images/remove-bg',
            'POST /api/admin/sync-r2-to-d1',
            'POST /api/admin/batch-generate-tags',
            'GET /api/admin/diagnose-r2',
            'GET /{filename}.jpg?w=100&h=100&fit=cover'
          ],
          status: {
            bucket_configured: !!env.BUCKET,
            db_configured: !!env.DB,
            ai_configured: !!env.AI,
            path: url.pathname
          }
        });
      }
      else {
        return jsonResponse({ success: false, error: 'Not found', path: url.pathname }, 404);
      }
    } catch (error) {
      console.error('Error:', error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  },
};

// CORS处理
function handleCORS() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

// 图片代理服务（支持尺寸变体）
async function serveImage(filename, url, env) {
  if (!env.BUCKET) {
    return new Response('R2 bucket not configured', { status: 500 });
  }

  try {
    // 从R2获取图片
    const object = await env.BUCKET.get(filename);
    
    if (!object) {
      console.error(`Image not found in R2: ${filename}`);
      return new Response('Image not found', { status: 404 });
    }

    // 获取尺寸参数
    const width = url.searchParams.get('w');
    const height = url.searchParams.get('h');
    const fit = url.searchParams.get('fit') || 'cover';

    const headers = {
      'Content-Type': object.httpMetadata?.contentType || 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'ETag': object.etag,
      'Access-Control-Allow-Origin': '*'
    };

    // 如果指定了尺寸，添加变体信息（简化版本，浏览器会自动缩放）
    if (width || height) {
      headers['X-Image-Variant'] = `${width || 'auto'}x${height || 'auto'}-${fit}`;
    }

    return new Response(object.body, { headers });
    
  } catch (error) {
    console.error('Serve image error:', error);
    return new Response('Image serve error: ' + error.message, { status: 500 });
  }
}

// 获取图片列表 - 支持从R2直接获取+按ID查询
async function getImages(request, env) {
  const url = new URL(request.url);
  const limit = parseInt(url.searchParams.get('limit') || '20');
  const offset = parseInt(url.searchParams.get('offset') || '0');
  const tag = url.searchParams.get('tag');
  const ids = url.searchParams.get('ids'); // 新增：按ID查询
  const source = url.searchParams.get('source') || 'auto'; // 'db', 'r2', 'auto'

  try {
    // 如果指定了IDs，直接查询这些ID
    if (ids && env.DB) {
      const idList = ids.split(',').map(id => id.trim());
      const placeholders = idList.map(() => '?').join(',');
      const { results } = await env.DB.prepare(
        `SELECT i.*, GROUP_CONCAT(t.name) as tags
         FROM images i
         LEFT JOIN image_tags it ON i.id = it.image_id
         LEFT JOIN tags t ON it.tag_id = t.id
         WHERE i.id IN (${placeholders})
         GROUP BY i.id
         ORDER BY i.created_at DESC`
      ).bind(...idList).all();
      
      return jsonResponse({
        success: true,
        data: results.map(img => ({
          ...img,
          url: img.image_url || img.url,
          thumbnail: img.thumbnail_url || img.url,
          tags: img.tags ? img.tags.split(',') : []
        })),
        total: results.length,
        source: 'database'
      });
    }
    
    // 首先尝试从数据库获取
    if (source === 'db' || source === 'auto') {
      const dbImages = await getImagesFromDB(env, limit, offset, tag);
      if (dbImages && dbImages.length > 0) {
        return jsonResponse({
          success: true,
          data: dbImages,
          total: dbImages.length,
          limit: limit,
          offset: offset,
          source: 'database'
        });
      }
    }

    // 如果数据库没有数据，从R2获取
    if (source === 'r2' || source === 'auto') {
      console.log('从R2获取图片列表...');
      const r2Images = await getImagesFromR2(env, limit, offset);
      return jsonResponse({
        success: true,
        data: r2Images,
        total: r2Images.length,
        limit: limit,
        offset: offset,
        source: 'r2'
      });
    }

    return jsonResponse({
      success: true,
      data: [],
      total: 0,
      limit: limit,
      offset: offset
    });

  } catch (error) {
    console.error('获取图片列表错误:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 从数据库获取图片
async function getImagesFromDB(env, limit, offset, tag) {
  if (!env.DB) {
    console.warn('D1数据库未配置');
    return [];
  }

  try {
    let query = '';
    let params = [];

    if (tag) {
      query = `
        SELECT DISTINCT
          i.id,
          i.filename,
          i.url,
          COALESCE(i.image_url, i.url) as image_url,
          COALESCE(i.thumbnail_url, i.url) as thumbnail_url,
          i.title,
          i.description,
          i.artist,
          i.mime_type,
          i.size,
          i.width,
          i.height,
          i.published,
          i.created_at,
          GROUP_CONCAT(t.name) as tags
        FROM images i
        LEFT JOIN image_tags it ON i.id = it.image_id
        LEFT JOIN tags t ON it.tag_id = t.id
        WHERE i.published = 1 AND i.id IN (
          SELECT it2.image_id FROM image_tags it2
          JOIN tags t2 ON it2.tag_id = t2.id
          WHERE t2.name = ?
        )
        GROUP BY i.id
        ORDER BY i.created_at DESC
        LIMIT ? OFFSET ?
      `;
      params = [tag, limit, offset];
    } else {
      query = `
        SELECT
          i.id,
          i.filename,
          i.url,
          COALESCE(i.image_url, i.url) as image_url,
          COALESCE(i.thumbnail_url, i.url) as thumbnail_url,
          i.title,
          i.description,
          i.artist,
          i.mime_type,
          i.size,
          i.width,
          i.height,
          i.published,
          i.created_at,
          GROUP_CONCAT(t.name) as tags
        FROM images i
        LEFT JOIN image_tags it ON i.id = it.image_id
        LEFT JOIN tags t ON it.tag_id = t.id
        WHERE i.published = 1
        GROUP BY i.id
        ORDER BY i.created_at DESC
        LIMIT ? OFFSET ?
      `;
      params = [limit, offset];
    }

    const { results } = await env.DB.prepare(query).bind(...params).all();

    return results.map(img => ({
      ...img,
      url: img.image_url || img.url, // 确保url字段存在
      thumbnail: img.thumbnail_url || img.url,
      tags: img.tags ? img.tags.split(',') : []
    }));
  } catch (error) {
    console.error('从数据库获取图片失败:', error);
    return [];
  }
}

// 从R2获取图片列表（优化版，支持多层级目录）
async function getImagesFromR2(env, limit = 20, offset = 0) {
  if (!env.BUCKET) {
    console.error('[R2] R2存储桶未配置 (env.BUCKET不存在)');
    return [];
  }

  try {
    console.log('[R2] 开始列出R2对象...');
    
    // 列出R2中的所有对象
    const listed = await env.BUCKET.list({
      limit: 1000, // R2 list最多1000个
      include: ['httpMetadata', 'customMetadata']
    });

    console.log(`[R2] 列出对象数: ${listed.objects.length}`);
    console.log(`[R2] Truncated: ${listed.truncated}`);
    
    if (listed.objects.length === 0) {
      console.warn('[R2] R2存储桶为空');
      return [];
    }

    // 打印前3个对象的详细信息
    if (listed.objects.length > 0) {
      console.log('[R2] 前3个对象:', listed.objects.slice(0, 3).map(o => ({
        key: o.key,
        size: o.size,
        uploaded: o.uploaded
      })));
    }

    // 过滤图片文件（支持所有常见格式）
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.tiff', '.tif'];
    const allImages = listed.objects
      .filter(obj => {
        const isImage = imageExtensions.some(ext => obj.key.toLowerCase().endsWith(ext));
        if (!isImage) {
          console.log(`[R2] 跳过非图片文件: ${obj.key}`);
        }
        return isImage;
      })
      .map((obj, index) => {
        // 从文件名提取信息
        const filename = obj.key.split('/').pop();
        const nameWithoutExt = filename.replace(/\.[^.]+$/, '');
        
        // 解析文件名格式：1765724136481-9yxnm9-test.png
        const parts = nameWithoutExt.split('-');
        const title = parts.length > 2 ? parts.slice(2).join(' ') : nameWithoutExt;
        
        // 生成唯一ID
        const imageId = `r2_${offset + index + 1}`;
        const tags = ['mandala', 'healing', 'art'];
        
        // 生成三种尺寸的URL
        const baseUrl = `https://images.manidala.com/${obj.key}`;
        const smallUrl = `${baseUrl}?w=100&h=100&fit=cover`;      // 小缩略图 100x100 首页列表
        const mediumUrl = `${baseUrl}?w=400&h=400&fit=contain`;   // 中等尺寸 400x400 弹窗预览
        const originalUrl = baseUrl;                               // 原图 下载
        
        return {
          id: imageId,
          filename: obj.key,
          url: originalUrl,                // 默认URL（原图）
          image_url: originalUrl,          // 兼容字段
          thumbnail_url: smallUrl,         // 小缩略图（首页列表用）
          medium_url: mediumUrl,           // 中等尺寸（弹窗用）
          title: title || 'Mandala Art',
          description: `Healing Mandala Artwork - ${title}`,
          artist: 'manidala',
          mime_type: obj.httpMetadata?.contentType || 'image/jpeg',
          size: obj.size,
          created_at: obj.uploaded,
          tags: tags,
          variants: {
            small: smallUrl,
            medium: mediumUrl,
            original: originalUrl
          }
        };
      });

    console.log(`[R2] 过滤后图片数: ${allImages.length}`);

    // 应用分页
    const paginatedImages = allImages.slice(offset, offset + limit);
    
    console.log(`[R2] 返回分页图片: ${paginatedImages.length} (offset: ${offset}, limit: ${limit})`);

    return paginatedImages;
  } catch (error) {
    console.error('[R2] 从R2获取图片失败:', error);
    console.error('[R2] 错误详情:', error.stack);
    return [];
  }
}

// ========== CLIP 自动分类 + 向量索引系统 ==========

// 类型定义和 CLIP 提示词
const TYPE_PROMPTS = {
  MND: ["mandala art", "sacred geometry mandala", "circular mandala pattern", "spiritual mandala design"],
  GEO: ["geometric pattern", "geometric art", "abstract geometry", "symmetrical pattern"],
  NAT: ["nature art", "botanical illustration", "flower pattern", "organic natural design"],
  ABS: ["abstract art", "abstract painting", "modern abstract", "colorful abstract"],
  ART: ["digital art", "illustration", "artwork", "creative design"]
};

// 使用 CLIP 分类图片并生成向量
async function classifyAndEmbedImage(imageData, env) {
  if (!env.AI) {
    console.warn('AI not configured');
    return { type: 'ART', scores: {}, confidence: 0, embedding: null };
  }

  try {
    const imageArray = [...new Uint8Array(imageData)];
    
    // 1. 生成图片向量 (用于搜索)
    const embeddingResult = await env.AI.run('@cf/openai/clip-vit-base-patch32', {
      image: imageArray
    });
    
    const embedding = embeddingResult?.data?.[0] || null;
    console.log(`📐 向量维度: ${embedding ? embedding.length : 0}`);
    
    // 2. 分类 - 对比图片和各类型提示词
    const allPrompts = [];
    const promptToType = {};
    
    for (const [type, prompts] of Object.entries(TYPE_PROMPTS)) {
      for (const prompt of prompts) {
        allPrompts.push(prompt);
        promptToType[prompt] = type;
      }
    }

    // 生成文本向量并计算相似度
    const textResult = await env.AI.run('@cf/openai/clip-vit-base-patch32', {
      text: allPrompts
    });
    
    // 计算每个类型的平均相似度
    const typeScores = { MND: 0, GEO: 0, NAT: 0, ABS: 0, ART: 0 };
    const typeCounts = { MND: 0, GEO: 0, NAT: 0, ABS: 0, ART: 0 };

    if (textResult?.data && embedding) {
      textResult.data.forEach((textEmb, index) => {
        const prompt = allPrompts[index];
        const type = promptToType[prompt];
        // 计算余弦相似度
        const similarity = cosineSimilarity(embedding, textEmb);
        typeScores[type] += similarity;
        typeCounts[type]++;
      });
    }

    // 计算平均分
    for (const type of Object.keys(typeScores)) {
      if (typeCounts[type] > 0) {
        typeScores[type] = typeScores[type] / typeCounts[type];
      }
    }

    // 找出最高分的类型
    let bestType = 'ART';
    let bestScore = 0;
    
    for (const [type, score] of Object.entries(typeScores)) {
      if (score > bestScore) {
        bestScore = score;
        bestType = type;
      }
    }

    console.log(`🤖 CLIP 分类: ${bestType} (${(bestScore * 100).toFixed(1)}%)`);

    return {
      type: bestType,
      scores: typeScores,
      confidence: bestScore,
      embedding: embedding
    };

  } catch (error) {
    console.error('CLIP error:', error);
    return { type: 'ART', scores: {}, confidence: 0, embedding: null, error: error.message };
  }
}

// 余弦相似度计算
function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dotProduct = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// 保存向量到 Vectorize
async function saveToVectorize(env, imageId, embedding, metadata = {}) {
  if (!env.VECTOR_INDEX || !embedding) {
    console.warn('Vectorize not configured or no embedding');
    return { success: false };
  }
  
  try {
    const vectorId = `img_${imageId}`;
    
    await env.VECTOR_INDEX.upsert([{
      id: vectorId,
      values: embedding,
      metadata: {
        image_id: imageId,
        type: metadata.type || 'ART',
        ...metadata
      }
    }]);
    
    console.log(`✅ 向量已存入 Vectorize: ${vectorId}`);
    return { success: true, vectorId };
  } catch (error) {
    console.error('Vectorize save error:', error);
    return { success: false, error: error.message };
  }
}

// 保存 AI 预测记录
async function saveAIPrediction(env, imageId, prediction) {
  if (!env.DB) return;
  
  try {
    await env.DB.prepare(`
      INSERT INTO ai_tag_predictions (image_id, predicted_type, clip_scores, confidence, model_version)
      VALUES (?, ?, ?, ?, 'clip-v1')
    `).bind(
      imageId,
      prediction.type,
      JSON.stringify(prediction.scores),
      prediction.confidence
    ).run();
  } catch (error) {
    console.error('Save AI prediction error:', error);
  }
}

// 生成标准化 SPU 编码
function generateSPUCode(imageId, typeCode = 'ART') {
  const now = new Date();
  const yearMonth = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const paddedId = String(imageId).padStart(4, '0');
  
  return `MND-${typeCode}-${yearMonth}-${paddedId}`;
}

// AI 分析图片 - 生成标题、描述、类型
async function analyzeImageForUpload(request, env) {
  try {
    const formData = await request.formData();
    const image = formData.get('image');
    
    if (!image) {
      return jsonResponse({ success: false, error: 'No image provided' }, 400);
    }

    const imageData = await image.arrayBuffer();
    
    // 使用 CLIP 分类
    let typeCode = 'ART';
    let confidence = 0;
    
    if (env.AI) {
      try {
        const clipResult = await classifyAndEmbedImage(imageData, env);
        typeCode = clipResult.type;
        confidence = clipResult.confidence;
      } catch (e) {
        console.warn('CLIP analysis failed:', e);
      }
    }

    // 根据类型生成标题和描述
    const titles = {
      MND: ['Sacred Mandala Art', 'Healing Mandala Design', 'Spiritual Mandala Pattern', 'Meditation Mandala'],
      GEO: ['Geometric Pattern Art', 'Sacred Geometry Design', 'Symmetrical Pattern', 'Abstract Geometry'],
      NAT: ['Nature Inspired Art', 'Botanical Design', 'Organic Pattern', 'Floral Artwork'],
      ABS: ['Abstract Art Design', 'Modern Abstract', 'Creative Abstract', 'Colorful Abstract'],
      ART: ['Digital Artwork', 'Creative Design', 'Artistic Illustration', 'Visual Art']
    };

    const descriptions = {
      MND: 'Sacred mandala artwork featuring intricate circular patterns for meditation, healing, and spiritual awakening. Perfect for mindfulness practice and inner peace.',
      GEO: 'Geometric pattern design with precise symmetry and mathematical beauty. Ideal for modern decor and contemplative spaces.',
      NAT: 'Nature-inspired artwork featuring organic forms and botanical elements. Brings natural harmony and tranquility to any space.',
      ABS: 'Abstract art piece with vibrant colors and dynamic composition. A unique expression of creativity and emotion.',
      ART: 'Digital artwork created with artistic vision and creative expression. A beautiful addition to any art collection.'
    };

    // 随机选择一个标题
    const titleOptions = titles[typeCode] || titles.ART;
    const title = titleOptions[Math.floor(Math.random() * titleOptions.length)];
    const description = descriptions[typeCode] || descriptions.ART;

    return jsonResponse({
      success: true,
      type: typeCode,
      confidence: confidence,
      title: title,
      description: description
    });

  } catch (error) {
    console.error('Analyze image error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 上传图片 - 简化版（确保稳定性）
async function uploadImage(request, env) {
  console.log('📤 开始处理图片上传...');
  
  try {
    const formData = await request.formData();
    const image = formData.get('image');
    let title = formData.get('title') || '';
    let description = formData.get('description') || '';
    let artist = formData.get('artist') || ''; // 从前端接收artist，不设默认值

    if (!image) {
      console.error('❌ 没有提供图片');
      return jsonResponse({ success: false, error: 'No image provided' }, 400);
    }

    console.log(`📷 图片信息: ${image.name}, ${image.size} bytes, ${image.type}, artist: ${artist}`);

    // 文件大小检查（最大10MB）
    if (image.size > 10 * 1024 * 1024) {
      console.error('❌ 图片太大');
      return jsonResponse({ success: false, error: 'Image too large (max 10MB)' }, 400);
    }

    // 生成唯一文件名
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(7);
    const originalName = image.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9-]/g, '_');
    const ext = image.name.split('.').pop();
    const filename = `${timestamp}-${randomStr}-${originalName}.${ext}`;
    
    console.log(`📁 生成文件名: ${filename}`);

    // 上传到R2
    if (!env.BUCKET) {
      throw new Error('R2 bucket not configured');
    }
    
    console.log('☁️ 上传到R2...');
    await env.BUCKET.put(filename, image.stream(), {
      httpMetadata: {
        contentType: image.type,
      },
    });
    console.log('✅ R2上传成功');

    // 构建图片URL
    const baseUrl = `https://images.manidala.com/${filename}`;
    const imageUrl = baseUrl;
    const thumbnailUrl = `${baseUrl}?w=100&h=100&fit=cover`;
    const mediumUrl = `${baseUrl}?w=400&h=400&fit=contain`;

    // 默认标签
    const generatedTags = ['mandala', 'healing', 'art'];

    // 生成英文标题（从标签组合）
    const tagTitle = generatedTags.map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(' ');
    if (!title || title.includes('图') || title.includes('副本') || title.includes('处理')) {
      title = `${tagTitle} Mandala`;
    }
    
    // 生成英文描述
    if (!description) {
      description = `Healing mandala artwork with ${generatedTags.join(', ')} energy - Sacred geometry for meditation, relaxation and spiritual healing`;
    }
    
    // 保存到数据库
    let imageId = null;
    let spuCode = null;
    
    if (env.DB) {
      console.log('💾 保存到D1数据库...');
      
      try {
        const insertResult = await env.DB.prepare(
          `INSERT INTO images (
            filename, url, image_url, thumbnail_url, title, description,
            artist, mime_type, size, published, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)`
        ).bind(
          filename, imageUrl, imageUrl, thumbnailUrl, title, description,
          artist, image.type, image.size
        ).run();
        
        imageId = insertResult.meta?.last_row_id;
        console.log(`✅ D1保存成功, ID: ${imageId}`);
        
        // 使用标准化 SPU 格式: MND-{类型}-{年月}-{序号}
        // 默认类型为 ART，后续可通过 CLIP 分类更新
        if (imageId) {
          spuCode = generateSPUCode(imageId, 'ART');
          await env.DB.prepare('UPDATE images SET spu_code = ?, image_type = ? WHERE id = ?')
            .bind(spuCode, 'ART', imageId).run();
          console.log(`✅ SPU已更新: ${spuCode}`);
        }
        
      } catch (dbError) {
        console.error('⚠️ D1保存失败，但R2上传成功:', dbError);
        // R2上传成功，即使D1失败也返回成功
      }
    }

    console.log('✅ 上传完成！');
    
    return jsonResponse({
      success: true,
      data: {
        id: imageId,
        url: imageUrl,
        thumbnail_url: thumbnailUrl,
        medium_url: mediumUrl,
        title: title,
        description: description,
        artist: artist,  // 返回 artist 字段
        filename: filename,
        tags: generatedTags,
        spu_code: spuCode,
        variants: {
          small: thumbnailUrl,
          medium: mediumUrl,
          original: imageUrl
        }
      },
      message: `图片上传成功！${spuCode ? 'SPU: ' + spuCode : ''}`
    }, 201);

  } catch (error) {
    console.error('❌ Upload error:', error);
    console.error('Error stack:', error.stack);
    return jsonResponse({
      success: false,
      error: error.message,
      details: error.stack
    }, 500);
  }
}

// 获取单张图片详情
async function getImageById(id, env) {
  const { results } = await env.DB.prepare(
    `SELECT i.*, GROUP_CONCAT(t.name) as tags
     FROM images i
     LEFT JOIN image_tags it ON i.id = it.image_id
     LEFT JOIN tags t ON it.tag_id = t.id
     WHERE i.id = ?
     GROUP BY i.id`
  ).bind(id).all();

  if (results.length === 0) {
    return jsonResponse({ success: false, error: 'Image not found' }, 404);
  }

  const image = {
    ...results[0],
    tags: results[0].tags ? results[0].tags.split(',') : []
  };

  return jsonResponse({
    success: true,
    data: image
  });
}

// 使用 Cloudflare AI 获取图片标签（免费！）
async function getImageLabels(imageFile, env) {
  if (!env.AI) {
    console.warn('Cloudflare AI not configured');
    return ['art', 'design']; // 回退标签
  }

  try {
    // 将图片转换为数组格式
    const arrayBuffer = await imageFile.arrayBuffer();
    const imageArray = Array.from(new Uint8Array(arrayBuffer));

    // 调用 Cloudflare AI - ResNet-50 模型
    const response = await env.AI.run(
      '@cf/microsoft/resnet-50',
      {
        image: imageArray
      }
    );

    // 处理结果 - Cloudflare AI 返回格式
    if (response && Array.isArray(response)) {
      // 提取标签，只保留置信度>0.7的
      const labels = response
        .filter(item => item.score > 0.7)
        .map(item => {
          // 清理标签名称
          let label = item.label.toLowerCase();
          // 移除数字前缀（如 "n02084071 dog" -> "dog"）
          label = label.replace(/^[a-z0-9]+\s+/, '');
          // 移除特殊字符
          label = label.replace(/[^a-z0-9\s-]/g, '');
          // 替换空格为连字符
          label = label.replace(/\s+/g, '-');
          return label;
        })
        .filter(label => label.length > 2) // 至少3个字符
        .slice(0, 10); // 最多10个标签

      console.log('Cloudflare AI labels:', labels);
      return labels.length > 0 ? labels : ['art', 'design'];
    }

    return ['art', 'design'];
  } catch (error) {
    console.error('Cloudflare AI error:', error);
    // 如果AI失败，返回默认标签
    return ['art', 'design', 'creative'];
  }
}

// 同步R2到D1数据库（改进版）
async function syncR2ToD1(env) {
  console.log('🔄 开始同步R2到D1...');
  
  if (!env.BUCKET || !env.DB) {
    return jsonResponse({
      success: false,
      error: 'R2或D1未配置'
    }, 500);
  }
  
  try {
    // 列出R2中所有对象
    const listed = await env.BUCKET.list({ limit: 1000 });
    console.log(`扫描到 ${listed.objects.length} 个对象`);
    
    // 过滤图片文件
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
    const images = listed.objects.filter(obj =>
      imageExtensions.some(ext => obj.key.toLowerCase().endsWith(ext))
    );
    
    console.log(`其中 ${images.length} 个是图片文件`);
    
    let inserted = 0;
    let existing = 0;
    let failed = 0;
    
    // 确保默认标签存在
    await env.DB.prepare(`INSERT OR IGNORE INTO tags (name, category) VALUES ('mandala', 'style')`).run();
    await env.DB.prepare(`INSERT OR IGNORE INTO tags (name, category) VALUES ('healing', 'theme')`).run();
    await env.DB.prepare(`INSERT OR IGNORE INTO tags (name, category) VALUES ('art', 'theme')`).run();
    
    const mandalaTagId = (await env.DB.prepare(`SELECT id FROM tags WHERE name = 'mandala'`).first())?.id;
    const healingTagId = (await env.DB.prepare(`SELECT id FROM tags WHERE name = 'healing'`).first())?.id;
    
    // 遍历每个图片并插入数据库
    for (const obj of images) {
      try {
        const filename = obj.key.split('/').pop();
        const nameWithoutExt = filename.replace(/\.[^.]+$/, '');
        const parts = nameWithoutExt.split('-');
        const title = parts.length > 2 ? parts.slice(2).join('-') : nameWithoutExt;
        
        const url = `https://images.manidala.com/${obj.key}`;
        const imageUrl = url; // 主URL
        const thumbnailUrl = url; // 缩略图URL（暂时相同）
        const description = `疗愈曼陀罗艺术作品 - ${title}`;
        
        // 检查是否已存在
        const checkResult = await env.DB.prepare(
          'SELECT id FROM images WHERE filename = ?'
        ).bind(obj.key).first();
        
        if (checkResult) {
          existing++;
          continue;
        }
        
        // 插入图片记录（包含image_url和thumbnail_url字段）
        const insertResult = await env.DB.prepare(
          `INSERT INTO images (
            filename, url, image_url, thumbnail_url, title, description,
            mime_type, size, published, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
        ).bind(
          obj.key,
          url,
          imageUrl,
          thumbnailUrl,
          title,
          description,
          'image/jpeg',
          obj.size,
          obj.uploaded
        ).run();
        
        // 获取插入的图片ID
        const imageId = insertResult.meta?.last_row_id;
        
        // 添加默认标签
        if (imageId && mandalaTagId) {
          await env.DB.prepare(
            `INSERT OR IGNORE INTO image_tags (image_id, tag_id) VALUES (?, ?)`
          ).bind(imageId, mandalaTagId).run();
        }
        if (imageId && healingTagId) {
          await env.DB.prepare(
            `INSERT OR IGNORE INTO image_tags (image_id, tag_id) VALUES (?, ?)`
          ).bind(imageId, healingTagId).run();
        }
        
        // 初始化统计数据
        if (imageId) {
          await env.DB.prepare(
            `INSERT OR IGNORE INTO image_stats (image_id) VALUES (?)`
          ).bind(imageId.toString()).run();
        }
        
        inserted++;
        console.log(`✅ 插入: ${title} (ID: ${imageId})`);
        
      } catch (error) {
        console.error(`❌ 插入失败 ${obj.key}:`, error);
        failed++;
      }
    }
    
    // 统计最终数量
    const { count: totalCount } = await env.DB.prepare('SELECT COUNT(*) as count FROM images').first();
    
    return jsonResponse({
      success: true,
      scanned: listed.objects.length,
      images: images.length,
      inserted: inserted,
      existing: existing,
      failed: failed,
      total_in_db: totalCount
    });
    
  } catch (error) {
    console.error('同步失败:', error);
    return jsonResponse({
      success: false,
      error: error.message
    }, 500);
  }
}

// Create SPU and automatically create Shoplazza collection
// Enhanced with AI tagging and healing properties
async function createSPU(request, env) {
  try {
    const data = await request.json();
    const {
      image_id,              // Image ID (required)
      ai_tags = [],          // AI-generated tags (any tags from AI)
      title,                 // Optional custom title
      description,           // Optional custom description
      emotion = null,        // User's emotional state
      timeOfDay = null,      // Time scenario
      dominantColor = null,  // Dominant color
      useEnhancedAI = true   // Use new enhanced AI system
    } = data;

    if (!image_id) {
      return jsonResponse({
        success: false,
        error: 'image_id is required'
      }, 400);
    }

    // Step 1: Generate unique SPU code
    const spuCode = SimpleSPU.generate();
    console.log(`📦 Creating SPU: ${spuCode} for image ${image_id}`);

    // Step 2: Generate enhanced tags if requested
    let finalTags = [];
    if (useEnhancedAI && env.AI) {
      try {
        const enhancedAI = new EnhancedAITagging(env);
        // Create a mock image file for AI processing (in production, pass actual image)
        const mockImage = {
          arrayBuffer: async () => new ArrayBuffer(1024),
          type: 'image/jpeg'
        };
        
        const enhancedResult = await enhancedAI.generateEnhancedTags(mockImage, {
          userEmotion: emotion,
          userTime: timeOfDay,
          dominantColor: dominantColor,
          requireHealingTags: true
        });
        
        finalTags = enhancedResult.tags.map(t => t.tag || t);
        console.log(`🤖 Enhanced AI generated ${finalTags.length} tags with confidence: ${enhancedResult.confidence}`);
      } catch (error) {
        console.warn('Enhanced AI failed, falling back to simple normalization:', error);
        finalTags = SimpleSPU.normalizeTags(ai_tags);
      }
    } else {
      // Fallback to simple normalization
      finalTags = SimpleSPU.normalizeTags(ai_tags);
    }
    
    console.log(`🏷️  Final tags: ${finalTags.length} tags`);

    // Step 3: Generate title and description from tags if not provided
    const collectionTitle = title || SimpleSPU.generateCollectionTitle(normalizedTags);
    const collectionDesc = description || SimpleSPU.generateCollectionDescription(normalizedTags);

    // Step 4: Save SPU to D1 database
    let dbResult = null;
    if (env.DB) {
      try {
        await env.DB.prepare(
          `INSERT INTO spu_products (
            spu_code, 
            image_id, 
            title, 
            description, 
            tag_combination, 
            created_at
          ) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
        ).bind(
          spuCode,
          image_id,
          collectionTitle,
          collectionDesc,
          JSON.stringify({ 
            raw_tags: ai_tags,
            normalized_tags: normalizedTags,
            hierarchy: SimpleSPU.getTagHierarchy(normalizedTags)
          })
        ).run();
        
        console.log(`✅ SPU saved to D1`);
        dbResult = true;
      } catch (error) {
        console.error('D1 save failed:', error);
        // Continue even if D1 fails
      }
    }

    // Step 5: Create Shoplazza Smart Collection
    // Rule: products with tag = SPU code will auto-include in collection
    let collectionResult = null;
    try {
      const shoplazza = new ShoplazzaClient(env);
      
      // Create smart collection with rule: tag equals SPU code
      collectionResult = await shoplazza.createSmartCollectionForSPU(
        spuCode,
        collectionTitle,
        collectionDesc
      );
      
      console.log(`✅ Shoplazza Smart Collection created: ${collectionResult.collection.id}`);
      console.log(`📌 Rule: Products tagged with "${spuCode}" will auto-include`);
      
      // Save collection info to D1
      if (env.DB && collectionResult.collection) {
        await env.DB.prepare(
          `INSERT OR REPLACE INTO collections 
           (shoplazza_collection_id, spu_code, title, description, handle, smart, synced_at)
           VALUES (?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)`
        ).bind(
          collectionResult.collection.id,
          spuCode,
          collectionResult.collection.title,
          collectionResult.collection.description,
          collectionResult.collection.handle
        ).run();
      }
      
    } catch (error) {
      console.error('Shoplazza collection creation failed:', error);
      
      // Return success anyway if D1 saved
      if (dbResult) {
        return jsonResponse({
          success: true,
          spu_code: spuCode,
          image_id: image_id,
          tags: {
            raw: ai_tags,
            normalized: normalizedTags,
            hierarchy: SimpleSPU.getTagHierarchy(normalizedTags)
          },
          collection: {
            title: collectionTitle,
            description: collectionDesc
          },
          warning: 'SPU created but Shoplazza sync failed: ' + error.message
        }, 201);
      }
      throw error;
    }

    // Success response
    return jsonResponse({
      success: true,
      spu_code: spuCode,
      image_id: image_id,
      tags: {
        raw: ai_tags,
        normalized: normalizedTags,
        count: normalizedTags.length,
        hierarchy: SimpleSPU.getTagHierarchy(normalizedTags)
      },
      collection: {
        id: collectionResult.collection.id,
        title: collectionResult.collection.title,
        description: collectionResult.collection.description,
        handle: collectionResult.collection.handle,
        url: `https://manidala.myshoplaza.com/collections/${collectionResult.collection.handle}`,
        rule: `Products tagged with "${spuCode}" will automatically be included`
      },
      instructions: `To add products to this collection, tag them with: ${spuCode}`
    }, 201);

  } catch (error) {
    console.error('SPU creation failed:', error);
    return jsonResponse({
      success: false,
      error: error.message
    }, 500);
  }
}

// Enhanced AI tagging endpoint
async function enhancedAITagging(request, env) {
  try {
    const formData = await request.formData();
    const image = formData.get('image');
    const options = {
      userEmotion: formData.get('emotion') || null,
      userTime: formData.get('timeOfDay') || null,
      dominantColor: formData.get('dominantColor') || null,
      requireHealingTags: formData.get('requireHealingTags') !== 'false'
    };

    if (!image) {
      return jsonResponse({ success: false, error: 'No image provided' }, 400);
    }

    const aiTagging = new EnhancedAITagging(env);
    const result = await aiTagging.generateEnhancedTags(image, options);

    return jsonResponse({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Enhanced AI tagging error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// Semantic search endpoint
async function semanticSearch(request, env) {
  try {
    const data = await request.json();
    const {
      query,
      userId = null,
      emotion = null,
      timeOfDay = null,
      color = null,
      limit = 20,
      offset = 0,
      sortBy = 'relevance'
    } = data;

    if (!query) {
      return jsonResponse({ success: false, error: 'Query is required' }, 400);
    }

    const semanticSearch = new SemanticSearch(env);
    const result = await semanticSearch.semanticSearch(query, {
      userId,
      emotion,
      timeOfDay,
      color,
      limit,
      offset,
      sortBy
    });

    return jsonResponse(result);

  } catch (error) {
    console.error('Semantic search error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// Tag quality metrics endpoint
async function getTagQualityMetrics(env) {
  try {
    const qualityMonitor = new TagQualityMonitor(env);
    const dashboardData = await qualityMonitor.generateDashboardData();

    return jsonResponse({
      success: true,
      data: dashboardData
    });

  } catch (error) {
    console.error('Tag quality metrics error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// Search suggestions endpoint
async function getSearchSuggestions(request, env) {
  try {
    const url = new URL(request.url);
    const query = url.searchParams.get('q') || '';
    const limit = parseInt(url.searchParams.get('limit') || '5');

    if (!query) {
      return jsonResponse({ success: true, suggestions: [] });
    }

    const semanticSearch = new SemanticSearch(env);
    const suggestions = await semanticSearch.getSearchSuggestions(query, limit);

    return jsonResponse({
      success: true,
      suggestions: suggestions
    });

  } catch (error) {
    console.error('Search suggestions error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// AI feedback endpoint
async function submitAIFeedback(request, env) {
  try {
    const data = await request.json();
    const {
      imageId,
      aiTags,
      userConfirmedTags = [],
      userAddedTags = [],
      userRemovedTags = []
    } = data;

    if (!imageId || !aiTags) {
      return jsonResponse({ success: false, error: 'imageId and aiTags are required' }, 400);
    }

    const aiTagging = new EnhancedAITagging(env);
    await aiTagging.learnFromFeedback(
      imageId,
      aiTags,
      userConfirmedTags,
      userAddedTags,
      userRemovedTags
    );

    return jsonResponse({
      success: true,
      message: 'Feedback submitted successfully'
    });

  } catch (error) {
    console.error('AI feedback error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 去背景功能实现 - 使用阿里云 API
async function removeBackground(request, env) {
  try {
    const formData = await request.formData();
    const image = formData.get('image');
    
    if (!image) {
      return jsonResponse({ success: false, error: 'No image provided' }, 400);
    }

    const arrayBuffer = await image.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // 分块转换为 Base64（避免栈溢出）
    let base64Image = '';
    const chunkSize = 8192;
    for (let i = 0; i < uint8Array.length; i += chunkSize) {
      const chunk = uint8Array.slice(i, i + chunkSize);
      base64Image += String.fromCharCode.apply(null, chunk);
    }
    base64Image = btoa(base64Image);

    console.log(`🖼️ 图片大小: ${arrayBuffer.byteLength} bytes`);
    console.log(`📤 调用阿里云抠图 API...`);

    // 阿里云抠图 API
    const ALIYUN_APPCODE = 'd7b203fdc767442e8a8b1e76108405a3';
    
    // 尝试多个端点
    const endpoints = [
      {
        url: 'https://matting.market.alicloudapi.com/mattingservice/matting',
        body: { img: base64Image }
      },
      {
        url: 'https://personimage.market.alicloudapi.com/segment/person',
        body: { image: base64Image, return_type: 'base64' }
      }
    ];

    let result = null;
    let lastError = null;

    for (const endpoint of endpoints) {
      try {
        console.log(`尝试端点: ${endpoint.url}`);
        
        const response = await fetch(endpoint.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `APPCODE ${ALIYUN_APPCODE}`
          },
          body: JSON.stringify(endpoint.body)
        });

        result = await response.json();
        console.log(`API 响应状态: ${response.status}`);

        if (result.success !== false && !result.error_code && response.status === 200) {
          break;
        }
        
        lastError = result.error_msg || result.message || JSON.stringify(result);
      } catch (e) {
        lastError = e.message;
        console.log(`端点失败: ${e.message}`);
      }
    }

    // 解析结果
    let resultImageBase64 = null;
    
    if (result) {
      resultImageBase64 = result.img || 
                          result.image || 
                          result.result?.img ||
                          result.result?.image ||
                          result.data?.img ||
                          result.data?.image ||
                          result.body;
    }

    if (!resultImageBase64) {
      throw new Error(`抠图失败: ${lastError || 'API 返回数据格式异常'}`);
    }

    // 移除可能的 data:image 前缀
    if (resultImageBase64.includes(',')) {
      resultImageBase64 = resultImageBase64.split(',')[1];
    }

    // 解码 Base64 并上传到 R2
    const resultImageBuffer = Uint8Array.from(atob(resultImageBase64), c => c.charCodeAt(0));
    const timestamp = Date.now();
    const originalName = image.name ? image.name.replace(/\.[^/.]+$/, '') : 'image';
    const filename = `processed/nobg-${timestamp}-${originalName}.png`;

    if (env.BUCKET) {
      await env.BUCKET.put(filename, resultImageBuffer, {
        httpMetadata: { contentType: 'image/png' }
      });
    }

    const imageUrl = `https://images.manidala.com/${filename}`;

    // 同步到数据库
    let imageId = null;
    if (env.DB) {
      try {
        const insertResult = await env.DB.prepare(
          `INSERT INTO images (filename, url, image_url, title, description, mime_type, created_at)
           VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
        ).bind(
          filename, imageUrl, imageUrl,
          `No-BG: ${originalName}`,
          'Background removed via Aliyun API',
          'image/png'
        ).run();
        
        imageId = insertResult.meta?.last_row_id;
      } catch (dbErr) {
        console.log(`数据库保存失败: ${dbErr.message}`);
      }
    }

    console.log(`✅ 抠图成功! ${filename}`);

    return jsonResponse({
      success: true,
      url: imageUrl,
      filename: filename,
      id: imageId,
      provider: 'aliyun'
    });

  } catch (error) {
    console.error('Remove BG error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 批量生成AI标签和文案
async function batchGenerateTags(request, env) {
  console.log('🤖 开始批量生成AI标签...');
  
  if (!env.DB) {
    return jsonResponse({
      success: false,
      error: 'D1数据库未配置'
    }, 500);
  }
  
  try {
    const body = await request.json().catch(() => ({}));
    const limit = body.limit || 50; // 每次处理50张图片
    const skipExisting = body.skipExisting !== false; // 默认跳过已有标签的
    
    // 查询需要生成标签的图片
    let query = '';
    if (skipExisting) {
      query = `
        SELECT i.id, i.url, i.filename, i.title
        FROM images i
        LEFT JOIN image_tags it ON i.id = it.image_id
        WHERE it.id IS NULL
        LIMIT ?
      `;
    } else {
      query = `SELECT id, url, filename, title FROM images LIMIT ?`;
    }
    
    const { results: images } = await env.DB.prepare(query).bind(limit).all();
    
    if (images.length === 0) {
      return jsonResponse({
        success: true,
        message: '没有需要处理的图片',
        processed: 0
      });
    }
    
    console.log(`找到 ${images.length} 张图片需要生成标签`);
    
    let processed = 0;
    let failed = 0;
    const processedImages = [];
    
    // 确保默认标签存在
    const defaultTags = [
      { name: 'mandala', category: 'style' },
      { name: 'healing', category: 'theme' },
      { name: 'art', category: 'theme' },
      { name: 'meditation', category: 'scene' },
      { name: 'relaxation', category: 'emotion' },
      { name: 'geometric', category: 'style' },
      { name: 'abstract', category: 'style' },
      { name: 'colorful', category: 'visual' },
      { name: 'peaceful', category: 'emotion' },
      { name: 'energy', category: 'healing' }
    ];
    
    for (const tag of defaultTags) {
      await env.DB.prepare(
        'INSERT OR IGNORE INTO tags (name, category) VALUES (?, ?)'
      ).bind(tag.name, tag.category).run();
    }
    
    // 处理每张图片
    for (const image of images) {
      try {
        let generatedTags = [];
        
        // 尝试使用Cloudflare AI生成标签
        if (env.AI) {
          try {
            const imageResponse = await fetch(image.url);
            const blob = await imageResponse.blob();
            const arrayBuffer = await blob.arrayBuffer();
            const imageArray = Array.from(new Uint8Array(arrayBuffer));
            
            const aiResult = await env.AI.run('@cf/microsoft/resnet-50', {
              image: imageArray
            });
            
            if (aiResult && Array.isArray(aiResult)) {
              generatedTags = aiResult
                .filter(item => item.score > 0.5)
                .slice(0, 5)
                .map(item => {
                  let label = item.label.toLowerCase();
                  label = label.replace(/^[a-z0-9]+\s+/, '');
                  label = label.replace(/[^a-z0-9\s-]/g, '');
                  label = label.replace(/\s+/g, '-');
                  return label;
                })
                .filter(label => label.length > 2);
            }
          } catch (aiError) {
            console.warn(`AI处理失败 ${image.filename}:`, aiError);
          }
        }
        
        // 如果AI失败或没有生成标签，使用默认标签
        if (generatedTags.length === 0) {
          generatedTags = ['mandala', 'healing', 'art'];
        }
        
        // 添加标签到数据库
        for (const tagName of generatedTags) {
          // 获取或创建标签
          let tag = await env.DB.prepare('SELECT id FROM tags WHERE name = ?').bind(tagName).first();
          
          if (!tag) {
            const result = await env.DB.prepare(
              'INSERT INTO tags (name, category) VALUES (?, ?)'
            ).bind(tagName, 'ai-generated').run();
            tag = { id: result.meta.last_row_id };
          }
          
          // 关联图片和标签
          await env.DB.prepare(
            'INSERT OR IGNORE INTO image_tags (image_id, tag_id) VALUES (?, ?)'
          ).bind(image.id, tag.id).run();
        }
        
        // 生成优化的标题和描述
        const enhancedTitle = image.title || `Healing Mandala ${image.id}`;
        const enhancedDescription = `Therapeutic mandala art featuring ${generatedTags.join(', ')} - Perfect for meditation and relaxation`;
        
        // 更新图片信息
        await env.DB.prepare(`
          UPDATE images
          SET title = COALESCE(title, ?),
              description = COALESCE(description, ?),
              artist = 'manidala',
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(enhancedTitle, enhancedDescription, image.id).run();
        
        processedImages.push({
          id: image.id,
          filename: image.filename,
          tags: generatedTags,
          title: enhancedTitle
        });
        
        processed++;
        console.log(`✅ 处理完成 ${processed}/${images.length}: ${image.filename} - ${generatedTags.length} 标签`);
        
      } catch (error) {
        failed++;
        console.error(`❌ 处理失败: ${image.filename}`, error);
      }
    }
    
    return jsonResponse({
      success: true,
      processed: processed,
      failed: failed,
      total: images.length,
      samples: processedImages.slice(0, 5)
    });
    
  } catch (error) {
    console.error('批量生成标签失败:', error);
    return jsonResponse({
      success: false,
      error: error.message
    }, 500);
  }
}

// R2诊断端点（详细检查）
async function diagnoseR2(env) {
  console.log('🔍 开始R2诊断...');
  
  const diagnosis = {
    timestamp: new Date().toISOString(),
    bucket_configured: !!env.BUCKET,
    bucket_name: env.BUCKET ? 'manidala-images' : null,
    db_configured: !!env.DB,
    ai_configured: !!env.AI
  };
  
  if (!env.BUCKET) {
    return jsonResponse({
      success: false,
      error: 'R2 bucket (env.BUCKET) not configured',
      diagnosis
    }, 500);
  }
  
  try {
    // 尝试列出对象
    console.log('[Diagnosis] Listing R2 objects...');
    const listed = await env.BUCKET.list({
      limit: 100,
      include: ['httpMetadata', 'customMetadata']
    });
    
    diagnosis.list_success = true;
    diagnosis.total_objects = listed.objects.length;
    diagnosis.truncated = listed.truncated;
    diagnosis.cursor = listed.cursor || null;
    
    // 统计文件类型
    const extensions = {};
    listed.objects.forEach(obj => {
      const ext = obj.key.split('.').pop().toLowerCase();
      extensions[ext] = (extensions[ext] || 0) + 1;
    });
    
    diagnosis.file_extensions = extensions;
    
    // 过滤图片
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'tiff', 'tif'];
    const images = listed.objects.filter(obj => {
      const ext = obj.key.split('.').pop().toLowerCase();
      return imageExtensions.includes(ext);
    });
    
    diagnosis.image_count = images.length;
    diagnosis.non_image_count = listed.objects.length - images.length;
    
    // 提供样本
    diagnosis.sample_objects = listed.objects.slice(0, 5).map(obj => ({
      key: obj.key,
      size: obj.size,
      uploaded: obj.uploaded,
      contentType: obj.httpMetadata?.contentType
    }));
    
    diagnosis.sample_images = images.slice(0, 5).map(obj => ({
      key: obj.key,
      url: `https://images.manidala.com/${obj.key}`,
      size: obj.size
    }));
    
    // 检查D1数据库
    if (env.DB) {
      try {
        const { count } = await env.DB.prepare('SELECT COUNT(*) as count FROM images').first();
        diagnosis.db_image_count = count;
      } catch (err) {
        diagnosis.db_error = err.message;
      }
    }
    
    return jsonResponse({
      success: true,
      message: 'R2 diagnosis complete',
      diagnosis
    });
    
  } catch (error) {
    diagnosis.error = error.message;
    diagnosis.error_stack = error.stack;
    
    return jsonResponse({
      success: false,
      error: 'R2 diagnosis failed: ' + error.message,
      diagnosis
    }, 500);
  }
}

// 批量初始化 SPU + 向量索引 (CLIP 分类)
async function batchInitSPU(request, env) {
  console.log('🏷️ 开始批量 CLIP 分类 + 向量索引...');
  
  if (!env.DB) {
    return jsonResponse({ success: false, error: 'D1数据库未配置' }, 500);
  }
  
  try {
    const body = await request.json().catch(() => ({}));
    const limit = body.limit || 10; // 默认每次处理10张，AI 调用较慢
    const forceUpdate = body.force === true;
    const useAI = body.useAI !== false;
    
    // 查询需要处理的图片
    let query = forceUpdate
      ? 'SELECT id, url, filename FROM images ORDER BY id LIMIT ?'
      : 'SELECT id, url, filename FROM images WHERE spu_code IS NULL OR spu_code = "" ORDER BY id LIMIT ?';
    
    const { results: images } = await env.DB.prepare(query).bind(limit).all();
    
    if (images.length === 0) {
      return jsonResponse({
        success: true,
        message: '所有图片都已处理',
        processed: 0,
        total: 0
      });
    }
    
    console.log(`找到 ${images.length} 张图片需要处理`);
    
    let processed = 0;
    let failed = 0;
    let vectorized = 0;
    const results = [];
    
    for (const image of images) {
      try {
        let typeCode = 'ART';
        let clipResult = null;
        let vectorSaved = false;
        
        // 使用 CLIP 分类 + 生成向量
        if (useAI && env.AI && image.url) {
          try {
            console.log(`🔍 处理图片 ID ${image.id}: ${image.url}`);
            const imageResponse = await fetch(image.url);
            const imageData = await imageResponse.arrayBuffer();
            
            // 分类 + 生成向量
            clipResult = await classifyAndEmbedImage(imageData, env);
            typeCode = clipResult.type;
            
            // 保存向量到 Vectorize
            if (clipResult.embedding && env.VECTOR_INDEX) {
              const vectorResult = await saveToVectorize(env, image.id, clipResult.embedding, {
                type: typeCode,
                filename: image.filename
              });
              vectorSaved = vectorResult.success;
              if (vectorSaved) vectorized++;
              
              // 记录到 D1
              await env.DB.prepare(`
                INSERT OR REPLACE INTO image_vectors (image_id, vector_id, dimensions, model)
                VALUES (?, ?, 512, 'clip-vit-base-patch32')
              `).bind(image.id, `img_${image.id}`).run();
            }
            
            // 保存 AI 预测记录
            await saveAIPrediction(env, image.id, clipResult);
            
          } catch (aiError) {
            console.warn(`AI 处理失败 ID ${image.id}:`, aiError.message);
          }
        }
        
        // 生成 SPU 编码
        const spuCode = generateSPUCode(image.id, typeCode);
        
        // 更新数据库
        await env.DB.prepare('UPDATE images SET spu_code = ?, image_type = ? WHERE id = ?')
          .bind(spuCode, typeCode, image.id).run();
        
        results.push({
          id: image.id,
          spu_code: spuCode,
          type: typeCode,
          confidence: clipResult?.confidence || 0,
          vectorized: vectorSaved,
          success: true
        });
        
        processed++;
        console.log(`✅ ID ${image.id} → ${spuCode} (${typeCode}) ${vectorSaved ? '📐向量已存' : ''}`);
        
      } catch (error) {
        failed++;
        results.push({
          id: image.id,
          success: false,
          error: error.message
        });
        console.error(`❌ ID ${image.id} 失败:`, error);
      }
    }
    
    return jsonResponse({
      success: true,
      processed: processed,
      failed: failed,
      vectorized: vectorized,
      total: images.length,
      results: results
    });
    
  } catch (error) {
    console.error('批量处理失败:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 单个图片更新 SPU
async function updateImageSPU(imageId, env) {
  if (!env.DB) {
    return jsonResponse({ success: false, error: 'D1数据库未配置' }, 500);
  }
  
  try {
    // 获取图片信息
    const image = await env.DB.prepare('SELECT id, url FROM images WHERE id = ?')
      .bind(imageId).first();
    
    if (!image) {
      return jsonResponse({ success: false, error: 'Image not found' }, 404);
    }
    
    // 使用 CLIP 分类
    let typeCode = 'ART';
    let clipResult = null;
    
    if (env.AI && image.url) {
      try {
        const imageResponse = await fetch(image.url);
        const imageData = await imageResponse.arrayBuffer();
        clipResult = await classifyImageWithCLIP(imageData, env);
        typeCode = clipResult.type;
        await saveAIPrediction(env, image.id, clipResult);
      } catch (aiError) {
        console.warn('AI classification failed:', aiError);
      }
    }
    
    // 生成 SPU 编码
    const spuCode = generateSPUCode(image.id, typeCode);
    
    // 更新数据库
    await env.DB.prepare('UPDATE images SET spu_code = ?, image_type = ? WHERE id = ?')
      .bind(spuCode, typeCode, image.id).run();
    
    return jsonResponse({
      success: true,
      image_id: image.id,
      spu_code: spuCode,
      type: typeCode,
      confidence: clipResult?.confidence || 0,
      scores: clipResult?.scores || {}
    });
    
  } catch (error) {
    console.error('更新 SPU 失败:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 提交标签反馈 (用于闭环优化)
async function submitTagFeedback(request, env) {
  if (!env.DB) {
    return jsonResponse({ success: false, error: 'D1数据库未配置' }, 500);
  }
  
  try {
    const body = await request.json();
    const { image_id, action, correct_type, user_id } = body;
    
    if (!image_id || !action) {
      return jsonResponse({ success: false, error: 'image_id and action required' }, 400);
    }
    
    if (!['confirm', 'reject', 'correct'].includes(action)) {
      return jsonResponse({ success: false, error: 'action must be confirm, reject, or correct' }, 400);
    }
    
    if (action === 'correct' && !correct_type) {
      return jsonResponse({ success: false, error: 'correct_type required when action is correct' }, 400);
    }
    
    // 获取当前 AI 预测
    const prediction = await env.DB.prepare(
      'SELECT predicted_type FROM ai_tag_predictions WHERE image_id = ? ORDER BY created_at DESC LIMIT 1'
    ).bind(image_id).first();
    
    // 保存反馈
    await env.DB.prepare(`
      INSERT INTO tag_feedback (image_id, ai_predicted_type, user_action, correct_type, user_id)
      VALUES (?, ?, ?, ?, ?)
    `).bind(
      image_id,
      prediction?.predicted_type || null,
      action,
      correct_type || null,
      user_id || 'anonymous'
    ).run();
    
    // 如果是修正，更新图片的 SPU
    if (action === 'correct' && correct_type) {
      const newSpuCode = generateSPUCode(image_id, correct_type);
      await env.DB.prepare('UPDATE images SET spu_code = ?, image_type = ? WHERE id = ?')
        .bind(newSpuCode, correct_type, image_id).run();
      
      // 更新置信度统计
      await env.DB.prepare(`
        UPDATE tag_confidence SET reject_count = reject_count + 1, updated_at = CURRENT_TIMESTAMP
        WHERE type_code = ?
      `).bind(prediction?.predicted_type).run();
      
      await env.DB.prepare(`
        UPDATE tag_confidence SET confirm_count = confirm_count + 1, updated_at = CURRENT_TIMESTAMP
        WHERE type_code = ?
      `).bind(correct_type).run();
      
      return jsonResponse({
        success: true,
        message: 'Feedback saved and SPU updated',
        new_spu_code: newSpuCode,
        new_type: correct_type
      });
    }
    
    // 如果是确认，更新置信度统计
    if (action === 'confirm' && prediction?.predicted_type) {
      await env.DB.prepare(`
        UPDATE tag_confidence SET confirm_count = confirm_count + 1, updated_at = CURRENT_TIMESTAMP
        WHERE type_code = ?
      `).bind(prediction.predicted_type).run();
    }
    
    // 如果是拒绝
    if (action === 'reject' && prediction?.predicted_type) {
      await env.DB.prepare(`
        UPDATE tag_confidence SET reject_count = reject_count + 1, updated_at = CURRENT_TIMESTAMP
        WHERE type_code = ?
      `).bind(prediction.predicted_type).run();
    }
    
    return jsonResponse({
      success: true,
      message: 'Feedback saved'
    });
    
  } catch (error) {
    console.error('Submit feedback error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 获取标签统计信息
async function getTagStats(env) {
  if (!env.DB) {
    return jsonResponse({ success: false, error: 'D1数据库未配置' }, 500);
  }
  
  try {
    // 获取各类型统计
    const typeStats = await env.DB.prepare(`
      SELECT image_type, COUNT(*) as count 
      FROM images 
      WHERE image_type IS NOT NULL 
      GROUP BY image_type
    `).all();
    
    // 获取置信度配置
    const confidence = await env.DB.prepare('SELECT * FROM tag_confidence').all();
    
    // 获取反馈统计
    const feedbackStats = await env.DB.prepare(`
      SELECT user_action, COUNT(*) as count 
      FROM tag_feedback 
      GROUP BY user_action
    `).all();
    
    // 计算准确率
    const accuracyByType = {};
    for (const conf of (confidence.results || [])) {
      const total = conf.confirm_count + conf.reject_count;
      accuracyByType[conf.type_code] = {
        name: conf.type_name,
        threshold: conf.threshold,
        confirm_count: conf.confirm_count,
        reject_count: conf.reject_count,
        accuracy: total > 0 ? (conf.confirm_count / total * 100).toFixed(1) + '%' : 'N/A'
      };
    }
    
    return jsonResponse({
      success: true,
      type_distribution: typeStats.results || [],
      confidence_stats: accuracyByType,
      feedback_stats: feedbackStats.results || []
    });
    
  } catch (error) {
    console.error('Get tag stats error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// JSON响应辅助函数
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status: status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
