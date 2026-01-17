// ========== 工具函数 ==========

// 图片向量提取 - 使用 LLaVA 生成描述 + BGE 文本嵌入
// 注意：CLIP 模型已从 Cloudflare Workers AI 移除，改用此方案
async function extractImageEmbedding(ai, imageData, mimeType) {
  const base64Image = arrayBufferToBase64(imageData);
  const dataUrl = `data:${mimeType};base64,${base64Image}`;
  
  // 1. 使用 LLaVA 生成图片描述
  let description = '';
  try {
    const vlmResult = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
      image: dataUrl,
      prompt: 'Describe this image in detail for search indexing. Include: subject, style, colors, mood, composition. Be concise but comprehensive.',
      max_tokens: 150
    });
    description = vlmResult?.description || vlmResult?.response || vlmResult || '';
  } catch (err) {
    console.error('LLaVA failed:', err.message);
    description = 'mandala art pattern design';
  }
  
  // 2. 使用 BGE 模型生成文本向量 (768 维)
  const result = await ai.run('@cf/baai/bge-base-en-v1.5', { text: [description] });
  const vector = result?.data?.[0] || result;
  return normalizeVector(vector);
}

// 文本编码 - 使用 BGE 模型 (768 维)
async function encodeTextBGE(ai, text) {
  const result = await ai.run('@cf/baai/bge-base-en-v1.5', { text: [text] });
  const vector = result?.data?.[0] || result;
  return normalizeVector(vector);
}

// 兼容旧接口
async function encodeTextCLIP(ai, text) {
  return encodeTextBGE(ai, text);
}

// 向量归一化
function normalizeVector(vector) {
  if (!Array.isArray(vector)) return vector;
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
  if (norm === 0) return vector;
  return vector.map(v => v / norm);
}

// 余弦相似度
function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return 0;
  let dotProduct = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dotProduct / denominator;
}

// 生成随机向量
function generateRandomEmbedding(dim) {
  const vector = [];
  for (let i = 0; i < dim; i++) vector.push(Math.random() * 2 - 1);
  return normalizeVector(vector);
}

// 生成 SPU 编码
async function generateSPUCode(db) {
  const now = new Date();
  const yearMonth = now.toISOString().slice(2, 10).replace('-', '');
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const result = await db.query("SELECT COUNT(*) as count FROM images WHERE created_at >= ?", [monthStart]);
  const count = (result.data?.[0]?.count || 0) + 1;
  return `MND-${yearMonth}-${String(count).padStart(4, '0')}`;
}

// ArrayBuffer 转 Base64
function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

// 从文件名提取特征
function extractFeaturesFromFilename(filename) {
  const name = (filename || '').toLowerCase();
  const features = { categories: [], styles: [], colors: [], moods: [] };
  
  if (name.includes('mandala') || name.includes('曼陀罗')) features.categories.push('mandala');
  if (name.includes('geo') || name.includes('几何')) features.categories.push('geometric');
  if (name.includes('floral') || name.includes('flower')) features.categories.push('floral');
  if (name.includes('abstract') || name.includes('抽象')) features.categories.push('abstract');
  if (name.includes('nature') || name.includes('自然')) features.categories.push('nature');
  
  if (name.includes('line') || name.includes('线条')) features.styles.push('line-art');
  if (name.includes('water') || name.includes('水彩')) features.styles.push('watercolor');
  if (name.includes('mini') || name.includes('极简')) features.styles.push('minimalist');
  if (name.includes('boho')) features.styles.push('boho');
  
  if (name.includes('black') || name.includes('黑白')) features.colors.push('black-white');
  if (name.includes('color') || name.includes('彩色')) features.colors.push('colorful');
  
  if (name.includes('peace') || name.includes('治愈') || name.includes('平静')) features.moods.push('peaceful', 'healing');
  if (name.includes('dream') || name.includes('梦幻')) features.moods.push('dreamy');
  
  return features;
}

// 生成标题建议
function generateTitleSuggestions(tags) {
  const suggestions = new Set();
  if (!tags.categories?.length) tags.categories = ['mandala'];
  
  const zhMap = { categories: { mandala: '曼陀罗', geometric: '几何', floral: '花卉', abstract: '抽象', nature: '自然' } };
  
  for (const cat of tags.categories) {
    const catZh = zhMap.categories[cat] || cat;
    suggestions.add(`${catZh}图案`);
    suggestions.add(`${catZh}艺术`);
    suggestions.add(`${catZh}设计`);
    if (tags.styles?.[0]) suggestions.add(`${tags.styles[0]}${catZh}`);
    if (tags.colors?.[0]) suggestions.add(`${tags.colors[0]}${catZh}`);
    if (tags.moods?.[0]) suggestions.add(`${tags.moods[0]}${catZh}`);
  }
  
  return Array.from(suggestions).slice(0, 5);
}

// 模板描述生成（VLM 不可用时回退）
function generateTemplateDescription() {
  return {
    zh: '一幅精美的艺术作品，展现出独特的美学风格。适合用于家居装饰和创意产品。',
    en: 'An exquisite artwork showcasing unique aesthetic style. Perfect for home decor and creative products.'
  };
}

export { extractImageEmbedding, encodeTextCLIP, normalizeVector, cosineSimilarity, generateRandomEmbedding, generateSPUCode, arrayBufferToBase64, extractFeaturesFromFilename, generateTitleSuggestions, generateTemplateDescription };