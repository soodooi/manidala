/**
 * 标签向量化模块
 * 
 * 标签向量化原理：
 * 1. 使用 CLIP 模型将标签文本编码为 512 维向量
 * 2. 存储到 Vectorize 进行语义搜索
 * 3. 支持基于向量相似度的标签推荐
 */

import { encodeTextCLIP } from '../utils.js';

/**
 * 标签向量化器
 */
export class TagVectorizer {
    constructor(ai, vectorize, db) {
        this.ai = ai;
        this.vectorize = vectorize;
        this.db = db;
        this.initialized = false;
        this.batchSize = 100; // 批量处理大小
    }

    /**
     * 初始化向量索引
     */
    async initialize() {
        if (this.initialized) return;
        
        try {
            // 检查索引是否存在，不存在则创建
            // 注意：Vectorize 索引需要提前在 wrangler.toml 中配置
            this.initialized = true;
            console.log('TagVectorizer 初始化完成');
        } catch (err) {
            console.warn('TagVectorizer 初始化失败:', err.message);
        }
    }

    /**
     * 将标签转换为向量并存储
     * @param {string} tagName - 标签名称
     * @param {string} tagId - 标签ID
     * @returns {Promise<Object>} 向量结果
     */
    async vectorizeTag(tagName, tagId) {
        try {
            // 1. 使用 CLIP 编码标签文本
            const vector = await encodeTextCLIP(this.ai, tagName, true);
            
            // 2. 存储到 Vectorize
            const vectorId = `tag_${tagId}`;
            await this.vectorize.upsert({
                id: vectorId,
                values: vector,
                metadata: {
                    tag_id: tagId,
                    tag_name: tagName,
                    indexed_at: new Date().toISOString()
                }
            });
            
            // 3. 更新数据库中的 embedding_id
            await this.db.query(
                'UPDATE tags SET embedding_id = ? WHERE id = ?',
                [vectorId, tagId]
            );
            
            return { success: true, vectorId, dimensions: vector.length };
        } catch (err) {
            console.error(`标签向量化失败 (${tagName}):`, err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * 批量向量化标签
     * @param {Array} tags - 标签数组 [{id, name}, ...]
     */
    async batchVectorize(tags) {
        const results = [];
        
        for (const tag of tags) {
            const result = await this.vectorizeTag(tag.name, tag.id);
            results.push({ tagId: tag.id, tagName: tag.name, ...result });
            
            // 避免请求过快
            await new Promise(r => setTimeout(r, 100));
        }
        
        return results;
    }

    /**
     * 为新创建的标签自动生成向量
     * @param {string} tagName - 标签名称
     * @param {number} tagId - 标签ID
     */
    async vectorizeNewTag(tagName, tagId) {
        // 异步向量化，不阻塞标签创建
        this.vectorizeTag(tagName, tagId).catch(err => {
            console.error(`后台向量化失败: ${tagName}`, err.message);
        });
    }

    /**
     * 基于向量相似度搜索相关标签
     * @param {string} query - 查询文本
     * @param {number} limit - 返回数量
     * @returns {Promise<Array>} 相关标签列表
     */
    async searchRelatedTags(query, limit = 10) {
        try {
            // 1. 将查询文本编码为向量
            const queryVector = await encodeTextCLIP(this.ai, query, true);
            
            // 2. 在 Vectorize 中搜索
            const searchResult = await this.vectorize.search(queryVector, limit);
            
            // 3. 解析结果
            const relatedTags = [];
            for (const match of searchResult.data || []) {
                const tagId = match.metadata?.tag_id;
                if (tagId) {
                    // 获取标签详情
                    const tagResult = await this.db.query(
                        'SELECT * FROM tags WHERE id = ? AND status = ?',
                        [tagId, 'active']
                    );
                    
                    if (tagResult.data?.length) {
                        const tag = tagResult.data[0];
                        relatedTags.push({
                            id: tag.id,
                            name: tag.name,
                            similarity: match.score,
                            category: tag.category,
                            hot_score: tag.hot_score
                        });
                    }
                }
            }
            
            return relatedTags;
        } catch (err) {
            console.error('标签搜索失败:', err.message);
            return [];
        }
    }

    /**
     * 基于向量相似度搜索相关标签（接受图片向量）
     * @param {Array} imageVector - 图片向量
     * @param {number} limit - 返回数量
     * @returns {Promise<Array>} 相关标签列表
     */
    async searchRelatedTagsByVector(imageVector, limit = 10) {
        try {
            // 在 Vectorize 中搜索相似标签
            const searchResult = await this.vectorize.search(imageVector, limit);
            
            // 解析结果
            const relatedTags = [];
            for (const match of searchResult.data || []) {
                const tagId = match.metadata?.tag_id;
                if (tagId) {
                    // 获取标签详情
                    const tagResult = await this.db.query(
                        'SELECT id, name, category, hot_score FROM tags WHERE id = ? AND status = ?',
                        [tagId, 'active']
                    );
                    
                    if (tagResult.data?.length) {
                        const tag = tagResult.data[0];
                        relatedTags.push({
                            id: tag.id,
                            name: tag.name,
                            similarity: match.score,
                            category: tag.category,
                            hot_score: tag.hot_score
                        });
                    }
                }
            }
            
            return relatedTags;
        } catch (err) {
            console.error('向量搜索标签失败:', err.message);
            return [];
        }
    }

    /**
     * 基于已有标签推荐关联标签
     * @param {Array<number>} tagIds - 已有标签ID数组
     * @param {number} limit - 返回数量
     */
    async recommendRelatedTags(tagIds, limit = 5) {
        try {
            if (!tagIds.length) return [];
            
            // 1. 获取已有标签的向量
            const tags = await this.db.query(
                `SELECT id, name, embedding_id FROM tags WHERE id IN (${tagIds.join(',')})`
            );
            
            if (!tags.data?.length) return [];
            
            // 2. 计算平均向量
            const vectors = [];
            for (const tag of tags.data) {
                if (tag.embedding_id) {
                    // 从 Vectorize 获取向量
                    const fetchResult = await this.vectorize.fetchByIds([tag.embedding_id]);
                    if (fetchResult.data?.[0]) {
                        vectors.push(fetchResult.data[0].values);
                    }
                }
            }
            
            if (!vectors.length) return [];
            
            // 计算平均向量
            const avgVector = this.averageVectors(vectors);
            
            // 3. 搜索相似标签（排除已有标签）
            const excludeIds = tagIds.join(',');
            const searchResult = await this.vectorize.search(avgVector, limit + tagIds.length);
            
            // 4. 过滤并返回
            const recommended = [];
            for (const match of searchResult.data || []) {
                const tagId = match.metadata?.tag_id;
                if (tagId && !tagIds.includes(parseInt(tagId))) {
                    recommended.push({
                        id: tagId,
                        name: match.metadata?.tag_name,
                        similarity: match.score
                    });
                    
                    if (recommended.length >= limit) break;
                }
            }
            
            return recommended;
        } catch (err) {
            console.error('推荐标签失败:', err.message);
            return [];
        }
    }

    /**
     * 计算向量平均值
     */
    averageVectors(vectors) {
        if (!vectors.length) return [];
        if (vectors.length === 1) return vectors[0];
        
        const dimensions = vectors[0].length;
        const avg = new Array(dimensions).fill(0);
        
        for (const vec of vectors) {
            for (let i = 0; i < dimensions; i++) {
                avg[i] += vec[i];
            }
        }
        
        return avg.map(v => v / vectors.length);
    }

    /**
     * 重新索引所有未向量化的标签
     */
    async reindexAll() {
        try {
            // 获取所有未向量化的标签
            const tags = await this.db.query(
                'SELECT id, name FROM tags WHERE embedding_id IS NULL AND status = ?',
                ['active']
            );
            
            if (!tags.data?.length) {
                console.log('没有需要向量化的标签');
                return { total: 0, success: 0, failed: 0 };
            }
            
            console.log(`开始向量化 ${tags.data.length} 个标签...`);
            
            let success = 0;
            let failed = 0;
            
            for (const tag of tags.data) {
                const result = await this.vectorizeTag(tag.name, tag.id);
                if (result.success) {
                    success++;
                } else {
                    failed++;
                }
                
                // 避免请求过快
                await new Promise(r => setTimeout(r, 50));
            }
            
            console.log(`向量化完成: 成功 ${success}, 失败 ${failed}`);
            return { total: tags.data.length, success, failed };
        } catch (err) {
            console.error('重新索引失败:', err.message);
            return { error: err.message };
        }
    }

    /**
     * 删除标签向量
     * @param {number} tagId - 标签ID
     */
    async deleteTagVector(tagId) {
        try {
            const vectorId = `tag_${tagId}`;
            await this.vectorize.deleteByIds([vectorId]);
            
            await this.db.query(
                'UPDATE tags SET embedding_id = NULL WHERE id = ?',
                [tagId]
            );
            
            return { success: true };
        } catch (err) {
            console.error(`删除标签向量失败 (${tagId}):`, err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * 获取向量化统计
     */
    async getStats() {
        try {
            const total = await this.db.query('SELECT COUNT(*) as count FROM tags WHERE status = ?', ['active']);
            const vectorized = await this.db.query('SELECT COUNT(*) as count FROM tags WHERE embedding_id IS NOT NULL AND status = ?', ['active']);
            
            return {
                total_tags: total.data?.[0]?.count || 0,
                vectorized_tags: vectorized.data?.[0]?.count || 0,
                pending: (total.data?.[0]?.count || 0) - (vectorized.data?.[0]?.count || 0)
            };
        } catch (err) {
            return { error: err.message };
        }
    }
}

export default TagVectorizer;
