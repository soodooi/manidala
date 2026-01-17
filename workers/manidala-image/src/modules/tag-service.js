/**
 * 标签系统 API 处理器
 * 
 * 集成所有标签功能：
 * 1. 标签创建和查询
 * 2. 搜索和补全
 * 3. 热门/趋势标签
 * 4. 智能推荐
 */

import { TagSearchEngine } from './tag-search.js';
import { TagVectorizer } from './vectorize.js';
import { HotScoreCalculator } from './hot.js';

let searchEngine = null;
let vectorizer = null;
let hotCalculator = null;

/**
 * 初始化标签系统
 */
async function initTagSystem(ai, db, vectorize) {
    if (searchEngine) return;
    
    searchEngine = new TagSearchEngine(ai, db, vectorize);
    vectorizer = new TagVectorizer(ai, vectorize, db);
    hotCalculator = new HotScoreCalculator(db);
    
    await searchEngine.initialize();
    console.log('标签系统初始化完成');
}

/**
 * 创建新标签
 */
export async function handleCreateTag(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const body = await request.json();
        const { name, category, sub_category } = body;
        
        if (!name || name.trim().length === 0) {
            return { code: 400, msg: '标签名称不能为空' };
        }
        
        if (name.length > 50) {
            return { code: 400, msg: '标签名称不能超过50个字符' };
        }
        
        const result = await searchEngine.createTag({
            name: name.trim(),
            category,
            subCategory: sub_category,
            type: 'user'
        });
        
        if (result.success) {
            logger.info(`创建标签成功: ${name}`);
            return { code: 200, msg: 'success', data: { tag: result.tag } };
        } else {
            return { code: 400, msg: result.message, data: { tag: result.tag } };
        }
    } catch (err) {
        logger.error(`创建标签失败: ${err.message}`);
        return { code: 500, msg: '创建标签失败', error: err.message };
    }
}

/**
 * 搜索标签
 */
export async function handleSearchTags(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const body = await request.json();
        const { q, limit = 20 } = body;
        
        if (!q || q.trim().length === 0) {
            return { code: 400, msg: '搜索关键词不能为空' };
        }
        
        const results = await searchEngine.search(q.trim(), Math.min(limit, 100));
        
        return { 
            code: 200, 
            msg: 'success', 
            data: { 
                query: q, 
                total: results.length,
                results 
            } 
        };
    } catch (err) {
        logger.error(`搜索标签失败: ${err.message}`);
        return { code: 500, msg: '搜索失败', error: err.message };
    }
}

/**
 * 搜索补全（自动完成）
 */
export async function handleTagCompletions(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const url = new URL(request.url);
        const q = url.searchParams.get('q') || '';
        const limit = Math.min(parseInt(url.searchParams.get('limit')) || 8, 20);
        
        if (q.length < 1) {
            return { code: 200, msg: 'success', data: { suggestions: [] } };
        }
        
        const suggestions = await searchEngine.searchCompletions(q, limit);
        
        return { 
            code: 200, 
            msg: 'success', 
            data: { query: q, suggestions } 
        };
    } catch (err) {
        logger.error(`获取补全失败: ${err.message}`);
        return { code: 500, msg: '获取补全失败', error: err.message };
    }
}

/**
 * 获取热门标签
 */
export async function handleHotTags(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const url = new URL(request.url);
        const category = url.searchParams.get('category');
        const limit = Math.min(parseInt(url.searchParams.get('limit')) || 20, 100);
        
        const tags = await searchEngine.getHotTags(category, limit);
        
        return { 
            code: 200, 
            msg: 'success', 
            data: { 
                category: category || 'all',
                tags 
            } 
        };
    } catch (err) {
        logger.error(`获取热门标签失败: ${err.message}`);
        return { code: 500, msg: '获取热门标签失败', error: err.message };
    }
}

/**
 * 获取趋势标签
 */
export async function handleTrendingTags(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const url = new URL(request.url);
        const days = parseInt(url.searchParams.get('days')) || 7;
        const limit = Math.min(parseInt(url.searchParams.get('limit')) || 10, 50);
        
        const tags = await searchEngine.getTrendingTags(days, limit);
        
        return { 
            code: 200, 
            msg: 'success', 
            data: { 
                period: `${days}天`,
                tags 
            } 
        };
    } catch (err) {
        logger.error(`获取趋势标签失败: ${err.message}`);
        return { code: 500, msg: '获取趋势标签失败', error: err.message };
    }
}

/**
 * 推荐相关标签
 */
export async function handleRecommendTags(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const body = await request.json();
        const { tags = [], limit = 5 } = body;
        
        if (!tags.length) {
            return { code: 400, msg: '需要提供已有标签' };
        }
        
        const recommendations = await searchEngine.recommendRelatedTags(tags, limit);
        
        return { 
            code: 200, 
            msg: 'success', 
            data: { 
                based_on: tags,
                recommendations 
            } 
        };
    } catch (err) {
        logger.error(`推荐标签失败: ${err.message}`);
        return { code: 500, msg: '推荐失败', error: err.message };
    }
}

/**
 * 为图片推荐标签
 */
export async function handleRecommendTagsForImage(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const formData = await request.formData();
        const file = formData.get('image');
        const existingTags = (formData.get('existing_tags') || '').split(',').filter(t => t);
        const limit = Math.min(parseInt(formData.get('limit')) || 10, 50);
        
        if (!file) {
            return { code: 400, msg: '需要上传图片' };
        }
        
        const fileData = await file.arrayBuffer();
        const recommendations = await searchEngine.recommendForImage(
            fileData, 
            file.type, 
            existingTags, 
            limit
        );
        
        return { 
            code: 200, 
            msg: 'success', 
            data: { 
                recommendations 
            } 
        };
    } catch (err) {
        logger.error(`图片推荐标签失败: ${err.message}`);
        return { code: 500, msg: '推荐失败', error: err.message };
    }
}

/**
 * 获取标签详情
 */
export async function handleTagDetail(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const url = new URL(request.url);
        const tagId = url.searchParams.get('id');
        
        if (!tagId) {
            return { code: 400, msg: '需要提供标签ID' };
        }
        
        const tag = await searchEngine.getTag(parseInt(tagId));
        
        if (!tag) {
            return { code: 404, msg: '标签不存在' };
        }
        
        // 获取标签排名
        const rank = await hotCalculator.getTagRank(parseInt(tagId));
        
        return { 
            code: 200, 
            msg: 'success', 
            data: { 
                tag,
                rank: rank?.rank,
                hot_score: tag.hot_score,
                trend_score: tag.trend_score
            } 
        };
    } catch (err) {
        logger.error(`获取标签详情失败: ${err.message}`);
        return { code: 500, msg: '获取详情失败', error: err.message };
    }
}

/**
 * 使用标签（增加使用次数）
 */
export async function handleUseTag(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const body = await request.json();
        const { tag_id } = body;
        
        if (!tag_id) {
            return { code: 400, msg: '需要提供标签ID' };
        }
        
        await searchEngine.incrementUsage(parseInt(tag_id));
        
        return { code: 200, msg: 'success' };
    } catch (err) {
        logger.error(`使用标签失败: ${err.message}`);
        return { code: 500, msg: '操作失败', error: err.message };
    }
}

/**
 * 获取标签统计
 */
export async function handleTagStats(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const stats = await searchEngine.getStats();
        
        return { 
            code: 200, 
            msg: 'success', 
            data: stats 
        };
    } catch (err) {
        logger.error(`获取统计失败: ${err.message}`);
        return { code: 500, msg: '获取统计失败', error: err.message };
    }
}

/**
 * 重新索引所有标签向量
 */
export async function handleReindexTags(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const result = await vectorizer.reindexAll();
        
        return { 
            code: 200, 
            msg: 'success', 
            data: result 
        };
    } catch (err) {
        logger.error(`重新索引失败: ${err.message}`);
        return { code: 500, msg: '重新索引失败', error: err.message };
    }
}

/**
 * 更新标签热度（管理功能）
 */
export async function handleUpdateHotScores(request, env, ai, db, vectorize, logger) {
    try {
        await initTagSystem(ai, db, vectorize);
        
        const result = await hotCalculator.batchUpdateHotScores();
        
        return { 
            code: 200, 
            msg: 'success', 
            data: result 
        };
    } catch (err) {
        logger.error(`更新热度失败: ${err.message}`);
        return { code: 500, msg: '更新热度失败', error: err.message };
    }
}

export default {
    handleCreateTag,
    handleSearchTags,
    handleTagCompletions,
    handleHotTags,
    handleTrendingTags,
    handleRecommendTags,
    handleRecommendTagsForImage,
    handleTagDetail,
    handleUseTag,
    handleTagStats,
    handleReindexTags,
    handleUpdateHotScores
};
