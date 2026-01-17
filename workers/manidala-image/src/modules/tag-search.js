/**
 * 标签搜索和推荐模块
 * 
 * 功能：
 * 1. 标签搜索（精确、前缀、拼音）
 * 2. 搜索补全
 * 3. 智能推荐（基于向量相似度）
 * 4. 同义词处理
 * 5. 拼写纠错
 */

import { TagVectorizer } from './vectorize.js';
import { HotScoreCalculator } from './hot.js';
import { extractImageEmbedding } from '../utils.js';

export class TagSearchEngine {
    constructor(ai, db, vectorize) {
        this.ai = ai;
        this.db = db;
        this.vectorizer = new TagVectorizer(ai, vectorize, db);
        this.hotCalculator = new HotScoreCalculator(db);
    }

    /**
     * 初始化
     */
    async initialize() {
        await this.vectorizer.initialize();
    }

    /**
     * 创建新标签
     * @param {Object} tagData - 标签数据
     */
    async createTag(tagData) {
        const { name, category, subCategory, type = 'user' } = tagData;
        
        // 1. 规范化名称
        const normalized = this.normalize(name);
        const pinyin = await this.toPinyin(name);
        
        // 2. 检查是否已存在
        const exists = await this.checkExists(normalized);
        if (exists) {
            return { success: false, message: '标签已存在', tag: exists };
        }
        
        // 3. 插入数据库
        const now = new Date().toISOString();
        const result = await this.db.query(`
            INSERT INTO tags (name, name_normalized, name_pinyin, type, category, sub_category, usage_count, hot_score, last_used_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 1, 1.0, ?, ?, ?)
        `, [name, normalized, pinyin, type, category, subCategory, now, now, now]);
        
        const tagId = result.data?.id;
        
        // 4. 异步向量化（不阻塞）
        if (tagId) {
            this.vectorizer.vectorizeNewTag(name, tagId).catch(err => {
                console.error(`后台向量化失败: ${name}`, err.message);
            });
        }
        
        return { 
            success: true, 
            tag: { id: tagId, name, category, type }
        };
    }

    /**
     * 搜索标签（支持多种匹配方式）
     * @param {string} query - 查询关键词
     * @param {number} limit - 返回数量
     */
    async search(query, limit = 10) {
        const normalizedQuery = this.normalize(query);
        
        if (normalizedQuery.length < 1) {
            return [];
        }
        
        // 并行执行多种搜索
        const [exactMatch, prefixMatch, pinyinMatch] = await Promise.all([
            this.exactMatch(normalizedQuery),
            this.prefixMatch(normalizedQuery, limit),
            this.pinyinMatch(normalizedQuery, limit)
        ]);
        
        // 合并去重
        const seen = new Set();
        const results = [];
        
        for (const list of [exactMatch, prefixMatch, pinyinMatch]) {
            for (const tag of list) {
                if (!seen.has(tag.id)) {
                    seen.add(tag.id);
                    results.push({
                        ...tag,
                        match_type: tag.name_normalized === normalizedQuery ? 'exact' : 'fuzzy'
                    });
                }
            }
        }
        
        // 按热度排序
        results.sort((a, b) => b.hot_score - a.hot_score);
        
        // 记录搜索历史
        await this.recordSearchHistory(query, normalizedQuery, results.length);
        
        return results.slice(0, limit);
    }

    /**
     * 搜索补全（用于前端自动完成）
     * @param {string} query - 查询关键词
     * @param {number} limit - 返回数量
     */
    async searchCompletions(query, limit = 8) {
        const results = await this.search(query, limit);
        
        return results.map(tag => ({
            id: tag.id,
            name: tag.name,
            category: tag.category,
            type: tag.type,
            hot_score: tag.hot_score
        }));
    }

    /**
     * 智能推荐标签（基于图片内容）
     * @param {ArrayBuffer} imageData - 图片数据
     * @param {string} mimeType - MIME类型
     * @param {Array<string>} existingTags - 已有的标签（排除用）
     * @param {number} limit - 返回数量
     */
    async recommendForImage(imageData, mimeType, existingTags = [], limit = 10) {
        try {
            // 1. 使用 CLIP 提取图片向量
            const imageVector = await extractImageEmbedding(this.ai, imageData, mimeType);
            
            // 2. 使用图片向量搜索最相似的标签
            const relatedTags = await this.vectorizer.searchRelatedTagsByVector(imageVector, limit * 2);
            
            // 3. 排除已有标签
            const existingSet = new Set(existingTags.map(t => t.toLowerCase()));
            const filtered = relatedTags.filter(t => !existingSet.has(t.name?.toLowerCase()));
            
            // 4. 按相似度和热度综合排序
            const scored = filtered.map(tag => ({
                id: tag.id,
                name: tag.name,
                category: tag.category,
                similarity: tag.similarity,
                score: tag.similarity * 0.6 + ((tag.hot_score || 50) / 100) * 0.4
            }));
            
            scored.sort((a, b) => b.score - a.score);
            
            return scored.slice(0, limit);
        } catch (err) {
            console.error('图片标签推荐失败:', err.message);
            // 回退：返回热门标签
            return await this.getHotTags(null, limit);
        }
    }

    /**
     * 基于已有标签推荐关联标签
     * @param {Array<string>} tagNames - 已有标签名
     * @param {number} limit - 返回数量
     */
    async recommendRelatedTags(tagNames, limit = 5) {
        // 1. 获取标签ID
        const tagIds = await Promise.all(
            tagNames.map(async name => {
                const normalized = this.normalize(name);
                const result = await this.db.query(
                    'SELECT id FROM tags WHERE name_normalized = ?',
                    [normalized]
                );
                return result.data?.[0]?.id;
            })
        );
        
        const validIds = tagIds.filter(id => id);
        
        if (!validIds.length) {
            return [];
        }
        
        // 2. 向量推荐
        const vectorResults = await this.vectorizer.recommendRelatedTags(validIds, limit + tagNames.length);
        
        // 3. 数据库补充（获取详细信息）
        const results = [];
        for (const vr of vectorResults) {
            const tagResult = await this.db.query(
                'SELECT id, name, category, hot_score FROM tags WHERE id = ?',
                [vr.id]
            );
            
            if (tagResult.data?.length) {
                const tag = tagResult.data[0];
                results.push({
                    id: tag.id,
                    name: tag.name,
                    category: tag.category,
                    similarity: vr.similarity,
                    hot_score: tag.hot_score
                });
            }
        }
        
        // 4. 排除输入标签
        const inputSet = new Set(tagNames.map(t => t.toLowerCase()));
        const filtered = results.filter(t => !inputSet.has(t.name.toLowerCase()));
        
        return filtered.slice(0, limit);
    }

    /**
     * 获取热门标签
     */
    async getHotTags(category = null, limit = 20) {
        return await this.hotCalculator.getHotTags(category, limit);
    }

    /**
     * 获取趋势标签
     */
    async getTrendingTags(days = 7, limit = 10) {
        return await this.hotCalculator.getTrendingTags(days, limit);
    }

    /**
     * 获取标签详情
     */
    async getTag(tagId) {
        const result = await this.db.query(
            'SELECT * FROM tags WHERE id = ? AND status = ?',
            [tagId, 'active']
        );
        return result.data?.[0] || null;
    }

    /**
     * 增加标签使用次数
     */
    async incrementUsage(tagId) {
        await this.hotCalculator.incrementUsage(tagId);
    }

    /**
     * 获取标签统计
     */
    async getStats() {
        const hotStats = await this.hotCalculator.getStats();
        const vectorStats = await this.vectorizer.getStats();
        
        return {
            ...hotStats,
            ...vectorStats
        };
    }

    // ========== 私有方法 ==========

    /**
     * 规范化标签名称
     */
    normalize(name) {
        return name
            .toLowerCase()
            .trim()
            .replace(/\s+/g, ' ')
            .replace(/[^\w\s\u4e00-\u9fa5]/g, '');
    }

    /**
     * 转换为拼音（简化版）
     */
    async toPinyin(name) {
        // 简单实现：只提取英文字母
        const pinyin = name.toLowerCase().match(/[a-z]+/g);
        return pinyin ? pinyin.join(' ') : '';
    }

    /**
     * 检查标签是否存在
     */
    async checkExists(normalizedName) {
        const result = await this.db.query(
            'SELECT * FROM tags WHERE name_normalized = ? AND status = ?',
            [normalizedName, 'active']
        );
        return result.data?.[0] || null;
    }

    /**
     * 精确匹配
     */
    async exactMatch(normalizedQuery) {
        const result = await this.db.query(`
            SELECT id, name, name_normalized, usage_count, hot_score, category, type
            FROM tags 
            WHERE name_normalized = ? AND status = 'active'
            LIMIT 10
        `, [normalizedQuery]);
        return result.data || [];
    }

    /**
     * 前缀匹配
     */
    async prefixMatch(normalizedQuery, limit) {
        const result = await this.db.query(`
            SELECT id, name, name_normalized, usage_count, hot_score, category, type
            FROM tags 
            WHERE name_normalized LIKE ? AND status = 'active'
            ORDER BY hot_score DESC
            LIMIT ?
        `, [`${normalizedQuery}%`, limit]);
        return result.data || [];
    }

    /**
     * 拼音匹配
     */
    async pinyinMatch(normalizedQuery, limit) {
        const result = await this.db.query(`
            SELECT id, name, name_normalized, usage_count, hot_score, category, type
            FROM tags 
            WHERE name_pinyin LIKE ? AND status = 'active'
            ORDER BY hot_score DESC
            LIMIT ?
        `, [`${normalizedQuery}%`, limit]);
        return result.data || [];
    }

    /**
     * 记录搜索历史
     */
    async recordSearchHistory(query, normalizedQuery, resultCount) {
        try {
            const sessionId = this.getSessionId();
            await this.db.query(`
                INSERT INTO tag_search_history (query, normalized_query, result_count, user_session)
                VALUES (?, ?, ?, ?)
            `, [query, normalizedQuery, resultCount, sessionId]);
        } catch (err) {
            // 忽略搜索历史记录错误
        }
    }

    /**
     * 获取会话ID
     */
    getSessionId() {
        // 简化实现：可以使用客户端IP或生成随机ID
        return `session_${Date.now()}`;
    }
}

export default TagSearchEngine;
