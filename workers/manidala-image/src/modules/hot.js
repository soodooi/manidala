/**
 * 标签热度计算模块
 * 
 * 参考抖音算法实现动态热度排序
 * 热度 = 基础分 + 时间衰减 + 互动系数 + 趋势系数
 */

export class HotScoreCalculator {
    constructor(db) {
        this.db = db;
        
        // 热度参数配置
        this.config = {
            halfLifeDays: 7,          // 半衰期（天）
            baseWeight: 0.3,          // 基础分权重
            interactionWeight: 0.4,   // 互动系数权重
            trendWeight: 0.3,         // 趋势系数权重
            logBase: 10,              // 对数底数（避免头部效应）
            minScore: 0.1,            // 最小热度分数
            updateInterval: 60 * 60 * 1000, // 更新间隔（1小时）
        };
    }

    /**
     * 计算单个标签的热度分数
     * @param {Object} tag - 标签对象
     * @returns {number} 热度分数
     */
    calculate(tag) {
        const now = Date.now();
        const lastUsed = tag.last_used_at ? new Date(tag.last_used_at).getTime() : now;
        const daysSinceLastUse = (now - lastUsed) / (1000 * 60 * 60 * 24);
        
        // 1. 基础分（使用次数的对数，避免头部效应）
        const baseScore = this.calculateBaseScore(tag.usage_count);
        
        // 2. 时间衰减（指数衰减）
        const decayFactor = this.calculateDecayFactor(daysSinceLastUse);
        
        // 3. 互动系数
        const interactionFactor = this.calculateInteractionFactor(tag);
        
        // 4. 趋势系数
        const trendFactor = this.calculateTrendFactor(tag.trend_score);
        
        // 综合计算
        let hotScore = (
            baseScore * this.config.baseWeight +
            interactionFactor * this.config.interactionWeight +
            trendFactor * this.config.trendWeight
        ) * decayFactor;
        
        // 确保最小值
        hotScore = Math.max(hotScore, this.config.minScore);
        
        return Math.round(hotScore * 100) / 100;
    }

    /**
     * 计算基础分
     * 使用对数函数避免头部效应，让新标签有机会上位
     */
    calculateBaseScore(usageCount) {
        return Math.log10(usageCount + 1) * 10;
    }

    /**
     * 计算时间衰减因子
     * 使用指数衰减，7天半衰期
     */
    calculateDecayFactor(daysSinceLastUse) {
        return Math.pow(0.9, daysSinceLastUse);
    }

    /**
     * 计算互动系数
     * 综合考虑搜索次数和图片数量
     */
    calculateInteractionFactor(tag) {
        const searchWeight = 0.3;
        const imageWeight = 0.7;
        
        const searchScore = Math.log10(tag.search_count + 1) * 5;
        const imageScore = Math.log10(tag.image_count + 1) * 10;
        
        return searchScore * searchWeight + imageScore * imageWeight;
    }

    /**
     * 计算趋势系数
     */
    calculateTrendFactor(trendScore) {
        return Math.min(trendScore / 100, 1.0);
    }

    /**
     * 更新标签趋势分数
     * @param {number} tagId - 标签ID
     * @param {number} recentUsage7Days - 最近7天使用次数
     * @param {number} recentUsage14Days - 最近14天使用次数
     */
    async updateTrendScore(tagId, recentUsage7Days, recentUsage14Days) {
        // 计算增长率
        const growthRate = recentUsage7Days / Math.max(recentUsage14Days, 1);
        
        // 趋势分数：增长越快分数越高
        const trendScore = Math.min(growthRate * 50, 100);
        
        await this.db.query(
            'UPDATE tags SET trend_score = ?, updated_at = ? WHERE id = ?',
            [trendScore, new Date().toISOString(), tagId]
        );
        
        return trendScore;
    }

    /**
     * 批量更新所有标签的热度
     * 建议每小时执行一次
     */
    async batchUpdateHotScores(limit = 1000) {
        try {
            // 只更新最近7天有活动的标签
            const tags = await this.db.query(`
                SELECT * FROM tags 
                WHERE status = 'active' 
                AND last_used_at > datetime('now', '-7 days')
                ORDER BY usage_count DESC
                LIMIT ?
            `, [limit]);
            
            if (!tags.data?.length) {
                return { updated: 0 };
            }
            
            let updated = 0;
            for (const tag of tags.data) {
                const hotScore = this.calculate(tag);
                
                await this.db.query(`
                    UPDATE tags SET hot_score = ?, updated_at = ? WHERE id = ?
                `, [hotScore, new Date().toISOString(), tag.id]);
                
                updated++;
            }
            
            console.log(`热度更新完成: ${updated} 个标签`);
            return { updated };
        } catch (err) {
            console.error('批量更新热度失败:', err.message);
            return { error: err.message };
        }
    }

    /**
     * 增加标签使用次数
     * @param {number} tagId - 标签ID
     * @param {number} delta - 增加量（默认1）
     */
    async incrementUsage(tagId, delta = 1) {
        try {
            await this.db.query(`
                UPDATE tags 
                SET usage_count = usage_count + ?,
                    last_used_at = ?,
                    hot_score = ?
                WHERE id = ?
            `, [delta, new Date().toISOString(), 0, tagId]);
            
            return { success: true };
        } catch (err) {
            console.error(`增加使用次数失败 (${tagId}):`, err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * 增加标签搜索次数
     * @param {number} tagId - 标签ID
     */
    async incrementSearch(tagId) {
        try {
            await this.db.query(`
                UPDATE tags 
                SET search_count = search_count + 1,
                    hot_score = ?
                WHERE id = ?
            `, [0, tagId]);
            
            return { success: true };
        } catch (err) {
            console.error(`增加搜索次数失败 (${tagId}):`, err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * 获取热门标签列表
     * @param {string} category - 分类筛选
     * @param {number} limit - 返回数量
     */
    async getHotTags(category = null, limit = 20) {
        try {
            let query = `
                SELECT id, name, usage_count, image_count, search_count, 
                       hot_score, trend_score, category, type
                FROM tags 
                WHERE status = 'active'
            `;
            const params = [];
            
            if (category) {
                query += ' AND category = ?';
                params.push(category);
            }
            
            query += ' ORDER BY hot_score DESC LIMIT ?';
            params.push(limit);
            
            const result = await this.db.query(query, params);
            return result.data || [];
        } catch (err) {
            console.error('获取热门标签失败:', err.message);
            return [];
        }
    }

    /**
     * 获取趋势标签列表
     * @param {number} days - 天数（默认7）
     * @param {number} limit - 返回数量
     */
    async getTrendingTags(days = 7, limit = 10) {
        try {
            const result = await this.db.query(`
                SELECT id, name, usage_count, trend_score, hot_score, category
                FROM tags 
                WHERE status = 'active' 
                AND last_used_at > datetime('now', ?)
                ORDER BY trend_score DESC, hot_score DESC
                LIMIT ?
            `, [`-${days} days`, limit]);
            
            return result.data || [];
        } catch (err) {
            console.error('获取趋势标签失败:', err.message);
            return [];
        }
    }

    /**
     * 获取标签排名
     * @param {number} tagId - 标签ID
     */
    async getTagRank(tagId) {
        try {
            const tag = await this.db.query(
                'SELECT hot_score FROM tags WHERE id = ?',
                [tagId]
            );
            
            if (!tag.data?.length) {
                return null;
            }
            
            const hotScore = tag.data[0].hot_score;
            
            // 计算排名
            const rankResult = await this.db.query(`
                SELECT COUNT(*) as rank FROM tags 
                WHERE status = 'active' AND hot_score > ?
            `, [hotScore]);
            
            return {
                rank: (rankResult.data?.[0]?.rank || 0) + 1,
                hot_score: hotScore
            };
        } catch (err) {
            console.error('获取标签排名失败:', err.message);
            return null;
        }
    }

    /**
     * 获取热度统计
     */
    async getStats() {
        try {
            const total = await this.db.query(
                'SELECT COUNT(*) as count FROM tags WHERE status = ?',
                ['active']
            );
            
            const hot = await this.db.query(
                'SELECT COUNT(*) as count FROM tags WHERE hot_score >= ? AND status = ?',
                [50, 'active']
            );
            
            const trending = await this.db.query(
                'SELECT COUNT(*) as count FROM tags WHERE trend_score >= ? AND status = ?',
                [30, 'active']
            );
            
            return {
                total_tags: total.data?.[0]?.count || 0,
                hot_tags: hot.data?.[0]?.count || 0,
                trending_tags: trending.data?.[0]?.count || 0
            };
        } catch (err) {
            return { error: err.message };
        }
    }
}

export default HotScoreCalculator;
