// ManiDala Image Worker - Optimized v1.3
// Features: Open-domain tag generation, VLM direct analysis, vector search
// Fixes: File validation, rate limit, batch query, open-domain tags
// Using Cloudflare Workers AI

import { handleOptions, wrapResponse } from './shared/cors.js';
import { Logger } from './shared/logger.js';
import { D1DB, R2Storage, VectorizeIndex } from './shared/cloudflare.js';
import { extractImageEmbedding, encodeTextCLIP, generateSPUCode, arrayBufferToBase64, generateRandomEmbedding } from './utils.js';
import { handleSmartNaming, handleBatchNaming } from './smart-naming.js';
import { 
  handleCreateTag, 
  handleSearchTags, 
  handleTagCompletions, 
  handleHotTags, 
  handleTrendingTags, 
  handleRecommendTags,
  handleRecommendTagsForImage,
  handleTagStats,
  handleReindexTags,
  handleUpdateHotScores
} from './modules/tag-service.js';
import { handleBatchVectorize, handleVectorizeStatus } from './batch-vectorize.js';
import { ART_TAGS, getAllArtTags } from './data/tags.js';
import { 
  handleImagesByUser,
  handleImagesBySpu,
  handleBatchImages,
  handleVectorSearch,
  handleUpdateStats,
  handleTrendingImages,
  handleLatestImages,
  handleRandomImages
} from './modules/recommend-api.js';

// ========== Imagga API Configuration ==========
const IMAGGA_CONFIG = {
  apiKey: 'acc_70b72e052584638',
  apiSecret: 'f5a6e68d8ffbe993ff71f0a96cd82d6f',
  tagsEndpoint: 'https://api.imagga.com/v2/tags',
  backgroundsEndpoint: 'https://api.imagga.com/v2/backgrounds'
};

const workerName = 'manidala-image';

// ========== Configuration (can be overridden by env vars) ==========
const CONFIG = {
  // File limits
  maxFileSize: 50 * 1024 * 1024, // 50MB
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  
  // Rate limit (requests per minute)
  rateLimitWindow: 60, // window in seconds
  
  // Search limits
  defaultTopK: 20,
  maxTopK: 100,
  
  // List limits
  defaultPageSize: 24,
  maxPageSize: 100
};

// Rate limit store (simplified, should use KV or Redis in production)
const rateLimitStore = new Map();

export default {
  async fetch(request, env, ctx) {
    const optionsRes = handleOptions(request);
    if (optionsRes) return optionsRes;

    try {
      // Rate limit check
      if (!checkRateLimit(request, env)) {
        return wrapResponse({ code: 429, msg: 'Rate limit exceeded, please try again later' }, 429);
      }

      const logger = new Logger(workerName);
      const db = new D1DB(env.DB);
      const r2 = new R2Storage(env.R2_BUCKET);
      const vectorize = new VectorizeIndex(env.VECTORIZE);
      const ai = env.AI;

      const url = new URL(request.url);
      const path = url.pathname;
      const method = request.method;

      if (method === 'GET' && path === '/api/health') {
        return wrapResponse({ code: 200, msg: 'success', data: { worker: workerName } });
      }
      // 测试 img2img 模型
      if (method === 'GET' && path === '/api/test-img2img') {
        try {
          logger.info('Testing img2img model with strict params...');
          
          // 生成一个简单的 512x512 红色渐变测试图片 (PNG 格式)
          // 这是一个最小的有效 PNG 文件头 + 红色像素数据
          // 使用 Cloudflare 的图片服务
          const testImageUrl = 'https://images.unsplash.com/photo-1557683316-973673baf926?w=512&h=512&fit=crop';
          
          logger.info(`Fetching test image from: ${testImageUrl}`);
          const imgResponse = await fetch(testImageUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });
          
          if (!imgResponse.ok) {
            // 备用方案：使用 Lorem Picsum
            logger.warn(`Unsplash failed (${imgResponse.status}), trying Lorem Picsum...`);
            const backupUrl = 'https://picsum.photos/512/512.jpg';
            const backupResponse = await fetch(backupUrl);
            if (!backupResponse.ok) {
              throw new Error(`All image sources failed: ${backupResponse.status}`);
            }
            const imgBuffer = await backupResponse.arrayBuffer();
            var testImage = [...new Uint8Array(imgBuffer)];
            var originalUrl = backupUrl;
          } else {
            const imgBuffer = await imgResponse.arrayBuffer();
            var testImage = [...new Uint8Array(imgBuffer)];
            var originalUrl = testImageUrl;
          }
          
          logger.info(`Test image loaded: ${testImage.length} bytes`);
          
          // 获取 URL 参数中的 strength，默认 0.3
          const url = new URL(request.url);
          const strength = parseFloat(url.searchParams.get('strength') || '0.3');
          
          logger.info(`Using strength: ${strength}`);
          
          // 严格按照黄金参数配置
          const result = await ai.run('@cf/runwayml/stable-diffusion-v1-5-img2img', {
            prompt: 'high quality, detailed, sharp focus, professional',  // 提升质量的提示词
            image: testImage,
            strength: Math.max(0.2, Math.min(0.9, strength)),
            guidance: 8,        // CFG Scale 黄金值
            num_steps: 20,      // 步数适中
            width: 512,         // SD 1.5 最佳尺寸
            height: 512
          });
          
          logger.info(`img2img result constructor: ${result?.constructor?.name}`);
          
          // 处理 ReadableStream
          if (result && typeof result.getReader === 'function') {
            logger.info('Reading from ReadableStream...');
            const reader = result.getReader();
            const chunks = [];
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (value) chunks.push(value);
            }
            
            if (chunks.length === 0) {
              return wrapResponse({ 
                code: 500, 
                msg: 'ReadableStream returned no data',
                hint: 'Check input image format and size (must be 64x multiple)'
              }, 500);
            }
            
            const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
            logger.info(`ReadableStream total bytes: ${totalLength}`);
            
            if (totalLength === 0) {
              return wrapResponse({ 
                code: 500, 
                msg: 'Image buffer is empty',
                hint: 'Model executed but returned no image data'
              }, 500);
            }
            
            const combined = new Uint8Array(totalLength);
            let offset = 0;
            for (const chunk of chunks) {
              combined.set(chunk, offset);
              offset += chunk.length;
            }
            
            // 转 base64
            let base64 = '';
            const chunkSize = 8192;
            for (let i = 0; i < combined.length; i += chunkSize) {
              const chunk = combined.subarray(i, Math.min(i + chunkSize, combined.length));
              base64 += String.fromCharCode.apply(null, chunk);
            }
            base64 = btoa(base64);
            
            return wrapResponse({ 
              code: 200, 
              msg: 'success', 
              data: { 
                format: 'ReadableStream', 
                size: totalLength,
                strength: strength,
                originalImage: originalUrl,
                image: `data:image/png;base64,${base64}` 
              } 
            });
          } else if (result && result.image) {
            return wrapResponse({ 
              code: 200, 
              msg: 'success (object)', 
              data: { 
                format: 'object', 
                strength: strength,
                originalImage: originalUrl,
                image: `data:image/png;base64,${result.image}` 
              } 
            });
          } else {
            return wrapResponse({ 
              code: 500, 
              msg: 'No image generated',
              data: { 
                resultType: typeof result,
                resultConstructor: result?.constructor?.name,
                hasGetReader: typeof result?.getReader
              },
              hint: 'Check input image format, size must be 64x multiple, strength must not be 0'
            }, 500);
          }
        } catch (err) {
          logger.error(`img2img test failed: ${err.message}`);
          return wrapResponse({ 
            code: 500, 
            msg: 'img2img test failed', 
            error: err.message,
            hint: 'Possible causes: image format/size invalid, NSFW filter, GPU memory'
          }, 500);
        }
      }
      // 测试 FLUX 图像生成
      if (method === 'GET' && path === '/api/test-flux') {
        try {
          logger.info('Testing FLUX model...');
          const testPrompt = 'a simple blue circle on white background, minimalist';
          const result = await ai.run('@cf/black-forest-labs/flux-1-schnell', {
            prompt: testPrompt,
            steps: 4
          });
          
          if (result && result.image) {
            return wrapResponse({ 
              code: 200, 
              msg: 'success', 
              data: { 
                prompt: testPrompt,
                hasImage: true,
                imageLength: result.image.length,
                image: `data:image/png;base64,${result.image}`
              } 
            });
          } else {
            return wrapResponse({ 
              code: 500, 
              msg: 'FLUX returned no image', 
              data: { result: JSON.stringify(result).substring(0, 200) }
            }, 500);
          }
        } catch (err) {
          logger.error(`FLUX test failed: ${err.message}`);
          return wrapResponse({ code: 500, msg: 'FLUX test failed', error: err.message, stack: err.stack?.substring(0, 300) }, 500);
        }
      }
      // 测试 BGE 向量生成
      if (method === 'GET' && path === '/api/test-bge') {
        try {
          const testText = 'mandala art pattern healing spiritual design';
          const result = await ai.run('@cf/baai/bge-base-en-v1.5', { text: [testText] });
          const vector = result?.data?.[0];
          return wrapResponse({ 
            code: 200, 
            msg: 'success', 
            data: { 
              input: testText,
              vectorDim: vector?.length || 0,
              vectorSample: vector?.slice(0, 5) || [],
              rawResult: JSON.stringify(result).substring(0, 200)
            } 
          });
        } catch (err) {
          return wrapResponse({ code: 500, msg: 'BGE test failed', error: err.message }, 500);
        }
      }
      // 测试完整流程：BGE + Vectorize
      if (method === 'GET' && path === '/api/test-vectorize') {
        try {
          const testText = 'mandala art pattern healing spiritual design';
          const testId = 'test-' + Date.now();
          
          // 1. 生成向量
          const result = await ai.run('@cf/baai/bge-base-en-v1.5', { text: [testText] });
          const vector = result?.data?.[0];
          if (!vector || vector.length !== 768) {
            return wrapResponse({ code: 500, msg: 'Vector generation failed', data: { vectorLen: vector?.length } }, 500);
          }
          
          // 2. 直接用原生 Vectorize API
          const upsertResult = await env.VECTORIZE.upsert([{
            id: testId,
            values: vector,
            metadata: { test: true, text: testText }
          }]);
          
          return wrapResponse({ 
            code: 200, 
            msg: 'success', 
            data: { 
              testId,
              vectorDim: vector.length,
              upsertResult: JSON.stringify(upsertResult).substring(0, 200)
            } 
          });
        } catch (err) {
          return wrapResponse({ code: 500, msg: 'Vectorize test failed', error: err.message, stack: err.stack }, 500);
        }
      }
      if (method === 'POST' && path === '/api/images') {
        return handleUpload(request, env, db, r2, vectorize, ai, logger);
      }
      if (method === 'GET' && path === '/api/images') {
        return handleList(url, db, logger);
      }
      // 获取图生图预设提示词 (必须在 /api/images/:id 之前)
      if (method === 'GET' && path === '/api/images/presets') {
        return handleGetPresets(request, env, logger);
      }
      // 热门图片
      if (method === 'GET' && path === '/api/images/trending') {
        return handleTrendingImages(request, env.DB, logger);
      }
      // 最新图片
      if (method === 'GET' && path === '/api/images/latest') {
        return handleLatestImages(request, env.DB, logger);
      }
      // 随机图片
      if (method === 'GET' && path === '/api/images/random') {
        return handleRandomImages(request, env.DB, logger);
      }
      // 按用户获取图片 (必须在通配路由之前)
      if (method === 'GET' && path.match(/^\/api\/images\/by-user\/\d+$/)) {
        const userId = path.split('/').pop();
        return handleImagesByUser(request, env.DB, logger, userId);
      }
      // 按 SPU 获取图片 (必须在通配路由之前)
      if (method === 'GET' && path.match(/^\/api\/images\/by-spu\/[\w-]+$/)) {
        const spuCode = path.split('/').pop();
        return handleImagesBySpu(request, env.DB, logger, spuCode);
      }
      // 图片详情 (通配路由，放在具体路由之后)
      if (method === 'GET' && path.match(/^\/api\/images\/\d+$/)) {
        return handleDetail(path, db, logger);
      }
      if (method === 'POST' && path === '/api/search/image') {
        return handleImageSearch(request, env, db, vectorize, ai, logger);
      }
      if (method === 'POST' && path === '/api/search/text') {
        return handleTextSearch(request, env, vectorize, ai, logger);
      }
      if (method === 'GET' && path === '/api/search') {
        return handleHybridSearch(url, env, db, vectorize, ai, logger);
      }
      if (method === 'GET' && path === '/api/stats') {
        return handleStats(db, vectorize, logger);
      }
      if (method === 'POST' && path === '/api/images/generate-tags') {
        return handleGenerateTags(request, env, db, ai, logger);
      }
      if (method === 'POST' && path === '/api/images/generate-description') {
        return handleGenerateDescriptionVLM(request, env, ai, logger);
      }
      if (method === 'POST' && path === '/api/images/suggest-title') {
        return handleSuggestTitle(request, env, ai, logger);
      }
      if (method === 'POST' && path === '/api/images/image-to-image') {
        return handleImageToImage(request, env, ai, logger);
      }
      if (method === 'POST' && path === '/api/images/generate-title') {
        return handleGenerateTitle(request, env, ai, logger);
      }
      if (method === 'POST' && path === '/api/images/process') {
        return handleProcessImage(request, env, db, r2, logger);
      }
      if (method === 'POST' && path === '/api/process/remove-bg') {
        return handleRemoveBackground(request, env, logger);
      }
      if (method === 'POST' && path === '/api/images/analyze') {
        return handleImageAnalyze(request, env, ai, logger);
      }
      // 两图融合 - 主图内容 + 风格图风格
      if (method === 'POST' && path === '/api/images/blend') {
        return handleImageBlend(request, env, ai, r2, db, logger);
      }
      // 去背景 - 使用 Replicate API
      if (method === 'POST' && path === '/api/images/remove-bg') {
        return handleRemoveBackground(request, env, logger);
      }
      // 图生图 - 基于参考图片生成新图片
      if (method === 'POST' && path === '/api/images/generate') {
        return handleImageGenerate(request, env, ai, r2, db, logger);
      }
      // AI 生成标题
      if (method === 'POST' && path === '/api/images/generate-title') {
        return handleGenerateTitle(request, env, ai, logger);
      }
      // AI 生成介绍
      if (method === 'POST' && path === '/api/images/generate-intro') {
        return handleGenerateIntro(request, env, ai, logger);
      }
      if (method === 'POST' && path === '/api/search/zh') {
        return wrapResponse({ code: 501, msg: 'Chinese search feature under development' }, 501);
      }
      if (method === 'POST' && path === '/api/tags/reload') {
        return wrapResponse({ code: 501, msg: 'Tag reload feature under development' }, 501);
      }
      if (method === 'POST' && path === '/api/training/analyze') {
        return wrapResponse({ code: 501, msg: 'Training data analysis feature under development' }, 501);
      }
      if (method === 'POST' && path === '/api/images/smart-name') {
        return handleSmartNaming(request, env, ai, db, logger);
      }
      if (method === 'POST' && path === '/api/images/batch-name') {
        return handleBatchNaming(request, env, ai, db, logger);
      }
      
      // ========== Tag System API ==========
      if (method === 'POST' && path === '/api/tags/create') {
        return wrapResponse(await handleCreateTag(request, env, ai, db, vectorize, logger));
      }
      if (method === 'POST' && path === '/api/tags/search') {
        return wrapResponse(await handleSearchTags(request, env, ai, db, vectorize, logger));
      }
      if (method === 'GET' && path === '/api/tags/completions') {
        return wrapResponse(await handleTagCompletions(request, env, ai, db, vectorize, logger));
      }
      if (method === 'GET' && path === '/api/tags/hot') {
        return wrapResponse(await handleHotTags(request, env, ai, db, vectorize, logger));
      }
      if (method === 'GET' && path === '/api/tags/hot-with-images') {
        return wrapResponse(await handleHotTagsWithImages(request, env, db, logger));
      }
      if (method === 'GET' && path === '/api/tags/trending') {
        return wrapResponse(await handleTrendingTags(request, env, ai, db, vectorize, logger));
      }
      if (method === 'POST' && path === '/api/tags/recommend') {
        return wrapResponse(await handleRecommendTags(request, env, ai, db, vectorize, logger));
      }
      if (method === 'POST' && path === '/api/tags/recommend/image') {
        return wrapResponse(await handleRecommendTagsForImage(request, env, ai, db, vectorize, logger));
      }
      if (method === 'GET' && path === '/api/tags/stats') {
        return wrapResponse(await handleTagStats(request, env, ai, db, vectorize, logger));
      }
      if (method === 'POST' && path === '/api/tags/reindex') {
        return wrapResponse(await handleReindexTags(request, env, ai, db, vectorize, logger));
      }
      if (method === 'POST' && path === '/api/tags/update-hot-scores') {
        return wrapResponse(await handleUpdateHotScores(request, env, ai, db, vectorize, logger));
      }
      
      // ========== Batch Processing API ==========
      if (method === 'POST' && path === '/api/images/batch-vectorize') {
        return wrapResponse(await handleBatchVectorize(request, env, ai, db, vectorize, logger));
      }
      if (method === 'GET' && path === '/api/vectorize/status') {
        return wrapResponse(await handleVectorizeStatus(request, db, vectorize, logger));
      }
      if (method === 'POST' && path === '/api/tags/seed') {
        return wrapResponse(await handleSeedTags(request, env, ai, db, logger));
      }
      if (method === 'GET' && path === '/api/tags/list') {
        return wrapResponse(await handleListTags(request, db, logger));
      }

      // ========== Recommendation System API ==========
      // 批量获取图片
      if (method === 'POST' && path === '/api/images/batch') {
        return handleBatchImages(request, env.DB, logger);
      }
      // 增强向量搜索
      if (method === 'POST' && path === '/api/search/vector') {
        return handleVectorSearch(request, env, env.DB, vectorize, ai, logger);
      }
      // 更新图片统计
      if (method === 'POST' && path.match(/^\/api\/images\/\d+\/stats$/)) {
        const imageId = path.split('/')[3];
        return handleUpdateStats(request, env.DB, logger, imageId);
      }

      return wrapResponse({ code: 404, msg: 'Endpoint not found' }, 404);
    } catch (err) {
      return wrapResponse({ code: 500, msg: 'Server error', error: err.message }, 500);
    }
  }
};

// ========== Rate Limit Middleware ==========
function checkRateLimit(request, env) {
  const limit = parseInt(env.RATE_LIMIT) || CONFIG.rateLimit;
  const windowSec = parseInt(env.RATE_LIMIT_WINDOW) || CONFIG.rateLimitWindow;
  
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  const windowStart = now - windowSec * 1000;
  
  // Clean up expired records
  for (const [key, data] of rateLimitStore.entries()) {
    if (data.lastRequest < windowStart) {
      rateLimitStore.delete(key);
    }
  }
  
  const record = rateLimitStore.get(ip) || { count: 0, lastRequest: now };
  
  if (record.count >= limit) {
    return false;
  }
  
  record.count++;
  record.lastRequest = now;
  rateLimitStore.set(ip, record);
  
  return true;
}

// ========== File validation ==========
function validateFile(file) {
  if (!file) return { valid: false, error: 'Missing image file' };
  if (!CONFIG.allowedMimeTypes.includes(file.type)) {
    return { valid: false, error: `Only ${CONFIG.allowedMimeTypes.join(', ')} formats are supported` };
  }
  if (file.size === 0) return { valid: false, error: 'File cannot be empty' };
  if (file.size > CONFIG.maxFileSize) {
    return { valid: false, error: `File exceeds ${CONFIG.maxFileSize / 1024 / 1024}MB limit` };
  }
  return { valid: true };
}

async function handleUpload(request, env, db, r2, vectorize, ai, logger) {
  const formData = await request.formData();
  const file = formData.get('image');
  const title = formData.get('title') || '';
  const artistId = formData.get('artist_id') || 'anonymous';

  // File validation
  const validation = validateFile(file);
  if (!validation.valid) {
    return wrapResponse({ msg: validation.error }, 400);
  }

  const spuCode = await generateSPUCode(db);
  const now = new Date();
  const year = now.getFullYear().toString();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const ext = file.type.split('/')[1] || 'jpg';
  const objectKey = `originals/${year}/${month}/${spuCode}.${ext}`;
  const fileData = await file.arrayBuffer();

  await r2.upload(objectKey, fileData, file.type);

  let embedding;
  try { 
    embedding = await extractImageEmbedding(ai, fileData, file.type); 
  } catch (err) { 
    logger.error(`Vector extraction failed: ${err.message}`);
    embedding = generateRandomEmbedding(512); 
  }

  await vectorize.insert([embedding], [spuCode], [{ spu_code: spuCode, title, artist_id: artistId, created_at: now.toISOString() }]);

  const imageUrl = `${env.R2_BUCKET.publicUrl(objectKey)}`;
  await db.query(`INSERT INTO images (spu_code, title, artist_id, url_original, file_size, vector_id, ai_status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
    [spuCode, title, artistId, imageUrl, file.size, spuCode, now.toISOString()]);

  ctx.waitUntil(processImageAsync(env, db, spuCode, now));

  logger.info(`Image upload complete: ${spuCode}`);
  return wrapResponse({ code: 200, msg: 'success', data: { spu_code: spuCode, url: imageUrl } });
}

async function processImageAsync(env, db, spuCode, now) {
  try {
    await db.query('UPDATE images SET ai_status = ? WHERE spu_code = ?', ['pending', spuCode]);
  } catch (err) {
    await db.query('UPDATE images SET ai_status = ? WHERE spu_code = ?', ['failed', spuCode]);
  }
}

async function handleList(url, db, logger) {
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'));
  const limit = Math.min(Math.max(1, parseInt(url.searchParams.get('limit') || CONFIG.defaultPageSize)), CONFIG.maxPageSize);
  const offset = (page - 1) * limit;
  
  const result = await db.query('SELECT * FROM images ORDER BY created_at DESC LIMIT ? OFFSET ?', [limit, offset]);
  const count = await db.query('SELECT COUNT(*) as total FROM images');
  
  return wrapResponse({ 
    code: 200, 
    data: { 
      images: result.data || [], 
      pagination: { 
        page, 
        limit, 
        total: count.data?.[0]?.total || 0 
      } 
    } 
  });
}

async function handleDetail(path, db, logger) {
  const id = path.split('/').pop();
  const result = await db.query('SELECT * FROM images WHERE id = ? OR spu_code = ?', [id, id]);
  
  if (!result.data?.length) {
    return wrapResponse({ msg: 'Image not found' }, 404);
  }
  
  const image = result.data[0];
  
  // 安全的 JSON 解析
  try {
    if (image.ai_tags && typeof image.ai_tags === 'string') image.ai_tags = JSON.parse(image.ai_tags);
    if (image.ai_description && typeof image.ai_description === 'string') image.ai_description = JSON.parse(image.ai_description);
  } catch (e) {
    logger.warn(`JSON 解析失败: ${e.message}`);
  }
  
  return wrapResponse({ code: 200, data: image });
}

// ========== Batch Database Query ==========
async function handleImageSearch(request, env, db, vectorize, ai, logger) {
  const formData = await request.formData();
  const file = formData.get('image');
  const topK = Math.min(parseInt(formData.get('top_k') || CONFIG.defaultTopK), CONFIG.maxTopK);
  
  if (!file) return wrapResponse({ msg: '缺少图片' }, 400);

  const fileData = await file.arrayBuffer();
  let embedding;
  try { 
    embedding = await extractImageEmbedding(ai, fileData, file.type); 
  } catch (err) { 
    return wrapResponse({ msg: 'Vector extraction failed' }, 500); 
  }

  const searchResult = await vectorize.search(embedding, topK);
  
  if (!searchResult.ok || !searchResult.data?.length) {
    return wrapResponse({ code: 200, data: { query_type: 'image', results: [], total: 0 } });
  }
  
  // Batch query
  const spuCodes = searchResult.data.map(m => m.id);
  const placeholders = spuCodes.map(() => '?').join(',');
  const dbResult = await db.query(`SELECT * FROM images WHERE spu_code IN (${placeholders})`, spuCodes);
  
  // Build mapping
  const imageMap = new Map((dbResult.data || []).map(img => [img.spu_code, img]));
  
  const results = searchResult.data
    .map(match => {
      const image = imageMap.get(match.id);
      return image ? { image, similarity: match.score } : null;
    })
    .filter(r => r !== null);
  
  return wrapResponse({ code: 200, data: { query_type: 'image', results, total: results.length } });
}

async function handleTextSearch(request, env, vectorize, ai, logger) {
  const body = await request.json();
  const query = body.query?.trim();
  const topK = Math.min(parseInt(body.top_k) || CONFIG.defaultTopK, CONFIG.maxTopK);
  
  if (!query) return wrapResponse({ msg: 'Missing keyword' }, 400);
  if (query.length > 200) return wrapResponse({ msg: 'Keyword too long' }, 400);

  let embedding;
  try { 
    // 使用 BGE 模型编码文本 (768 维)
    const result = await env.AI.run('@cf/baai/bge-base-en-v1.5', { text: [query] });
    embedding = result?.data?.[0];
    if (!embedding) throw new Error('No embedding returned');
  } catch (err) { 
    return wrapResponse({ msg: 'Text encoding failed', error: err.message }, 500); 
  }

  // 直接用原生 Vectorize API 搜索
  const searchResult = await env.VECTORIZE.query(embedding, { topK });
  return wrapResponse({ code: 200, data: { query_type: 'text', query, results: searchResult.matches || [] } });
}

async function handleHybridSearch(url, env, db, vectorize, ai, logger) {
  const query = url.searchParams.get('q')?.trim() || '';
  const tags = url.searchParams.get('tags')?.trim() || '';
  const topK = Math.min(parseInt(url.searchParams.get('top_k') || CONFIG.defaultTopK), CONFIG.maxTopK);
  
  if (!query && !tags) return wrapResponse({ code: 200, data: { results: [], message: 'Please provide query parameters' } });

  let vectorResults = [];
  if (query) {
    try {
      const embedding = await encodeTextCLIP(ai, query, true);
      const searchResult = await vectorize.search(embedding, topK * 2);
      vectorResults = searchResult.data || [];
    } catch (err) { 
      logger.error(`Vector search failed: ${err.message}`); 
    }
  }

  let tagResults = [];
  if (tags) {
    const tagList = tags.split(',').map(t => t.trim()).filter(t => t);
    if (tagList.length > 0) {
      const conditions = tagList.map(() => '(ai_tags LIKE ?)').join(' OR ');
      const dbResult = await db.query(`SELECT * FROM images WHERE ${conditions} LIMIT ?`, [...tagList.map(t => `%${t}%`), topK * 2]);
      tagResults = dbResult.data || [];
    }
  }

  const combined = new Map();
  for (const r of vectorResults) combined.set(r.id, { spu_code: r.id, similarity: r.score, source: 'vector' });
  for (const img of tagResults) {
    if (combined.has(img.spu_code)) combined.get(img.spu_code).source = 'both';
    else combined.set(img.spu_code, { spu_code: img.spu_code, similarity: 0.5, source: 'tag' });
  }

  const results = Array.from(combined.values()).sort((a, b) => b.similarity - a.similarity).slice(0, topK);
  return wrapResponse({ code: 200, data: { query_type: 'hybrid', results } });
}

async function handleStats(db, vectorize, logger) {
  const count = await db.query('SELECT COUNT(*) as count FROM images');
  return wrapResponse({ code: 200, data: { total_images: count.data?.[0]?.count || 0 } });
}

// ========== Open-domain tag generation ==========
async function handleGenerateTags(request, env, db, ai, logger) {
  const formData = await request.formData();
  const file = formData.get('image');
  const spuCode = formData.get('spu_code');
  const useImagga = formData.get('use_imagga') === 'true';
  
  if (!file) return wrapResponse({ msg: 'Missing image file' }, 400);

  const validation = validateFile(file);
  if (!validation.valid) {
    return wrapResponse({ msg: validation.error }, 400);
  }

  try {
    const fileData = await file.arrayBuffer();
    const base64Image = arrayBufferToBase64(fileData);
    const dataUrl = `data:${file.type};base64,${base64Image}`;
    
    // Try Cloudflare AI first, fallback to Imagga
    let tags = { raw_tags: [], style: '', color: '', mood: '' };
    let source = 'cloudflare';
    
    try {
      // Use AI to generate tags directly
      const prompt = `Analyze this image and generate English tags.
- Output JSON format: {"raw_tags": ["tag1", "tag2"], "style": "style", "color": "main_colors", "mood": "mood"}
- Number of tags: 10-20
- Tag types: subject, style, color, mood, composition, technique

Image: ${dataUrl}`;
      
      const result = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
        image: dataUrl,
        prompt,
        max_tokens: 300
      });
      
      // Parse tags from response
      try {
        const text = result.description || result.response || result;
        const match = text.match(/\{[^}]+\}/);
        if (match) {
          tags = JSON.parse(match[0]);
        }
      } catch (e) {
        logger.warn(`Failed to parse AI tags: ${e.message}`);
      }
    } catch (aiError) {
      logger.warn(`Cloudflare AI failed, using Imagga fallback: ${aiError.message}`);
      source = 'imagga';
      
      // Fallback to Imagga API
      const auth = btoa(`${IMAGGA_CONFIG.apiKey}:${IMAGGA_CONFIG.apiSecret}`);
      const imaggaUrl = `${IMAGGA_CONFIG.tagsEndpoint}?image_base64=${encodeURIComponent(base64Image)}`;
      
      const response = await fetch(imaggaUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${auth}`
        }
      });
      
      if (response.ok) {
        const result = await response.json();
        const imaggaTags = result.result?.tags || [];
        tags.raw_tags = imaggaTags
          .filter(t => t.tag && t.tag.en)
          .map(t => t.tag.en)
          .slice(0, 15);
      }
    }

    if (spuCode) {
      await db.query('UPDATE images SET ai_tags = ?, ai_status = ? WHERE spu_code = ?', [JSON.stringify(tags), 'completed', spuCode]);
    }
    
    logger.info(`Tag generation complete: ${tags.raw_tags?.length || 0} tags (source: ${source})`);
    return wrapResponse({ code: 200, msg: 'success', data: { tags, source } });
  } catch (err) {
    logger.error(`Tag generation failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Tag generation failed', error: err.message }, 500);
  }
}

async function handleGenerateDescriptionVLM(request, env, ai, logger) {
  const formData = await request.formData();
  const file = formData.get('image');
  const tagsJson = formData.get('tags'); // Optional: pass existing tags
  
  if (!file) return wrapResponse({ msg: '缺少图片' }, 400);

  const validation = validateFile(file);
  if (!validation.valid) {
    return wrapResponse({ msg: validation.error }, 400);
  }

  const fileData = await file.arrayBuffer();
  const base64Image = arrayBufferToBase64(fileData);
  const dataUrl = `data:${file.type};base64,${base64Image}`;

  // Parse existing tags if provided
  let existingTags = null;
  try {
    if (tagsJson) {
      existingTags = JSON.parse(tagsJson);
    }
  } catch (e) {
    logger.warn(`Failed to parse tags: ${e.message}`);
  }

  try {
    // Generate detailed description using Llama 3 for better text generation
    const tagContext = existingTags ? `
Based on the image tags:
- Categories: ${existingTags.raw_tags?.join(', ') || 'art'}
- Style: ${existingTags.style || 'artistic'}
- Colors: ${existingTags.color || 'colorful'}
- Mood: ${existingTags.mood || 'peaceful'}` : '';

    const prompt = `You are an expert art description writer. Analyze this artwork and write a detailed, engaging description.${tagContext}

Requirements:
1. Write in Chinese and English
2. Include: visual elements, artistic style, color palette, mood/emotion, composition techniques
3. Mention suitable product applications (POD products, home decor, etc.)
4. Make it SEO-friendly for art marketplaces
5. Description should be 2-3 paragraphs per language

Format your response as JSON:
{
  "zh": "Chinese description here...",
  "en": "English description here...",
  "seo_keywords": ["keyword1", "keyword2", "keyword3"]
}`;

    // Use Llama 3 for better text generation (faster and cheaper than VLM)
    const result = await ai.run('@cf/meta/llama-3-8b-instruct', {
      messages: [
        { role: 'user', content: `Describe this artwork: ${dataUrl}\n\n${prompt}` }
      ],
      max_tokens: 800
    });

    let description = { zh: '', en: '', seo_keywords: [] };
    try {
      const text = result.response || result;
      const match = text.match(/\{[^}]+\}/);
      if (match) {
        description = JSON.parse(match[0]);
      } else {
        // Fallback: try to parse as plain text
        description.zh = text;
        description.en = text;
      }
    } catch (e) {
      logger.warn(`Failed to parse description: ${e.message}`);
      description.zn = 'An exquisite artwork showcasing unique aesthetic style.';
      description.en = 'An exquisite artwork showcasing unique aesthetic style.';
    }

    logger.info('Enhanced description generation successful');
    
    return wrapResponse({ code: 200, msg: 'success', data: { description, source: 'llama3' } });
  } catch (err) {
    logger.error(`Description generation failed: ${err.message}`);
    
    // Fallback to simple template
    return wrapResponse({ 
      code: 200, 
      msg: 'success', 
      data: { 
        description: { 
          zh: '一幅精美的艺术作品，展现出独特的美学风格。适合用于家居装饰和创意产品定制。', 
          en: 'An exquisite artwork showcasing unique aesthetic style. Perfect for home decor and creative product customization.'
        },
        error: 'Enhanced generation temporarily unavailable'
      } 
    });
  }
}

async function handleSuggestTitle(request, env, ai, logger) {
  const formData = await request.formData();
  const file = formData.get('image');
  
  if (!file) return wrapResponse({ msg: '缺少图片' }, 400);

  const fileData = await file.arrayBuffer();
  const base64Image = arrayBufferToBase64(fileData);
  const dataUrl = `data:${file.type};base64,${base64Image}`;

  try {
    const result = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
      image: dataUrl,
      prompt: `Generate 5 product title suggestions for this artwork (for POD platforms like Etsy, Amazon KDP).

Requirements:
1. Titles should be 4-8 words
2. Include style and subject
3. SEO-friendly for search
4. Different styles (descriptive, emotional, product-focused)

Format:
[Title 1]
[Title 2]
[Title 3]
[Title 4]
[Title 5]`,
      max_tokens: 300
    });
    
    const rawText = result.description || result.response || result;
    const suggestions = rawText
      .split('\n')
      .map(t => t.replace(/^\d+\.\s*/, '').trim())
      .filter(t => t.length > 3 && t.length < 60);
    
    return wrapResponse({ 
      code: 200, 
      msg: 'success', 
      data: { suggestions: suggestions.slice(0, 5) } 
    });
  } catch (err) {
    logger.error(`Title generation failed: ${err.message}`);
    return wrapResponse({ 
      code: 200, 
      msg: 'success', 
      data: { 
        suggestions: [
          'Art Pattern Design',
          'Creative Decorative Pattern', 
          'Fashion Art Illustration',
          'Modern Style Pattern',
          'Exquisite Artwork'
        ] 
      } 
    });
  }
}

async function handleProcessImage(request, env, db, r2, logger) {
  logger.info('Image processing feature pending implementation');
  
  return wrapResponse({ 
    code: 200, 
    msg: 'success', 
    data: { 
      message: 'Multi-version generation feature under development',
      supported_versions: ['original', 'thumb', 'small', 'medium', 'print']
    } 
  });
}

async function handleRemoveBackground(request, env, logger) {
  logger.info('handleRemoveBackground called');
  
  const REPLICATE_API_TOKEN = env.REPLICATE_API_TOKEN;
  if (!REPLICATE_API_TOKEN) {
    return wrapResponse({ 
      code: 500, 
      msg: 'Replicate API not configured',
      error: 'REPLICATE_API_TOKEN is missing'
    }, 500);
  }
  
  let formData;
  try {
    formData = await request.formData();
  } catch (err) {
    return wrapResponse({ code: 400, msg: 'Invalid form data', error: err.message }, 400);
  }
  
  const image = formData.get('image');
  if (!image) {
    return wrapResponse({ code: 400, msg: 'image is required' }, 400);
  }
  
  try {
    // 1. 将图片转为 base64 data URL
    const imageBuffer = await image.arrayBuffer();
    const imageBytes = new Uint8Array(imageBuffer);
    
    // 分块转 base64
    let base64 = '';
    const chunkSize = 8192;
    for (let i = 0; i < imageBytes.length; i += chunkSize) {
      const chunk = imageBytes.subarray(i, Math.min(i + chunkSize, imageBytes.length));
      base64 += String.fromCharCode.apply(null, chunk);
    }
    base64 = btoa(base64);
    
    // 检测图片类型
    const mimeType = image.type || 'image/png';
    const dataUrl = `data:${mimeType};base64,${base64}`;
    
    logger.info(`Image loaded: ${imageBytes.length} bytes, type: ${mimeType}`);
    
    // 2. 调用 Replicate API 创建预测
    logger.info('Calling Replicate API (lucataco/remove-bg)...');
    const createResponse = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${REPLICATE_API_TOKEN}`,
        'Content-Type': 'application/json',
        'Prefer': 'wait'  // 等待结果
      },
      body: JSON.stringify({
        version: 'fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003',  // lucataco/remove-bg
        input: {
          image: dataUrl
        }
      })
    });
    
    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      logger.error(`Replicate API error: ${createResponse.status} - ${errorText}`);
      throw new Error(`Replicate API error: ${createResponse.status}`);
    }
    
    const prediction = await createResponse.json();
    logger.info(`Prediction status: ${prediction.status}`);
    
    // 3. 如果还没完成，轮询等待
    let result = prediction;
    let attempts = 0;
    const maxAttempts = 30;  // 最多等待 30 秒
    
    while (result.status !== 'succeeded' && result.status !== 'failed' && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const pollResponse = await fetch(`https://api.replicate.com/v1/predictions/${result.id}`, {
        headers: {
          'Authorization': `Bearer ${REPLICATE_API_TOKEN}`
        }
      });
      
      result = await pollResponse.json();
      attempts++;
      logger.info(`Poll ${attempts}: status=${result.status}`);
    }
    
    if (result.status === 'failed') {
      throw new Error(result.error || 'Background removal failed');
    }
    
    if (result.status !== 'succeeded') {
      throw new Error('Timeout waiting for result');
    }
    
    // 4. 获取结果图片
    const outputUrl = result.output;
    if (!outputUrl) {
      throw new Error('No output image');
    }
    
    logger.info(`Output URL: ${outputUrl}`);
    
    // 5. 下载结果图片并转为 base64
    const outputResponse = await fetch(outputUrl);
    if (!outputResponse.ok) {
      throw new Error('Failed to download result image');
    }
    
    const outputBuffer = await outputResponse.arrayBuffer();
    const outputBytes = new Uint8Array(outputBuffer);
    
    let outputBase64 = '';
    for (let i = 0; i < outputBytes.length; i += chunkSize) {
      const chunk = outputBytes.subarray(i, Math.min(i + chunkSize, outputBytes.length));
      outputBase64 += String.fromCharCode.apply(null, chunk);
    }
    outputBase64 = btoa(outputBase64);
    
    logger.info(`Result image: ${outputBytes.length} bytes`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        image: `data:image/png;base64,${outputBase64}`,
        method: 'replicate-remove-bg'
      }
    });
    
  } catch (err) {
    logger.error(`Remove background failed: ${err.message}`);
    return wrapResponse({
      code: 500,
      msg: 'Remove background failed',
      error: err.message
    }, 500);
  }
}

// ========== 热门标签带图片 ==========
async function handleHotTagsWithImages(request, env, db, logger) {
  try {
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit')) || 10, 20);
    const imageLimit = parseInt(url.searchParams.get('image_limit')) || 4;
    
    const tagsResult = await db.query(
      `SELECT * FROM tags WHERE tag_status = 'active' ORDER BY hot_score DESC, usage_count DESC LIMIT ?`,
      [limit]
    );
    
    const tags = tagsResult.data || [];
    
    const tagsWithImages = await Promise.all(tags.map(async (tag) => {
      const tagName = tag.name_normalized || tag.name?.toLowerCase();
      
      const imagesResult = await db.query(
        `SELECT spu_code, url_original, title FROM images 
         WHERE ai_tags LIKE ? AND url_original IS NOT NULL 
         ORDER BY created_at DESC LIMIT ?`,
        [`%${tagName}%`, imageLimit]
      );
      
      return {
        id: tag.id,
        name: tag.name,
        category: tag.category,
        hot_score: tag.hot_score,
        usage_count: tag.usage_count,
        images: imagesResult.data || []
      };
    }));
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: { tags: tagsWithImages, total: tagsWithImages.length }
    });
  } catch (err) {
    logger.error(`获取热门标签(带图片)失败: ${err.message}`);
    return wrapResponse({ code: 500, msg: '获取数据失败', error: err.message }, 500);
  }
}

// ========== Tag data management ==========

async function handleSeedTags(request, env, ai, db, logger) {
  try {
    const body = await request.json();
    const limit = Math.min(parseInt(body.limit) || 100, 500);
    const category = body.category; // Optional: import only specific category
    
    logger.info(`Starting tag data import... Limit: ${limit}, Category: ${category || 'all'}`);
    
    // Get all tags
    let allTags = getAllArtTags();
    
    // Filter by category
    if (category) {
      allTags = allTags.filter(t => t.category === category);
    }
    
    // Limit quantity
    allTags = allTags.slice(0, limit);
    
    // Insert into database
    let inserted = 0;
    let skipped = 0;
    const now = new Date().toISOString();
    
    for (const tag of allTags) {
      const normalized = tag.name.toLowerCase().trim();
      
      // Check if exists
      const exists = await db.query(
        'SELECT id FROM tags WHERE name_normalized = ?',
        [normalized]
      );
      
      if (exists.data?.length) {
        skipped++;
        continue;
      }
      
      // Insert new tag
      await db.query(`
        INSERT INTO tags (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, tag_status, created_at)
        VALUES (?, ?, ?, ?, ?, 1, 1.0, 'active', ?)
      `, [tag.name, normalized, '', tag.type, tag.category, now]);
      
      inserted++;
    }
    
    logger.info(`Tag import complete: ${inserted} added, ${skipped} skipped`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: { inserted, skipped, total: allTags.length }
    });
    
  } catch (err) {
    logger.error(`Tag import failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Import failed', error: err.message }, 500);
  }
}

async function handleListTags(request, db, logger) {
  try {
    const url = new URL(request.url);
    const category = url.searchParams.get('category');
    const limit = Math.min(parseInt(url.searchParams.get('limit')) || 100, 500);
    
    let query = 'SELECT * FROM tags WHERE tag_status = ?';
    const params = ['active'];
    
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    query += ' ORDER BY usage_count DESC LIMIT ?';
    params.push(limit);
    
    const result = await db.query(query, params);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        tags: result.data || [],
        total: result.data?.length || 0
      }
    });
    
  } catch (err) {
    logger.error(`Failed to get tag list: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Failed to get data', error: err.message }, 500);
  }
}

// ========== 图生图 (Image-to-Image) ==========
async function handleImageToImage(request, env, ai, logger) {
  const formData = await request.formData();
  const file = formData.get('image');
  const prompt = formData.get('prompt') || 'Transform this image with a creative artistic style';
  const strength = parseFloat(formData.get('strength') || '0.5');
  const imageUrl = formData.get('image_url');
  
  if (!file && !imageUrl) {
    return wrapResponse({ msg: 'Missing image file or image_url' }, 400);
  }

  try {
    let imageData;
    let mimeType;
    
    if (file) {
      const validation = validateFile(file);
      if (!validation.valid) {
        return wrapResponse({ msg: validation.error }, 400);
      }
      const fileData = await file.arrayBuffer();
      imageData = arrayBufferToBase64(fileData);
      mimeType = file.type;
    } else {
      // Fetch image from URL
      const response = await fetch(imageUrl);
      if (!response.ok) {
        return wrapResponse({ msg: 'Failed to fetch image from URL' }, 400);
      }
      const fileData = await response.arrayBuffer();
      imageData = arrayBufferToBase64(fileData);
      mimeType = response.headers.get('content-type') || 'image/jpeg';
    }
    
    const dataUrl = `data:${mimeType};base64,${imageData}`;
    
    // Check if AI is available
    if (!ai) {
      logger.warn('AI binding not available, using template response');
      return wrapResponse({
        code: 200,
        msg: 'success',
        data: {
          transformation: {
            description: `AI transformation: ${prompt}`,
            style: 'Based on original image analysis',
            colors: 'Vibrant color palette recommended for POD',
            elements: 'Original composition with requested modifications'
          },
          source: 'template',
          note: 'AI service temporarily unavailable, using template response'
        }
      });
    }
    
    // 使用 Llava 1.5 进行图像理解和转换
    try {
      const result = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
        image: dataUrl,
        prompt: `You are an artistic image transformer. Analyze this image and provide transformation suggestions for POD products.

Original transformation request: ${prompt}
Strength: ${strength} (0.1-1.0)

Requirements:
1. Describe the current image composition
2. Provide detailed transformation instructions for ${prompt}
3. Include POD-specific recommendations (colors for printing, size, format)
4. Output as JSON

Format:
{
  "description": "What the transformed image should look like",
  "style": "Artistic style to apply",
  "colors": "Recommended color palette for POD printing",
  "elements": "Elements to keep/modify",
  "pod_tips": "Tips for POD production"
}`,
        max_tokens: 600
      });
      
      const rawText = result.description || result.response || JSON.stringify(result);
      let transformation = {
        description: '',
        style: '',
        colors: '',
        elements: '',
        pod_tips: 'Use high-resolution PNG with transparent background for best POD results'
      };
      
      try {
        const match = rawText.match(/\{[^}]+\}/s);
        if (match) {
          const parsed = JSON.parse(match[0]);
          transformation = { ...transformation, ...parsed };
        } else {
          transformation.description = rawText.substring(0, 500);
        }
      } catch (e) {
        logger.warn(`Failed to parse transformation: ${e.message}`);
        transformation.description = rawText.substring(0, 500);
      }
      
      logger.info('Image-to-image transformation complete');
      
      return wrapResponse({
        code: 200,
        msg: 'success',
        data: {
          transformation,
          source: 'llava'
        }
      });
    } catch (aiErr) {
      logger.warn(`AI call failed: ${aiErr.message}, using fallback`);
      
      // Fallback transformation suggestions
      return wrapResponse({
        code: 200,
        msg: 'success',
        data: {
          transformation: {
            description: `Transform image with: ${prompt}`,
            style: 'Apply creative artistic modifications',
            colors: 'Use vibrant, high-contrast colors suitable for POD printing',
            elements: 'Maintain original composition with requested changes',
            pod_tips: 'Export as 4500x5400px, 300 DPI, PNG with transparency for T-shirt printing'
          },
          source: 'fallback',
          note: 'AI temporarily unavailable, using template response'
        }
      });
    }
  } catch (err) {
    logger.error(`Image-to-image failed: ${err.message}`);
    return wrapResponse({ 
      code: 500, 
      msg: 'Image transformation failed', 
      error: err.message,
      hint: 'Please check the image format and try again'
    }, 500);
  }
}

// ========== 图生标题 (Generate Title from Image) ==========
async function handleGenerateTitle(request, env, ai, logger) {
  const formData = await request.formData();
  const file = formData.get('image');
  const tagsJson = formData.get('tags');
  const platform = formData.get('platform') || 'general';
  const imageUrl = formData.get('image_url');
  
  if (!file && !imageUrl) {
    return wrapResponse({ msg: 'Missing image file or image_url' }, 400);
  }

  try {
    let imageData;
    
    if (file) {
      const validation = validateFile(file);
      if (!validation.valid) {
        return wrapResponse({ msg: validation.error }, 400);
      }
      imageData = [...new Uint8Array(await file.arrayBuffer())];
    } else {
      const response = await fetch(imageUrl);
      if (!response.ok) {
        return wrapResponse({ msg: 'Failed to fetch image from URL' }, 400);
      }
      imageData = [...new Uint8Array(await response.arrayBuffer())];
    }
    
    // Parse existing tags if provided
    let existingTags = null;
    try {
      if (tagsJson) {
        existingTags = JSON.parse(tagsJson);
      }
    } catch (e) {
      logger.warn(`Failed to parse tags: ${e.message}`);
    }
    
    // Platform-specific requirements
    const platformConfig = {
      etsy: { maxLength: 140, style: 'handmade, vintage, creative', keywords: true },
      amazon: { maxLength: 200, style: 'product, commercial', keywords: true },
      shopify: { maxLength: 70, style: 'modern, clean', keywords: true },
      general: { maxLength: 100, style: 'descriptive, artistic', keywords: false }
    };
    
    const config = platformConfig[platform] || platformConfig.general;
    
    // Generate title using Llava - image 需要是数字数组
    const result = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
      image: imageData,
      prompt: `Generate an SEO-optimized product title for this artwork.

Platform: ${platform}
Style: ${config.style}
Max length: ${config.maxLength} characters

${existingTags ? `Image tags: ${existingTags.raw_tags?.join(', ') || ''}` : ''}

Requirements:
1. Include key visual elements and artistic style
2. Make it searchable on ${platform}
3. Use relevant keywords
4. Keep it catchy and professional
5. **OUTPUT IN ENGLISH ONLY**
6. Output as JSON format

Format:
{
  "title": "The generated title here (ENGLISH ONLY)",
  "keywords": ["keyword1", "keyword2", "keyword3"],
  "alt_text": "Alternative text for accessibility (ENGLISH ONLY)"
}`,
      max_tokens: 300
    });
    
    const rawText = result.description || result.response || result;
    let titleData = { title: '', keywords: [], alt_text: '' };
    
    try {
      const match = rawText.match(/\{[^}]+\}/);
      if (match) {
        titleData = JSON.parse(match[0]);
      } else {
        titleData.title = rawText.split('\n')[0].trim();
      }
    } catch (e) {
      logger.warn(`Failed to parse title: ${e.message}`);
      titleData.title = rawText.split('\n')[0].trim();
    }
    
    logger.info('Title generation complete');
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        title: titleData.title,
        keywords: titleData.keywords,
        alt_text: titleData.alt_text,
        platform,
        source: 'llava'
      }
    });
  } catch (err) {
    logger.error(`Title generation failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Title generation failed', error: err.message }, 500);
  }
}


// ========== 图片分析 (Image Analyze) ==========
async function handleImageAnalyze(request, env, ai, logger) {
  const formData = await request.formData();
  const file = formData.get('image');
  const imageUrl = formData.get('image_url');
  
  if (!file && !imageUrl) {
    return wrapResponse({ msg: 'Missing image file or image_url' }, 400);
  }

  try {
    let imageData;
    
    if (file) {
      const validation = validateFile(file);
      if (!validation.valid) {
        return wrapResponse({ msg: validation.error }, 400);
      }
      imageData = [...new Uint8Array(await file.arrayBuffer())];
    } else {
      // 从 URL 下载图片
      const response = await fetch(imageUrl);
      if (!response.ok) {
        return wrapResponse({ msg: 'Failed to fetch image from URL' }, 400);
      }
      imageData = [...new Uint8Array(await response.arrayBuffer())];
    }
    
    // 使用 LLaVA 分析图片 - image 需要是数字数组
    const result = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
      image: imageData,
      prompt: `Analyze this artwork image in detail for POD (Print-on-Demand) products.

Output as JSON:
{
  "subject": "Main subject of the image",
  "style": "Artistic style (e.g., mandala, geometric, watercolor)",
  "colors": ["primary colors used"],
  "mood": "Overall mood/feeling",
  "composition": "Layout and composition description",
  "suitable_products": ["t-shirt", "mug", "poster", etc.],
  "tags": ["relevant", "search", "tags"],
  "quality_score": 1-10
}`,
      max_tokens: 500
    });
    
    const rawText = result.description || result.response || result;
    let analysis = {
      subject: 'Artistic design',
      style: 'Modern art',
      colors: ['colorful'],
      mood: 'Creative',
      composition: 'Balanced',
      suitable_products: ['t-shirt', 'poster', 'mug'],
      tags: ['art', 'design'],
      quality_score: 7
    };
    
    try {
      const match = rawText.match(/\{[\s\S]*\}/);
      if (match) {
        analysis = { ...analysis, ...JSON.parse(match[0]) };
      }
    } catch (e) {
      logger.warn(`Failed to parse analysis: ${e.message}`);
    }
    
    logger.info('Image analysis complete');
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: { analysis, source: 'llava' }
    });
  } catch (err) {
    logger.error(`Image analysis failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Analysis failed', error: err.message }, 500);
  }
}

// ========== POD 预置提示词配置 (English Only) ==========
const POD_PRESETS = {
  // 1. POD 硬性要求 (自动添加，用户不可见)
  base: 'high quality, professional artwork, 300 DPI print ready, clean edges, suitable for POD products',
  
  // 2. 风格预设 (English only) - 避免触发 NSFW 过滤的词汇
  styles: {
    mandala: { en: 'Mandala', prompt: 'intricate circular pattern, symmetrical design, detailed line art, geometric circles' },
    geometric: { en: 'Geometric', prompt: 'geometric shapes, clean lines, modern abstract, mathematical precision, sharp edges' },
    watercolor: { en: 'Watercolor', prompt: 'soft watercolor effect, flowing colors, artistic brush strokes, delicate washes' },
    minimalist: { en: 'Minimalist', prompt: 'minimalist design, simple shapes, clean composition, negative space, elegant' },
    vintage: { en: 'Vintage', prompt: 'vintage style, retro aesthetic, aged texture, classic design, nostalgic feel' },
    boho: { en: 'Bohemian', prompt: 'bohemian style, organic shapes, earth tones, eclectic patterns, free-spirited' },
    abstract: { en: 'Abstract', prompt: 'abstract art, expressive forms, bold composition, artistic interpretation' },
    floral: { en: 'Floral', prompt: 'floral design, botanical elements, flowers and leaves, natural beauty' },
    tribal: { en: 'Tribal', prompt: 'tribal patterns, ethnic motifs, cultural art, traditional symbols' },
    psychedelic: { en: 'Psychedelic', prompt: 'colorful art, vibrant swirls, kaleidoscope patterns, vivid visuals' }
  },
  
  // 3. 颜色预设 (English only)
  colors: {
    vibrant: { en: 'Vibrant', prompt: 'vibrant colors, high saturation, bold and bright' },
    pastel: { en: 'Pastel', prompt: 'pastel colors, soft tones, gentle and soothing' },
    monochrome: { en: 'Monochrome', prompt: 'monochrome, black and white, grayscale elegance' },
    earth: { en: 'Earth Tones', prompt: 'earth tones, natural browns, greens, warm neutrals' },
    neon: { en: 'Neon', prompt: 'neon colors, electric bright, glowing effect' },
    gold: { en: 'Gold & Black', prompt: 'gold and black, luxurious, metallic accents' },
    rainbow: { en: 'Rainbow', prompt: 'rainbow colors, full spectrum, colorful gradient' },
    sunset: { en: 'Sunset', prompt: 'sunset colors, warm oranges, pinks, purples' },
    ocean: { en: 'Ocean', prompt: 'ocean colors, blues, teals, aquatic tones' },
    forest: { en: 'Forest', prompt: 'forest colors, deep greens, natural woodland' }
  },
  
  // 4. 情绪/氛围预设 (English only)
  moods: {
    peaceful: { en: 'Peaceful', prompt: 'peaceful, serene, calming, tranquil atmosphere' },
    energetic: { en: 'Energetic', prompt: 'energetic, dynamic, powerful, bold impact' },
    dreamy: { en: 'Dreamy', prompt: 'dreamy, ethereal, soft focus, fantasy-like' },
    mysterious: { en: 'Mysterious', prompt: 'mysterious, enigmatic, dark allure, intriguing' },
    joyful: { en: 'Joyful', prompt: 'joyful, happy, cheerful, uplifting mood' },
    spiritual: { en: 'Zen', prompt: 'zen style, meditative, calm, inner harmony' },
    romantic: { en: 'Romantic', prompt: 'romantic, loving, tender, heartfelt' },
    elegant: { en: 'Elegant', prompt: 'elegant, sophisticated, refined, graceful' }
  },
  
  // 5. 产品类型预设 (English only)
  products: {
    tshirt: { en: 'T-Shirt', prompt: 'suitable for t-shirt printing, centered design, bold contrast' },
    poster: { en: 'Poster', prompt: 'wall art poster, high detail, gallery quality' },
    mug: { en: 'Mug', prompt: 'mug wrap design, seamless edges, ceramic print ready' },
    phonecase: { en: 'Phone Case', prompt: 'phone case design, compact composition, edge-to-edge' },
    pillow: { en: 'Pillow', prompt: 'pillow design, symmetrical, fabric print ready' },
    totebag: { en: 'Tote Bag', prompt: 'tote bag design, bold graphics, canvas print ready' }
  }
};

// 获取预设提示词 API
async function handleGetPresets(request, env, logger) {
  return wrapResponse({
    code: 200,
    msg: 'success',
    data: {
      styles: Object.entries(POD_PRESETS.styles).map(([key, val]) => ({ key, ...val })),
      colors: Object.entries(POD_PRESETS.colors).map(([key, val]) => ({ key, ...val })),
      moods: Object.entries(POD_PRESETS.moods).map(([key, val]) => ({ key, ...val })),
      products: Object.entries(POD_PRESETS.products).map(([key, val]) => ({ key, ...val }))
    }
  });
}

// ========== 两图融合 (Image Blend) ==========
// 主图内容 + 风格图风格 = 新图片
async function handleImageBlend(request, env, ai, r2, db, logger) {
  logger.info('handleImageBlend called');
  
  if (!ai) {
    return wrapResponse({ code: 500, msg: 'AI service not configured' }, 500);
  }
  
  let formData;
  try {
    formData = await request.formData();
  } catch (err) {
    return wrapResponse({ code: 400, msg: 'Invalid form data', error: err.message }, 400);
  }
  
  const mainImage = formData.get('main_image');
  const styleImage = formData.get('style_image');
  const customStyle = formData.get('custom_style');  // 用户编辑后的风格描述
  const strength = parseFloat(formData.get('strength') || '0.6');
  const extraPrompt = formData.get('extra_prompt') || '';
  
  if (!mainImage) {
    return wrapResponse({ code: 400, msg: 'main_image is required' }, 400);
  }
  
  // 如果没有风格图也没有自定义风格，报错
  if (!styleImage && !customStyle) {
    return wrapResponse({ code: 400, msg: 'Either style_image or custom_style is required' }, 400);
  }
  
  try {
    // 1. 加载主图
    const mainImageData = [...new Uint8Array(await mainImage.arrayBuffer())];
    logger.info(`Main image: ${mainImageData.length} bytes`);
    
    // 2. 获取风格描述
    let styleDescription = customStyle || '';
    
    if (styleImage && !customStyle) {
      // 用 LLaVA 分析风格图（优化提示词，只提取风格特征）
      const styleImageData = [...new Uint8Array(await styleImage.arrayBuffer())];
      logger.info(`Style image: ${styleImageData.length} bytes, analyzing...`);
      
      try {
        const analysisResult = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
          image: styleImageData,
          prompt: 'Describe ONLY the artistic style elements: color palette (specific colors), art style (watercolor/oil/digital/etc), texture patterns, lighting quality, and overall mood/atmosphere. Do NOT describe people, objects, or scenes. Be concise, use comma-separated keywords.',
          max_tokens: 150
        });
        
        if (analysisResult && analysisResult.description) {
          styleDescription = analysisResult.description;
          logger.info(`Style analysis: ${styleDescription.substring(0, 100)}...`);
        }
      } catch (analysisErr) {
        logger.warn(`Style analysis failed: ${analysisErr.message}`);
        styleDescription = 'artistic style, vibrant colors, detailed textures';
      }
    }
    
    // 3. 构建融合提示词
    const blendPrompt = [
      styleDescription,
      extraPrompt,
      'high quality, detailed, sharp focus'
    ].filter(Boolean).join(', ');
    
    logger.info(`Blend prompt: ${blendPrompt.substring(0, 150)}...`);
    
    // 4. 用主图 + 风格提示词进行 img2img
    const img2imgParams = {
      image: mainImageData,
      prompt: blendPrompt,
      negative_prompt: 'blurry, low quality, pixelated, noisy, artifacts',
      strength: Math.max(0.2, Math.min(0.9, strength)),
      guidance: 8,
      num_steps: 20,
      width: 512,
      height: 512
    };
    
    logger.info(`img2img with strength: ${img2imgParams.strength}`);
    
    const rawResult = await ai.run('@cf/runwayml/stable-diffusion-v1-5-img2img', img2imgParams);
    
    // 5. 处理结果
    let imageBase64 = '';
    
    if (rawResult && typeof rawResult.getReader === 'function') {
      const reader = rawResult.getReader();
      const chunks = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) chunks.push(value);
      }
      
      const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
      if (totalLength === 0) {
        throw new Error('Image buffer is empty');
      }
      
      const combined = new Uint8Array(totalLength);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.length;
      }
      
      // 转 base64
      let base64 = '';
      const chunkSize = 8192;
      for (let i = 0; i < combined.length; i += chunkSize) {
        const chunk = combined.subarray(i, Math.min(i + chunkSize, combined.length));
        base64 += String.fromCharCode.apply(null, chunk);
      }
      imageBase64 = btoa(base64);
    } else if (rawResult && rawResult.image) {
      imageBase64 = rawResult.image;
    } else {
      throw new Error('No image generated');
    }
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        image: `data:image/png;base64,${imageBase64}`,
        style_description: styleDescription,
        strength: strength,
        method: customStyle ? 'img2img-custom-style' : 'img2img-blend'
      }
    });
    
  } catch (err) {
    logger.error(`Image blend failed: ${err.message}`);
    return wrapResponse({
      code: 500,
      msg: 'Image blend failed',
      error: err.message
    }, 500);
  }
}

// ========== 图生图 (Image-to-Image Generation) ==========
// 使用 Stable Diffusion img2img 模型实现真正的图生图
async function handleImageGenerate(request, env, ai, r2, db, logger) {
  logger.info('handleImageGenerate called');
  
  // 检查 AI binding
  if (!ai) {
    logger.error('AI binding is not available');
    return wrapResponse({ 
      code: 500, 
      msg: 'AI service not configured', 
      error: 'AI binding is missing'
    }, 500);
  }
  
  let formData;
  try {
    formData = await request.formData();
  } catch (err) {
    logger.error(`Failed to parse form data: ${err.message}`);
    return wrapResponse({ code: 400, msg: 'Invalid form data', error: err.message }, 400);
  }
  
  // 用户输入 (第3层)
  const userPrompt = formData.get('prompt') || '';
  
  // 预设选择 (第2层)
  const style = formData.get('style') || '';
  const color = formData.get('color') || '';
  const mood = formData.get('mood') || '';
  const product = formData.get('product') || '';
  
  // 主图 - 作为 img2img 的输入图片
  const referenceImage = formData.get('reference_image');
  const referenceUrl = formData.get('reference_url');
  
  // 辅助图 - 用 LLaVA 分析生成描述文本作为 prompt
  const styleImage = formData.get('style_image');
  const styleUrl = formData.get('style_url');
  
  // 图生图强度 (0-1, 越高变化越大)
  const strength = parseFloat(formData.get('strength') || '0.65');
  
  logger.info(`Params: style=${style}, color=${color}, mood=${mood}, prompt=${userPrompt.substring(0,50)}, hasStyleImage=${!!(styleImage || styleUrl)}`);
  
  // ========== 处理辅助图：用 LLaVA 分析生成描述 ==========
  let styleDescription = '';
  if (styleImage || styleUrl) {
    try {
      let styleImageData;
      if (styleImage) {
        styleImageData = [...new Uint8Array(await styleImage.arrayBuffer())];
        logger.info(`Loaded style image from upload: ${styleImageData.length} bytes`);
      } else if (styleUrl) {
        logger.info(`Fetching style image from URL: ${styleUrl}`);
        const response = await fetch(styleUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch style image: ${response.status}`);
        }
        const buffer = await response.arrayBuffer();
        styleImageData = [...new Uint8Array(buffer)];
        logger.info(`Loaded style image from URL: ${styleImageData.length} bytes`);
      }
      
      // 用 LLaVA 分析辅助图
      logger.info('Analyzing style image with LLaVA...');
      const analysisResult = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
        image: styleImageData,
        prompt: 'Describe this image in detail for art generation. Focus on: art style, colors, patterns, textures, mood, and visual elements. Be specific and descriptive.',
        max_tokens: 200
      });
      
      if (analysisResult && analysisResult.description) {
        styleDescription = analysisResult.description;
        logger.info(`Style image analysis: ${styleDescription.substring(0, 100)}...`);
      }
    } catch (err) {
      logger.warn(`Failed to analyze style image: ${err.message}, continuing without style description`);
    }
  }
  
  // 至少需要用户输入、选择一个预设、或提供辅助图
  if (!userPrompt && !style && !color && !mood && !styleDescription) {
    return wrapResponse({ msg: 'Please provide a prompt, select a preset, or upload a style image' }, 400);
  }

  try {
    // ========== 构建三层提示词 ==========
    const promptParts = [];
    
    // 辅助图描述 (如果有，作为风格参考)
    if (styleDescription) {
      promptParts.push(`Style reference: ${styleDescription}`);
    }
    
    // 第3层: 用户自定义输入 (最高优先级，放最前面)
    if (userPrompt) {
      promptParts.push(userPrompt);
    }
    
    // 第2层: 预设标签选择 (使用 prompt 字段)
    if (style && POD_PRESETS.styles[style]) {
      promptParts.push(POD_PRESETS.styles[style].prompt);
    }
    if (color && POD_PRESETS.colors[color]) {
      promptParts.push(POD_PRESETS.colors[color].prompt);
    }
    if (mood && POD_PRESETS.moods[mood]) {
      promptParts.push(POD_PRESETS.moods[mood].prompt);
    }
    if (product && POD_PRESETS.products[product]) {
      promptParts.push(POD_PRESETS.products[product].prompt);
    }
    
    // 第1层: POD 硬性要求 (自动添加，放最后)
    promptParts.push(POD_PRESETS.base);
    
    // 组合最终提示词
    const finalPrompt = promptParts.join(', ');
    
    logger.info(`Generating image with prompt: ${finalPrompt.substring(0, 150)}...`);
    
    // 检查是否有参考图片 - 决定使用 img2img 还是 txt2img
    let imageData = null;
    if (referenceImage || referenceUrl) {
      try {
        if (referenceImage) {
          // 从上传的文件获取
          imageData = [...new Uint8Array(await referenceImage.arrayBuffer())];
          logger.info(`Loaded reference image from upload: ${imageData.length} bytes`);
        } else if (referenceUrl) {
          // 从 URL 下载图片
          logger.info(`Fetching reference image from URL: ${referenceUrl}`);
          const response = await fetch(referenceUrl);
          if (!response.ok) {
            throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
          }
          const buffer = await response.arrayBuffer();
          imageData = [...new Uint8Array(buffer)];
          logger.info(`Loaded reference image from URL: ${imageData.length} bytes`);
        }
      } catch (err) {
        logger.error(`Failed to load reference image: ${err.message}`);
        // 如果加载失败，返回错误而不是降级
        return wrapResponse({ 
          code: 400, 
          msg: 'Failed to load reference image', 
          error: err.message,
          hint: 'Please check if the image URL is accessible'
        }, 400);
      }
    }
    
    let result;
    let source;
    
    if (imageData && imageData.length > 0) {
      // ========== 尝试使用 img2img，失败则降级到 FLUX + 图片分析 ==========
      logger.info(`Attempting img2img with reference image (${imageData.length} bytes), strength: ${strength}`);
      
      try {
        // 添加质量提升词到提示词
        const qualityPrompt = `${finalPrompt}, high quality, detailed, sharp focus, professional`;
        
        // 严格按照黄金参数配置
        const img2imgParams = {
          image: imageData,
          prompt: qualityPrompt,
          negative_prompt: 'blurry, low quality, pixelated, noisy, artifacts',  // 负面提示词
          strength: Math.max(0.2, Math.min(0.9, strength)), // 限制在 0.2-0.9，避免 0
          guidance: 8,        // CFG Scale 黄金值
          num_steps: 20,      // 步数适中
          width: 512,
          height: 512
        };
        
        logger.info(`img2img params: strength=${img2imgParams.strength}, guidance=${img2imgParams.guidance}, steps=${img2imgParams.num_steps}`);
        
        const rawResult = await ai.run('@cf/runwayml/stable-diffusion-v1-5-img2img', img2imgParams);
        source = 'stable-diffusion-img2img';
        logger.info(`img2img raw result constructor: ${rawResult?.constructor?.name}`);
        
        // 处理 ReadableStream
        if (rawResult && typeof rawResult.getReader === 'function') {
          logger.info('Reading img2img ReadableStream...');
          const reader = rawResult.getReader();
          const chunks = [];
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) chunks.push(value);
          }
          
          const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
          logger.info(`img2img ReadableStream total bytes: ${totalLength}`);
          
          if (totalLength === 0) {
            throw new Error('Image buffer is empty - check input image format/size');
          }
          
          const combined = new Uint8Array(totalLength);
          let offset = 0;
          for (const chunk of chunks) {
            combined.set(chunk, offset);
            offset += chunk.length;
          }
          
          // 分块转 base64 避免栈溢出
          let base64 = '';
          const chunkSize = 8192;
          for (let i = 0; i < combined.length; i += chunkSize) {
            const chunk = combined.subarray(i, Math.min(i + chunkSize, combined.length));
            base64 += String.fromCharCode.apply(null, chunk);
          }
          base64 = btoa(base64);
          result = { image: base64 };
          logger.info(`img2img ReadableStream converted to base64: ${totalLength} bytes`);
        } else if (rawResult instanceof ArrayBuffer) {
          const bytes = new Uint8Array(rawResult);
          let base64 = '';
          const chunkSize = 8192;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
            base64 += String.fromCharCode.apply(null, chunk);
          }
          result = { image: btoa(base64) };
          logger.info('img2img returned ArrayBuffer');
        } else if (rawResult && rawResult.image) {
          result = rawResult;
          logger.info('img2img returned object with image field');
        } else {
          throw new Error(`Unexpected result: constructor=${rawResult?.constructor?.name}, hasImage=${!!rawResult?.image}`);
        }
        
        logger.info('img2img generation successful');
      } catch (imgErr) {
        logger.warn(`img2img failed (${imgErr.message}), falling back to FLUX with image analysis`);
        
        // 备用方案：用 LLaVA 分析原图，然后用 FLUX 生成
        logger.warn('img2img failed, trying LLaVA analysis + FLUX');
        
        let enhancedPrompt = finalPrompt;
        let analysisSuccess = false;
        
        try {
          // 1. 尝试分析参考图片
          const analysisResult = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
            image: imageData,
            prompt: 'Describe the visual style, color palette, and composition of this artwork in simple terms.',
            max_tokens: 100
          });
          
          let imageDescription = analysisResult.description || analysisResult.response || '';
          
          // 清理描述
          imageDescription = imageDescription
            .replace(/\b(nude|naked|sexy|erotic|adult|nsfw|explicit|inappropriate)\b/gi, '')
            .trim();
          
          if (imageDescription && imageDescription.length > 10) {
            enhancedPrompt = `Style reference: ${imageDescription.substring(0, 150)}. ${finalPrompt}`;
            analysisSuccess = true;
            logger.info(`Image analysis successful: ${imageDescription.substring(0, 80)}...`);
          }
        } catch (analysisErr) {
          logger.warn(`LLaVA analysis failed: ${analysisErr.message}, will use original prompt`);
        }
        
        // 2. 使用 FLUX 生成（无论分析是否成功）
        try {
          logger.info(`Generating with FLUX, prompt length: ${enhancedPrompt.length}`);
          result = await ai.run('@cf/black-forest-labs/flux-1-schnell', {
            prompt: enhancedPrompt,
            steps: 4
          });
          
          if (!result || !result.image) {
            throw new Error('FLUX returned no image');
          }
          
          source = analysisSuccess ? 'flux-with-analysis' : 'flux-fallback';
          logger.info(`FLUX generation successful (${source})`);
        } catch (fluxErr) {
          logger.error(`FLUX generation failed: ${fluxErr.message}`);
          return wrapResponse({ 
            code: 500, 
            msg: 'Image generation failed', 
            error: `All methods failed. img2img: ${imgErr.message}, FLUX: ${fluxErr.message}`,
            hint: 'The prompt may contain content that cannot be processed, or the AI service is temporarily unavailable.'
          }, 500);
        }
      }
    } else {
      // ========== 纯文生图: 使用 FLUX ==========
      logger.info('Using text-to-image model (no reference image)');
      try {
        result = await ai.run('@cf/black-forest-labs/flux-1-schnell', {
          prompt: finalPrompt,
          steps: 4
        });
        source = 'flux-schnell';
        
        if (!result || !result.image) {
          throw new Error('FLUX returned no image');
        }
      } catch (fluxErr) {
        logger.error(`FLUX text-to-image failed: ${fluxErr.message}`);
        return wrapResponse({ 
          code: 500, 
          msg: 'Image generation failed', 
          error: fluxErr.message,
          hint: 'AI service may be temporarily unavailable. Please try again later.'
        }, 500);
      }
    }
    
    if (!result || !result.image) {
      const errorMsg = `No image generated. Source: ${source || 'unknown'}, Result: ${result ? 'exists but no image' : 'null'}`;
      logger.error(errorMsg);
      throw new Error(errorMsg);
    }
    
    const base64Image = result.image;
    
    // 可选：保存到 R2
    let savedUrl = null;
    if (r2 && formData.get('save') === 'true') {
      const binaryString = atob(base64Image);
      const imageBuffer = Uint8Array.from(binaryString, (m) => m.codePointAt(0));
      const timestamp = Date.now();
      const filename = `generated/${timestamp}-${style || 'custom'}.png`;
      await r2.upload(filename, imageBuffer, 'image/png');
      savedUrl = `https://images.manidala.com/${filename}`;
    }
    
    logger.info(`Image generation complete (source: ${source})`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        image: `data:image/png;base64,${base64Image}`,
        prompt: finalPrompt,
        presets: { style, color, mood, product },
        saved_url: savedUrl,
        source: source,
        has_reference: !!imageData,
        reference_size: imageData ? imageData.length : 0,
        has_style_image: !!styleDescription,
        style_description: styleDescription || null,
        strength: imageData ? strength : null,
        method: source === 'flux-with-analysis' ? 'Image analyzed then generated (img2img not available)' : 
                source === 'stable-diffusion-img2img' ? 'True img2img transformation' :
                source === 'flux-fallback' ? 'Generated without reference (analysis failed)' :
                'Text-to-image generation',
        debug: {
          reference_url: referenceUrl || null,
          reference_uploaded: !!referenceImage,
          style_url: styleUrl || null,
          style_uploaded: !!styleImage,
          image_data_loaded: !!imageData && imageData.length > 0,
          model_used: source
        }
      }
    });
  } catch (err) {
    logger.error(`Image generation failed: ${err.message || err}`);
    logger.error(`Stack: ${err.stack}`);
    return wrapResponse({ 
      code: 500, 
      msg: 'Generation failed', 
      error: err.message || String(err),
      stack: err.stack?.substring(0, 500)
    }, 500);
  }
}

// ========== 生成介绍 (Generate Introduction) ==========
async function handleGenerateIntro(request, env, ai, logger) {
  const formData = await request.formData();
  const file = formData.get('image');
  const imageUrl = formData.get('image_url');
  const title = formData.get('title') || '';
  const platform = formData.get('platform') || 'general';
  const language = formData.get('language') || 'both'; // 'en', 'zh', 'both'
  
  if (!file && !imageUrl) {
    return wrapResponse({ msg: 'Missing image file or image_url' }, 400);
  }

  try {
    let imageData;
    
    if (file) {
      const validation = validateFile(file);
      if (!validation.valid) {
        return wrapResponse({ msg: validation.error }, 400);
      }
      imageData = [...new Uint8Array(await file.arrayBuffer())];
    } else {
      // 从 URL 下载图片
      const response = await fetch(imageUrl);
      if (!response.ok) {
        return wrapResponse({ msg: 'Failed to fetch image from URL' }, 400);
      }
      imageData = [...new Uint8Array(await response.arrayBuffer())];
    }
    
    // 平台特定配置
    const platformConfig = {
      etsy: { tone: 'handmade, artisan, unique', length: 'medium' },
      amazon: { tone: 'professional, feature-focused', length: 'detailed' },
      shopify: { tone: 'modern, lifestyle', length: 'short' },
      general: { tone: 'artistic, descriptive', length: 'medium' }
    };
    
    const config = platformConfig[platform] || platformConfig.general;
    
    // 生成介绍 - image 需要是数字数组
    const result = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
      image: imageData,
      prompt: `Write a product description for this artwork.

${title ? `Title: ${title}` : ''}
Platform: ${platform}
Tone: ${config.tone}
Length: ${config.length}

Requirements:
1. Describe the visual elements and artistic style
2. Highlight what makes it unique
3. Include potential uses (home decor, gifts, etc.)
4. Make it SEO-friendly
5. Output as JSON

Format:
{
  "intro_en": "English introduction (2-3 paragraphs)",
  "intro_zh": "中文介绍 (2-3段)",
  "highlights": ["key feature 1", "key feature 2"],
  "seo_keywords": ["keyword1", "keyword2"]
}`,
      max_tokens: 800
    });
    
    const rawText = result.description || result.response || result;
    let introData = {
      intro_en: 'A beautiful artwork perfect for home decoration and creative products.',
      intro_zh: '一幅精美的艺术作品，适合家居装饰和创意产品。',
      highlights: ['Unique design', 'High quality', 'Versatile use'],
      seo_keywords: ['art', 'design', 'decor']
    };
    
    try {
      const match = rawText.match(/\{[\s\S]*\}/);
      if (match) {
        introData = { ...introData, ...JSON.parse(match[0]) };
      }
    } catch (e) {
      logger.warn(`Failed to parse intro: ${e.message}`);
      // 使用原始文本作为英文介绍
      introData.intro_en = rawText.substring(0, 500);
    }
    
    // 根据语言参数返回
    let response = { platform, source: 'llava' };
    if (language === 'en' || language === 'both') {
      response.intro_en = introData.intro_en;
    }
    if (language === 'zh' || language === 'both') {
      response.intro_zh = introData.intro_zh;
    }
    response.highlights = introData.highlights;
    response.seo_keywords = introData.seo_keywords;
    
    logger.info('Introduction generation complete');
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: response
    });
  } catch (err) {
    logger.error(`Introduction generation failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Generation failed', error: err.message }, 500);
  }
}
