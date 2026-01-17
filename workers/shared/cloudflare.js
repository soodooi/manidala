/**
 * Cloudflare 服务封装
 */

/**
 * D1 数据库封装
 */
export class D1DB {
  constructor(db) {
    this.db = db;
  }

  async query(sql, params = []) {
    try {
      const stmt = this.db.prepare(sql);
      const result = params.length > 0 ? await stmt.bind(...params).all() : await stmt.all();
      return { ok: true, data: result.results, meta: result.meta };
    } catch (error) {
      console.error('D1 Query Error:', error);
      return { ok: false, error: error.message };
    }
  }

  async get(sql, params = []) {
    try {
      const stmt = this.db.prepare(sql);
      const result = params.length > 0 ? await stmt.bind(...params).first() : await stmt.first();
      return { ok: true, data: result };
    } catch (error) {
      console.error('D1 Get Error:', error);
      return { ok: false, error: error.message };
    }
  }

  async run(sql, params = []) {
    try {
      const stmt = this.db.prepare(sql);
      const result = params.length > 0 ? await stmt.bind(...params).run() : await stmt.run();
      return { ok: true, data: result };
    } catch (error) {
      console.error('D1 Run Error:', error);
      return { ok: false, error: error.message };
    }
  }

  // 兼容旧 API
  prepare(sql) {
    return this.db.prepare(sql);
  }
}

/**
 * R2 存储封装
 */
export class R2Storage {
  constructor(bucket) {
    this.bucket = bucket;
  }

  async upload(key, data, contentType) {
    try {
      await this.bucket.put(key, data, {
        httpMetadata: { contentType }
      });
      return { ok: true };
    } catch (error) {
      console.error('R2 Upload Error:', error);
      return { ok: false, error: error.message };
    }
  }

  async get(key) {
    try {
      const object = await this.bucket.get(key);
      return { ok: true, data: object };
    } catch (error) {
      console.error('R2 Get Error:', error);
      return { ok: false, error: error.message };
    }
  }

  async delete(key) {
    try {
      await this.bucket.delete(key);
      return { ok: true };
    } catch (error) {
      console.error('R2 Delete Error:', error);
      return { ok: false, error: error.message };
    }
  }

  publicUrl(key) {
    // 需要配置 R2 公开域名
    return `https://pub-your-r2-domain.r2.dev/${key}`;
  }
}

/**
 * Vectorize 向量数据库封装
 */
export class VectorizeIndex {
  constructor(index) {
    this.index = index;
  }

  async insert(vectors, ids, metadata = []) {
    try {
      const records = vectors.map((vector, i) => ({
        id: ids[i],
        values: vector,
        metadata: metadata[i] || {}
      }));
      
      const result = await this.index.insert(records);
      return { ok: true, data: result };
    } catch (error) {
      console.error('Vectorize Insert Error:', error);
      return { ok: false, error: error.message };
    }
  }

  async upsert(record) {
    try {
      const result = await this.index.upsert([record]);
      return { ok: true, data: result };
    } catch (error) {
      console.error('Vectorize Upsert Error:', error);
      return { ok: false, error: error.message };
    }
  }

  async query(vector, options = {}) {
    try {
      const result = await this.index.query(vector, options);
      return { ok: true, ...result };
    } catch (error) {
      console.error('Vectorize Query Error:', error);
      return { ok: false, error: error.message };
    }
  }

  async search(vector, topK = 10) {
    try {
      const result = await this.index.query(vector, { topK });
      return { ok: true, data: result.matches || [] };
    } catch (error) {
      console.error('Vectorize Search Error:', error);
      return { ok: false, error: error.message };
    }
  }

  async getByIds(ids) {
    try {
      const result = await this.index.getByIds(ids);
      return result;
    } catch (error) {
      console.error('Vectorize GetByIds Error:', error);
      return [];
    }
  }

  async stats() {
    try {
      const result = await this.index.describe();
      return result;
    } catch (error) {
      console.error('Vectorize Stats Error:', error);
      return { count: 0 };
    }
  }
}

export default {
  D1DB,
  R2Storage,
  VectorizeIndex
};