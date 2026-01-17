/**
 * 智能命名生成器
 * 
 * 功能：
 * 1. 使用 VLM 分析图片生成多个候选名称
 * 2. 根据 POD 平台特点优化名称
 * 3. 支持中英文名称
 * 4. 生成 SEO 友好的标题
 */

import { arrayBufferToBase64 } from './utils.js';

/**
 * 智能命名生成器
 */
export class SmartNamingGenerator {
  constructor(ai) {
    this.ai = ai;
  }

  /**
   * 生成图片名称
   * @param {ArrayBuffer} imageData - 图片数据
   * @param {string} mimeType - MIME 类型
   * @param {Object} options - 选项
   */
  async generate(imageData, mimeType, options = {}) {
    const base64Image = arrayBufferToBase64(imageData);
    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    // 并行执行多个分析任务
    const [titleResult, descriptionResult, tagsResult] = await Promise.all([
      this.generateTitles(dataUrl, options),
      this.generateDescription(dataUrl, options),
      this.generateTags(dataUrl, options)
    ]);

    return {
      titles: titleResult,
      description: descriptionResult,
      tags: tagsResult,
      metadata: {
        generatedAt: new Date().toISOString(),
        model: 'manidala-smart-naming-v1'
      }
    };
  }

  /**
   * 生成多个候选标题
   */
  async generateTitles(dataUrl, options = {}) {
    const language = options.language || 'both'; // 'zh', 'en', 'both'
    
    // 针对 POD 优化的提示词
    const prompt = `分析这张图片，为其生成适合 POD（按需印刷）平台的商品标题。

要求：
1. 标题应该简洁、有吸引力，4-8 个词
2. 突出艺术风格和视觉特点
3. 适合电商平台搜索
4. 如果是曼陀罗，不要只写"曼陀罗"，要写出具体特点（如"几何曼陀罗"、"水彩曼陀罗"）
5. 不要使用太抽象的词汇（如"艺术"、"设计"）

请生成 5 个不同风格的标题选项，用换行符分隔。

格式：
[标题1]
[标题2]
[标题3]
[标题4]
[标题5]`;

    try {
      const result = await this.ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
        image: dataUrl,
        prompt: prompt,
        max_tokens: 300
      });

      const rawText = result.description || result.response || result;
      const titles = rawText.split('\n')
        .map(t => t.replace(/^\d+\.\s*/, '').trim())
        .filter(t => t.length > 3 && t.length < 50);

      // 如果需要，翻译成中英文
      const finalTitles = [];
      for (const title of titles.slice(0, 5)) {
        if (language === 'both') {
          // 同时生成中英文
          const translated = await this.translateTitle(title);
          if (translated) {
            finalTitles.push(translated);
          } else {
            finalTitles.push({ zh: title, en: title });
          }
        } else {
          finalTitles.push({ [language]: title });
        }
      }

      return finalTitles;
    } catch (err) {
      console.error('标题生成失败:', err);
      return this.getFallbackTitles();
    }
  }

  /**
   * 生成详细描述
   */
  async generateDescription(dataUrl, options = {}) {
    const prompt = `作为专业艺术评论家，描述这张图片。

要求：
1. 描述视觉元素、风格、色彩、构图
2. 说明适合什么类型的产品（T恤、杯子、手机壳、装饰画等）
3. 传达的情感和氛围
4. 中文 50-100 字，英文 50-100 words

格式：
中文：[描述]
English：[description]`;

    try {
      const result = await this.ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
        image: dataUrl,
        prompt: prompt,
        max_tokens: 400
      });

      const rawText = result.description || result.response || result;
      
      // 解析中英文
      const zhMatch = rawText.match(/中文[：:]\s*([^\n]+)/i) || rawText.match(/[^\n]*[^\n]*/);
      const enMatch = rawText.match(/English[：:]\s*([^\n]+)/i) || rawText.match(/[^\n]*[^\n]*/);

      return {
        zh: zhMatch ? zhMatch[1].trim() : rawText,
        en: enMatch ? enMatch[1].trim() : rawText
      };
    } catch (err) {
      console.error('描述生成失败:', err);
      return { zh: '精美艺术图案', en: 'Exquisite art pattern' };
    }
  }

  /**
   * 生成标签
   */
  async generateTags(dataUrl, options = {}) {
    const prompt = `为这张图片生成适合电商平台的搜索标签。

要求：
1. 生成 8-12 个标签
2. 包含艺术风格、颜色、主题、适合产品类型
3. 标签应该便于搜索

格式（用逗号分隔）：
标签1, 标签2, 标签3, ...`;

    try {
      const result = await this.ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
        image: dataUrl,
        prompt: prompt,
        max_tokens: 200
      });

      const rawText = result.description || result.response || result;
      const tags = rawText.split(/[,，]/)
        .map(t => t.trim())
        .filter(t => t.length > 1 && t.length < 20);

      return [...new Set(tags)].slice(0, 12);
    } catch (err) {
      console.error('标签生成失败:', err);
      return ['art', 'design', 'pattern'];
    }
  }

  /**
   * 翻译标题
   */
  async translateTitle(title) {
    // 尝试使用简单的翻译提示
    const prompt = `翻译以下标题为英文，只返回翻译结果：
"${title}"

如果原文是英文，翻译为中文。
只返回翻译结果，不要其他内容。`;

    try {
      const result = await this.ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
        image: null, // 这里不需要图片，但我们需要传入一个占位
        prompt: prompt,
        max_tokens: 50
      });

      const translated = (result.description || result.response || result).trim();
      // 简单判断原文是中文还是英文
      const hasChinese = /[\u4e00-\u9fa5]/.test(title);
      const hasEnglish = /[a-zA-Z]/.test(title);

      if (hasChinese && hasEnglish) {
        return { zh: title, en: translated };
      } else if (hasChinese) {
        return { zh: title, en: translated };
      } else {
        return { zh: translated, en: title };
      }
    } catch (err) {
      return null;
    }
  }

  /**
   * 回退标题
   */
  getFallbackTitles() {
    return [
      { zh: '艺术图案设计', en: 'Art Pattern Design' },
      { zh: '创意装饰图案', en: 'Creative Decorative Pattern' },
      { zh: '时尚艺术插画', en: 'Fashion Art Illustration' },
      { zh: '现代风格图案', en: 'Modern Style Pattern' },
      { zh: '精美艺术作品', en: 'Exquisite Artwork' }
    ];
  }

  /**
   * 选择最佳标题
   * 根据 SEO 和吸引力评分
   */
  selectBestTitle(titles) {
    if (!titles || titles.length === 0) return { zh: '', en: '' };

    // 评分标准
    const scoreTitle = (title) => {
      let score = 0;
      const zh = title.zh || '';
      const en = title.en || '';

      // 避免太通用的词
      const badWords = ['艺术', '设计', '图案', 'art', 'design', 'pattern'];
      for (const word of badWords) {
        if (zh.includes(word) || en.includes(word)) score -= 1;
      }

      // 避免太长或太短
      if (zh.length >= 4 && zh.length <= 15) score += 2;
      if (en.length >= 4 && en.length <= 20) score += 2;

      // 包含具体特点加分
      const goodWords = ['水彩', '几何', '花卉', '线条', '渐变', 'watercolor', 'geometric', 'floral', 'gradient'];
      for (const word of goodWords) {
        if (zh.includes(word) || en.toLowerCase().includes(word.toLowerCase())) score += 2;
      }

      return score;
    };

    return titles.sort((a, b) => scoreTitle(b) - scoreTitle(a))[0];
  }
}

/**
 * 处理智能命名请求
 */
export async function handleSmartNaming(request, env, ai, db, logger) {
  try {
    const formData = await request.formData();
    const file = formData.get('image');
    const spuCode = formData.get('spu_code');
    const language = formData.get('language') || 'both';

    if (!file) {
      return { code: 400, msg: '缺少图片' };
    }

    const fileData = await file.arrayBuffer();
    const generator = new SmartNamingGenerator(ai);
    
    // 生成命名
    const result = await generator.generate(fileData, file.type, { language });
    
    // 选择最佳标题
    result.bestTitle = generator.selectBestTitle(result.titles);

    // 如果提供了 spuCode，保存到数据库
    if (spuCode) {
      await db.query(
        `UPDATE images SET 
          title = ?, 
          ai_description = ?, 
          ai_tags = ?,
          ai_status = 'completed' 
        WHERE spu_code = ?`,
        [
          JSON.stringify(result.bestTitle),
          JSON.stringify(result.description),
          JSON.stringify(result.tags),
          spuCode
        ]
      );
    }

    logger.info(`智能命名完成: ${spuCode || 'new'}`);

    return {
      code: 200,
      msg: 'success',
      data: result
    };
  } catch (err) {
    logger.error(`智能命名失败: ${err.message}`);
    return { code: 500, msg: '命名失败', error: err.message };
  }
}

/**
 * 批量处理命名
 * 适用于已有的图片
 */
export async function handleBatchNaming(request, env, ai, db, logger) {
  try {
    const body = await request.json();
    const spuCodes = body.spu_codes || [];

    if (spuCodes.length === 0) {
      return { code: 400, msg: '缺少 spu_codes' };
    }

    const results = [];
    
    for (const spuCode of spuCodes) {
      // 获取图片信息
      const imgResult = await db.query(
        'SELECT * FROM images WHERE spu_code = ?',
        [spuCode]
      );

      if (!imgResult.data?.length) {
        results.push({ spuCode, status: 'not_found' });
        continue;
      }

      const image = imgResult.data[0];
      
      // TODO: 从 R2 下载图片数据
      // 目前需要先下载图片才能处理
      results.push({
        spuCode,
        status: 'pending',
        message: '需要从 R2 下载图片后再处理'
      });
    }

    return {
      code: 200,
      msg: 'success',
      data: { results }
    };
  } catch (err) {
    logger.error(`批量命名失败: ${err.message}`);
    return { code: 500, msg: '批量命名失败', error: err.message };
  }
}

export default SmartNamingGenerator;