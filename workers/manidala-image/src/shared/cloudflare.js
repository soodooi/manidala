export class D1DB {
  constructor(db) { this.db = db; }
  async query(sql, params = []) {
    try { const res = await this.db.prepare(sql).bind(...params).all(); return { ok: true, data: res.results }; }
    catch (e) { return { ok: false, error: e.message }; }
  }
  async get(sql, params = []) {
    const res = await this.query(sql, params);
    return res.ok ? { ok: true, data: res.data[0] || null } : res;
  }
}
export class R2Storage {
  constructor(bucket) { this.bucket = bucket; }
  async upload(key, data, contentType = "application/octet-stream") {
    await this.bucket.put(key, data, { httpMetadata: { contentType } });
    return { ok: true, key };
  }
  async get(key) {
    const obj = await this.bucket.get(key);
    return obj ? { ok: true, data: obj } : { ok: false, error: "文件不存在" };
  }
}
export class VectorizeIndex {
  constructor(index) { this.index = index; }
  async search(vector, topK = 10) {
    try { const res = await this.index.query(vector, { topK }); return { ok: true, data: res.matches }; }
    catch (e) { return { ok: false, error: e.message }; }
  }
  async insert(vectors, ids, metadata = []) {
    try { const res = await this.index.upsert({ vectors, ids, metadata }); return { ok: true, data: res }; }
    catch (e) { return { ok: false, error: e.message }; }
  }
  async delete(ids) {
    try { const res = await this.index.deleteByIds(ids); return { ok: true, data: res }; }
    catch (e) { return { ok: false, error: e.message }; }
  }
}
export class WorkersAI {
  constructor(ai) { this.ai = ai; }
  async run(model, input) {
    try { const res = await this.ai.run(model, input); return { ok: true, data: res }; }
    catch (e) { return { ok: false, error: e.message }; }
  }
  async embed(text) {
    // 图片向量化模型 @cf/meta/clip-vit-base-patch32
    try { const res = await this.ai.run("@cf/meta/clip-vit-base-patch32", { text }); return { ok: true, data: res }; }
    catch (e) { return { ok: false, error: e.message }; }
  }
}
