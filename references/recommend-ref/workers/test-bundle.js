// manidala-images.js
var manidala_images_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return handleCORS();
    }
    try {
      const imagePathMatch = url.pathname.match(/^\/([^\/]+\.(jpg|jpeg|png|gif|webp|svg|bmp))$/i);
      if (imagePathMatch && request.method === "GET") {
        return await serveImage(imagePathMatch[1], url, env);
      }
      if (url.pathname === "/api/images" && request.method === "GET") {
        return await getImages(request, env);
      } else if (url.pathname === "/api/images" && request.method === "POST") {
        return await uploadImage(request, env);
      } else if (url.pathname.match(/^\/api\/images\/\d+$/) && request.method === "GET") {
        const id = url.pathname.split("/").pop();
        return await getImageById(id, env);
      } else if ((url.pathname.includes("remove-bg") || url.pathname.includes("process")) && request.method === "POST") {
        return await removeBackground(request, env);
      } else if (url.pathname === "/api/admin/sync-r2-to-d1" && request.method === "POST") {
        return await syncR2ToD1(env);
      } else if (url.pathname === "/api/admin/diagnose-r2" && request.method === "GET") {
        return await diagnoseR2(env);
      } else if (url.pathname === "/api/admin/batch-generate-tags" && request.method === "POST") {
        return await batchGenerateTags(request, env);
      } else if (url.pathname === "/api/spu" && request.method === "POST") {
        return await createSPU(request, env);
      } else if (url.pathname === "/api/ai/tag" && request.method === "POST") {
        return await enhancedAITagging(request, env);
      } else if (url.pathname === "/api/search/semantic" && request.method === "POST") {
        return await semanticSearch(request, env);
      } else if (url.pathname === "/api/ai/quality" && request.method === "GET") {
        return await getTagQualityMetrics(env);
      } else if (url.pathname === "/api/search/suggestions" && request.method === "GET") {
        return await getSearchSuggestions(request, env);
      } else if (url.pathname === "/api/ai/feedback" && request.method === "POST") {
        return await submitAIFeedback(request, env);
      } else if (url.pathname === "/" || url.pathname === "") {
        return jsonResponse({
          success: true,
          service: "Manidala Images API",
          version: "1.2.0",
          endpoints: [
            "GET /api/images?limit=20&offset=0&source=auto|db|r2",
            "POST /api/images (multipart/form-data)",
            "GET /api/images/{id}",
            "POST /api/images/remove-bg",
            "POST /api/admin/sync-r2-to-d1",
            "POST /api/admin/batch-generate-tags",
            "GET /api/admin/diagnose-r2",
            "GET /{filename}.jpg?w=100&h=100&fit=cover"
          ],
          status: {
            bucket_configured: !!env.BUCKET,
            db_configured: !!env.DB,
            ai_configured: !!env.AI,
            path: url.pathname
          }
        });
      } else {
        return jsonResponse({ success: false, error: "Not found", path: url.pathname }, 404);
      }
    } catch (error) {
      console.error("Error:", error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }
};
function handleCORS() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
async function serveImage(filename, url, env) {
  if (!env.BUCKET) {
    return new Response("R2 bucket not configured", { status: 500 });
  }
  try {
    const object = await env.BUCKET.get(filename);
    if (!object) {
      console.error(`Image not found in R2: ${filename}`);
      return new Response("Image not found", { status: 404 });
    }
    const width = url.searchParams.get("w");
    const height = url.searchParams.get("h");
    const fit = url.searchParams.get("fit") || "cover";
    const headers = {
      "Content-Type": object.httpMetadata?.contentType || "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
      "ETag": object.etag,
      "Access-Control-Allow-Origin": "*"
    };
    if (width || height) {
      headers["X-Image-Variant"] = `${width || "auto"}x${height || "auto"}-${fit}`;
    }
    return new Response(object.body, { headers });
  } catch (error) {
    console.error("Serve image error:", error);
    return new Response("Image serve error: " + error.message, { status: 500 });
  }
}
async function getImages(request, env) {
  const url = new URL(request.url);
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const offset = parseInt(url.searchParams.get("offset") || "0");
  const tag = url.searchParams.get("tag");
  const ids = url.searchParams.get("ids");
  const source = url.searchParams.get("source") || "auto";
  try {
    if (ids && env.DB) {
      const idList = ids.split(",").map((id) => id.trim());
      const placeholders = idList.map(() => "?").join(",");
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
        data: results.map((img) => ({
          ...img,
          url: img.image_url || img.url,
          thumbnail: img.thumbnail_url || img.url,
          tags: img.tags ? img.tags.split(",") : []
        })),
        total: results.length,
        source: "database"
      });
    }
    if (source === "db" || source === "auto") {
      const dbImages = await getImagesFromDB(env, limit, offset, tag);
      if (dbImages && dbImages.length > 0) {
        return jsonResponse({
          success: true,
          data: dbImages,
          total: dbImages.length,
          limit,
          offset,
          source: "database"
        });
      }
    }
    if (source === "r2" || source === "auto") {
      console.log("\u4ECER2\u83B7\u53D6\u56FE\u7247\u5217\u8868...");
      const r2Images = await getImagesFromR2(env, limit, offset);
      return jsonResponse({
        success: true,
        data: r2Images,
        total: r2Images.length,
        limit,
        offset,
        source: "r2"
      });
    }
    return jsonResponse({
      success: true,
      data: [],
      total: 0,
      limit,
      offset
    });
  } catch (error) {
    console.error("\u83B7\u53D6\u56FE\u7247\u5217\u8868\u9519\u8BEF:", error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
async function getImagesFromDB(env, limit, offset, tag) {
  if (!env.DB) {
    console.warn("D1\u6570\u636E\u5E93\u672A\u914D\u7F6E");
    return [];
  }
  try {
    let query = "";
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
    return results.map((img) => ({
      ...img,
      url: img.image_url || img.url,
      // 确保url字段存在
      thumbnail: img.thumbnail_url || img.url,
      tags: img.tags ? img.tags.split(",") : []
    }));
  } catch (error) {
    console.error("\u4ECE\u6570\u636E\u5E93\u83B7\u53D6\u56FE\u7247\u5931\u8D25:", error);
    return [];
  }
}
async function getImagesFromR2(env, limit = 20, offset = 0) {
  if (!env.BUCKET) {
    console.error("[R2] R2\u5B58\u50A8\u6876\u672A\u914D\u7F6E (env.BUCKET\u4E0D\u5B58\u5728)");
    return [];
  }
  try {
    console.log("[R2] \u5F00\u59CB\u5217\u51FAR2\u5BF9\u8C61...");
    const listed = await env.BUCKET.list({
      limit: 1e3,
      // R2 list最多1000个
      include: ["httpMetadata", "customMetadata"]
    });
    console.log(`[R2] \u5217\u51FA\u5BF9\u8C61\u6570: ${listed.objects.length}`);
    console.log(`[R2] Truncated: ${listed.truncated}`);
    if (listed.objects.length === 0) {
      console.warn("[R2] R2\u5B58\u50A8\u6876\u4E3A\u7A7A");
      return [];
    }
    if (listed.objects.length > 0) {
      console.log("[R2] \u524D3\u4E2A\u5BF9\u8C61:", listed.objects.slice(0, 3).map((o) => ({
        key: o.key,
        size: o.size,
        uploaded: o.uploaded
      })));
    }
    const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp", ".tiff", ".tif"];
    const allImages = listed.objects.filter((obj) => {
      const isImage = imageExtensions.some((ext) => obj.key.toLowerCase().endsWith(ext));
      if (!isImage) {
        console.log(`[R2] \u8DF3\u8FC7\u975E\u56FE\u7247\u6587\u4EF6: ${obj.key}`);
      }
      return isImage;
    }).map((obj, index) => {
      const filename = obj.key.split("/").pop();
      const nameWithoutExt = filename.replace(/\.[^.]+$/, "");
      const parts = nameWithoutExt.split("-");
      const title = parts.length > 2 ? parts.slice(2).join(" ") : nameWithoutExt;
      const imageId = `r2_${offset + index + 1}`;
      const tags = ["mandala", "healing", "art"];
      const baseUrl = `https://images.manidala.com/${obj.key}`;
      const smallUrl = `${baseUrl}?w=100&h=100&fit=cover`;
      const mediumUrl = `${baseUrl}?w=400&h=400&fit=contain`;
      const originalUrl = baseUrl;
      return {
        id: imageId,
        filename: obj.key,
        url: originalUrl,
        // 默认URL（原图）
        image_url: originalUrl,
        // 兼容字段
        thumbnail_url: smallUrl,
        // 小缩略图（首页列表用）
        medium_url: mediumUrl,
        // 中等尺寸（弹窗用）
        title: title || "Mandala Art",
        description: `Healing Mandala Artwork - ${title}`,
        artist: "manidala",
        mime_type: obj.httpMetadata?.contentType || "image/jpeg",
        size: obj.size,
        created_at: obj.uploaded,
        tags,
        variants: {
          small: smallUrl,
          medium: mediumUrl,
          original: originalUrl
        }
      };
    });
    console.log(`[R2] \u8FC7\u6EE4\u540E\u56FE\u7247\u6570: ${allImages.length}`);
    const paginatedImages = allImages.slice(offset, offset + limit);
    console.log(`[R2] \u8FD4\u56DE\u5206\u9875\u56FE\u7247: ${paginatedImages.length} (offset: ${offset}, limit: ${limit})`);
    return paginatedImages;
  } catch (error) {
    console.error("[R2] \u4ECER2\u83B7\u53D6\u56FE\u7247\u5931\u8D25:", error);
    console.error("[R2] \u9519\u8BEF\u8BE6\u60C5:", error.stack);
    return [];
  }
}
function generateSPUCode(imageId, tags = []) {
  const now = /* @__PURE__ */ new Date();
  const yearMonth = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const paddedId = String(imageId).padStart(4, "0");
  let type = "ART";
  if (tags.includes("mandala")) type = "MND";
  else if (tags.includes("healing")) type = "HEL";
  else if (tags.includes("meditation")) type = "MED";
  else if (tags.includes("geometric")) type = "GEO";
  return `MND-${type}-${yearMonth}-${paddedId}`;
}
async function uploadImage(request, env) {
  console.log("\u{1F4E4} \u5F00\u59CB\u5904\u7406\u56FE\u7247\u4E0A\u4F20...");
  try {
    const formData = await request.formData();
    const image = formData.get("image");
    let title = formData.get("title") || "";
    let description = formData.get("description") || "";
    let artist = formData.get("artist") || "";
    if (!image) {
      console.error("\u274C \u6CA1\u6709\u63D0\u4F9B\u56FE\u7247");
      return jsonResponse({ success: false, error: "No image provided" }, 400);
    }
    console.log(`\u{1F4F7} \u56FE\u7247\u4FE1\u606F: ${image.name}, ${image.size} bytes, ${image.type}, artist: ${artist}`);
    if (image.size > 10 * 1024 * 1024) {
      console.error("\u274C \u56FE\u7247\u592A\u5927");
      return jsonResponse({ success: false, error: "Image too large (max 10MB)" }, 400);
    }
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(7);
    const originalName = image.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9-]/g, "_");
    const ext = image.name.split(".").pop();
    const filename = `${timestamp}-${randomStr}-${originalName}.${ext}`;
    console.log(`\u{1F4C1} \u751F\u6210\u6587\u4EF6\u540D: ${filename}`);
    if (!env.BUCKET) {
      throw new Error("R2 bucket not configured");
    }
    console.log("\u2601\uFE0F \u4E0A\u4F20\u5230R2...");
    await env.BUCKET.put(filename, image.stream(), {
      httpMetadata: {
        contentType: image.type
      }
    });
    console.log("\u2705 R2\u4E0A\u4F20\u6210\u529F");
    const baseUrl = `https://images.manidala.com/${filename}`;
    const imageUrl = baseUrl;
    const thumbnailUrl = `${baseUrl}?w=100&h=100&fit=cover`;
    const mediumUrl = `${baseUrl}?w=400&h=400&fit=contain`;
    const generatedTags = ["mandala", "healing", "art"];
    const tagTitle = generatedTags.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(" ");
    if (!title || title.includes("\u56FE") || title.includes("\u526F\u672C") || title.includes("\u5904\u7406")) {
      title = `${tagTitle} Mandala`;
    }
    if (!description) {
      description = `Healing mandala artwork with ${generatedTags.join(", ")} energy - Sacred geometry for meditation, relaxation and spiritual healing`;
    }
    let imageId = null;
    let spuCode = null;
    if (env.DB) {
      console.log("\u{1F4BE} \u4FDD\u5B58\u5230D1\u6570\u636E\u5E93...");
      try {
        const insertResult = await env.DB.prepare(
          `INSERT INTO images (
            filename, url, image_url, thumbnail_url, title, description,
            artist, mime_type, size, published, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)`
        ).bind(
          filename,
          imageUrl,
          imageUrl,
          thumbnailUrl,
          title,
          description,
          artist,
          image.type,
          image.size
        ).run();
        imageId = insertResult.meta?.last_row_id;
        console.log(`\u2705 D1\u4FDD\u5B58\u6210\u529F, ID: ${imageId}`);
        if (imageId) {
          spuCode = generateSPUCode(imageId, generatedTags);
          await env.DB.prepare("UPDATE images SET spu_code = ? WHERE id = ?").bind(spuCode, imageId).run();
          console.log(`\u2705 SPU\u5DF2\u66F4\u65B0: ${spuCode}`);
        }
      } catch (dbError) {
        console.error("\u26A0\uFE0F D1\u4FDD\u5B58\u5931\u8D25\uFF0C\u4F46R2\u4E0A\u4F20\u6210\u529F:", dbError);
      }
    }
    console.log("\u2705 \u4E0A\u4F20\u5B8C\u6210\uFF01");
    return jsonResponse({
      success: true,
      data: {
        id: imageId,
        url: imageUrl,
        thumbnail_url: thumbnailUrl,
        medium_url: mediumUrl,
        title,
        description,
        artist,
        // 返回 artist 字段
        filename,
        tags: generatedTags,
        spu_code: spuCode,
        variants: {
          small: thumbnailUrl,
          medium: mediumUrl,
          original: imageUrl
        }
      },
      message: `\u56FE\u7247\u4E0A\u4F20\u6210\u529F\uFF01${spuCode ? "SPU: " + spuCode : ""}`
    }, 201);
  } catch (error) {
    console.error("\u274C Upload error:", error);
    console.error("Error stack:", error.stack);
    return jsonResponse({
      success: false,
      error: error.message,
      details: error.stack
    }, 500);
  }
}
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
    return jsonResponse({ success: false, error: "Image not found" }, 404);
  }
  const image = {
    ...results[0],
    tags: results[0].tags ? results[0].tags.split(",") : []
  };
  return jsonResponse({
    success: true,
    data: image
  });
}
async function syncR2ToD1(env) {
  console.log("\u{1F504} \u5F00\u59CB\u540C\u6B65R2\u5230D1...");
  if (!env.BUCKET || !env.DB) {
    return jsonResponse({
      success: false,
      error: "R2\u6216D1\u672A\u914D\u7F6E"
    }, 500);
  }
  try {
    const listed = await env.BUCKET.list({ limit: 1e3 });
    console.log(`\u626B\u63CF\u5230 ${listed.objects.length} \u4E2A\u5BF9\u8C61`);
    const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg"];
    const images = listed.objects.filter(
      (obj) => imageExtensions.some((ext) => obj.key.toLowerCase().endsWith(ext))
    );
    console.log(`\u5176\u4E2D ${images.length} \u4E2A\u662F\u56FE\u7247\u6587\u4EF6`);
    let inserted = 0;
    let existing = 0;
    let failed = 0;
    await env.DB.prepare(`INSERT OR IGNORE INTO tags (name, category) VALUES ('mandala', 'style')`).run();
    await env.DB.prepare(`INSERT OR IGNORE INTO tags (name, category) VALUES ('healing', 'theme')`).run();
    await env.DB.prepare(`INSERT OR IGNORE INTO tags (name, category) VALUES ('art', 'theme')`).run();
    const mandalaTagId = (await env.DB.prepare(`SELECT id FROM tags WHERE name = 'mandala'`).first())?.id;
    const healingTagId = (await env.DB.prepare(`SELECT id FROM tags WHERE name = 'healing'`).first())?.id;
    for (const obj of images) {
      try {
        const filename = obj.key.split("/").pop();
        const nameWithoutExt = filename.replace(/\.[^.]+$/, "");
        const parts = nameWithoutExt.split("-");
        const title = parts.length > 2 ? parts.slice(2).join("-") : nameWithoutExt;
        const url = `https://images.manidala.com/${obj.key}`;
        const imageUrl = url;
        const thumbnailUrl = url;
        const description = `\u7597\u6108\u66FC\u9640\u7F57\u827A\u672F\u4F5C\u54C1 - ${title}`;
        const checkResult = await env.DB.prepare(
          "SELECT id FROM images WHERE filename = ?"
        ).bind(obj.key).first();
        if (checkResult) {
          existing++;
          continue;
        }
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
          "image/jpeg",
          obj.size,
          obj.uploaded
        ).run();
        const imageId = insertResult.meta?.last_row_id;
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
        if (imageId) {
          await env.DB.prepare(
            `INSERT OR IGNORE INTO image_stats (image_id) VALUES (?)`
          ).bind(imageId.toString()).run();
        }
        inserted++;
        console.log(`\u2705 \u63D2\u5165: ${title} (ID: ${imageId})`);
      } catch (error) {
        console.error(`\u274C \u63D2\u5165\u5931\u8D25 ${obj.key}:`, error);
        failed++;
      }
    }
    const { count: totalCount } = await env.DB.prepare("SELECT COUNT(*) as count FROM images").first();
    return jsonResponse({
      success: true,
      scanned: listed.objects.length,
      images: images.length,
      inserted,
      existing,
      failed,
      total_in_db: totalCount
    });
  } catch (error) {
    console.error("\u540C\u6B65\u5931\u8D25:", error);
    return jsonResponse({
      success: false,
      error: error.message
    }, 500);
  }
}
async function createSPU(request, env) {
  try {
    const data = await request.json();
    const {
      image_id,
      // Image ID (required)
      ai_tags = [],
      // AI-generated tags (any tags from AI)
      title,
      // Optional custom title
      description,
      // Optional custom description
      emotion = null,
      // User's emotional state
      timeOfDay = null,
      // Time scenario
      dominantColor = null,
      // Dominant color
      useEnhancedAI = true
      // Use new enhanced AI system
    } = data;
    if (!image_id) {
      return jsonResponse({
        success: false,
        error: "image_id is required"
      }, 400);
    }
    const spuCode = SimpleSPU.generate();
    console.log(`\u{1F4E6} Creating SPU: ${spuCode} for image ${image_id}`);
    let finalTags = [];
    if (useEnhancedAI && env.AI) {
      try {
        const enhancedAI = new EnhancedAITagging(env);
        const mockImage = {
          arrayBuffer: async () => new ArrayBuffer(1024),
          type: "image/jpeg"
        };
        const enhancedResult = await enhancedAI.generateEnhancedTags(mockImage, {
          userEmotion: emotion,
          userTime: timeOfDay,
          dominantColor,
          requireHealingTags: true
        });
        finalTags = enhancedResult.tags.map((t) => t.tag || t);
        console.log(`\u{1F916} Enhanced AI generated ${finalTags.length} tags with confidence: ${enhancedResult.confidence}`);
      } catch (error) {
        console.warn("Enhanced AI failed, falling back to simple normalization:", error);
        finalTags = SimpleSPU.normalizeTags(ai_tags);
      }
    } else {
      finalTags = SimpleSPU.normalizeTags(ai_tags);
    }
    console.log(`\u{1F3F7}\uFE0F  Final tags: ${finalTags.length} tags`);
    const collectionTitle = title || SimpleSPU.generateCollectionTitle(normalizedTags);
    const collectionDesc = description || SimpleSPU.generateCollectionDescription(normalizedTags);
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
        console.log(`\u2705 SPU saved to D1`);
        dbResult = true;
      } catch (error) {
        console.error("D1 save failed:", error);
      }
    }
    let collectionResult = null;
    try {
      const shoplazza = new ShoplazzaClient(env);
      collectionResult = await shoplazza.createSmartCollectionForSPU(
        spuCode,
        collectionTitle,
        collectionDesc
      );
      console.log(`\u2705 Shoplazza Smart Collection created: ${collectionResult.collection.id}`);
      console.log(`\u{1F4CC} Rule: Products tagged with "${spuCode}" will auto-include`);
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
      console.error("Shoplazza collection creation failed:", error);
      if (dbResult) {
        return jsonResponse({
          success: true,
          spu_code: spuCode,
          image_id,
          tags: {
            raw: ai_tags,
            normalized: normalizedTags,
            hierarchy: SimpleSPU.getTagHierarchy(normalizedTags)
          },
          collection: {
            title: collectionTitle,
            description: collectionDesc
          },
          warning: "SPU created but Shoplazza sync failed: " + error.message
        }, 201);
      }
      throw error;
    }
    return jsonResponse({
      success: true,
      spu_code: spuCode,
      image_id,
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
    console.error("SPU creation failed:", error);
    return jsonResponse({
      success: false,
      error: error.message
    }, 500);
  }
}
async function enhancedAITagging(request, env) {
  try {
    const formData = await request.formData();
    const image = formData.get("image");
    const options = {
      userEmotion: formData.get("emotion") || null,
      userTime: formData.get("timeOfDay") || null,
      dominantColor: formData.get("dominantColor") || null,
      requireHealingTags: formData.get("requireHealingTags") !== "false"
    };
    if (!image) {
      return jsonResponse({ success: false, error: "No image provided" }, 400);
    }
    const aiTagging = new EnhancedAITagging(env);
    const result = await aiTagging.generateEnhancedTags(image, options);
    return jsonResponse({
      success: true,
      data: result
    });
  } catch (error) {
    console.error("Enhanced AI tagging error:", error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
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
      sortBy = "relevance"
    } = data;
    if (!query) {
      return jsonResponse({ success: false, error: "Query is required" }, 400);
    }
    const semanticSearch2 = new SemanticSearch(env);
    const result = await semanticSearch2.semanticSearch(query, {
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
    console.error("Semantic search error:", error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
async function getTagQualityMetrics(env) {
  try {
    const qualityMonitor = new TagQualityMonitor(env);
    const dashboardData = await qualityMonitor.generateDashboardData();
    return jsonResponse({
      success: true,
      data: dashboardData
    });
  } catch (error) {
    console.error("Tag quality metrics error:", error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
async function getSearchSuggestions(request, env) {
  try {
    const url = new URL(request.url);
    const query = url.searchParams.get("q") || "";
    const limit = parseInt(url.searchParams.get("limit") || "5");
    if (!query) {
      return jsonResponse({ success: true, suggestions: [] });
    }
    const semanticSearch2 = new SemanticSearch(env);
    const suggestions = await semanticSearch2.getSearchSuggestions(query, limit);
    return jsonResponse({
      success: true,
      suggestions
    });
  } catch (error) {
    console.error("Search suggestions error:", error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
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
      return jsonResponse({ success: false, error: "imageId and aiTags are required" }, 400);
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
      message: "Feedback submitted successfully"
    });
  } catch (error) {
    console.error("AI feedback error:", error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
async function removeBackground(request, env) {
  if (!env.AI) {
    return jsonResponse({ success: false, error: "AI binding not found" }, 500);
  }
  try {
    const formData = await request.formData();
    const image = formData.get("image");
    if (!image) {
      return jsonResponse({ success: false, error: "No image provided" }, 400);
    }
    const arrayBuffer = await image.arrayBuffer();
    const output = await env.AI.run("@cf/focalic/rembg", {
      image: [...new Uint8Array(arrayBuffer)]
    });
    if (!output || !output.image) {
      throw new Error("Failed to remove background");
    }
    const timestamp = Date.now();
    const originalName = image.name ? image.name.replace(/\.[^/.]+$/, "") : "image";
    const filename = `processed/nobg-${timestamp}-${originalName}.png`;
    await env.BUCKET.put(filename, output.image, {
      httpMetadata: { contentType: "image/png" }
    });
    const imageUrl = `https://images.manidala.com/${filename}`;
    let imageId = null;
    let spuCode = null;
    if (env.DB) {
      spuCode = `SPU_MND_PROC_${timestamp}`;
      const insertResult = await env.DB.prepare(
        `INSERT INTO images (filename, url, image_url, title, description, mime_type, spu_code, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
      ).bind(
        filename,
        imageUrl,
        imageUrl,
        `No-BG: ${originalName}`,
        "Background removed via AI",
        "image/png",
        spuCode
      ).run();
      imageId = insertResult.meta?.last_row_id;
      if (imageId) {
        spuCode = `SPU_MND_BG_${imageId}`;
        await env.DB.prepare("UPDATE images SET spu_code = ? WHERE id = ?").bind(spuCode, imageId).run();
      }
    }
    return jsonResponse({
      success: true,
      data: {
        id: imageId,
        url: imageUrl,
        filename
      }
    });
  } catch (error) {
    console.error("Remove BG error:", error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
async function batchGenerateTags(request, env) {
  console.log("\u{1F916} \u5F00\u59CB\u6279\u91CF\u751F\u6210AI\u6807\u7B7E...");
  if (!env.DB) {
    return jsonResponse({
      success: false,
      error: "D1\u6570\u636E\u5E93\u672A\u914D\u7F6E"
    }, 500);
  }
  try {
    const body = await request.json().catch(() => ({}));
    const limit = body.limit || 50;
    const skipExisting = body.skipExisting !== false;
    let query = "";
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
        message: "\u6CA1\u6709\u9700\u8981\u5904\u7406\u7684\u56FE\u7247",
        processed: 0
      });
    }
    console.log(`\u627E\u5230 ${images.length} \u5F20\u56FE\u7247\u9700\u8981\u751F\u6210\u6807\u7B7E`);
    let processed = 0;
    let failed = 0;
    const processedImages = [];
    const defaultTags = [
      { name: "mandala", category: "style" },
      { name: "healing", category: "theme" },
      { name: "art", category: "theme" },
      { name: "meditation", category: "scene" },
      { name: "relaxation", category: "emotion" },
      { name: "geometric", category: "style" },
      { name: "abstract", category: "style" },
      { name: "colorful", category: "visual" },
      { name: "peaceful", category: "emotion" },
      { name: "energy", category: "healing" }
    ];
    for (const tag of defaultTags) {
      await env.DB.prepare(
        "INSERT OR IGNORE INTO tags (name, category) VALUES (?, ?)"
      ).bind(tag.name, tag.category).run();
    }
    for (const image of images) {
      try {
        let generatedTags = [];
        if (env.AI) {
          try {
            const imageResponse = await fetch(image.url);
            const blob = await imageResponse.blob();
            const arrayBuffer = await blob.arrayBuffer();
            const imageArray = Array.from(new Uint8Array(arrayBuffer));
            const aiResult = await env.AI.run("@cf/microsoft/resnet-50", {
              image: imageArray
            });
            if (aiResult && Array.isArray(aiResult)) {
              generatedTags = aiResult.filter((item) => item.score > 0.5).slice(0, 5).map((item) => {
                let label = item.label.toLowerCase();
                label = label.replace(/^[a-z0-9]+\s+/, "");
                label = label.replace(/[^a-z0-9\s-]/g, "");
                label = label.replace(/\s+/g, "-");
                return label;
              }).filter((label) => label.length > 2);
            }
          } catch (aiError) {
            console.warn(`AI\u5904\u7406\u5931\u8D25 ${image.filename}:`, aiError);
          }
        }
        if (generatedTags.length === 0) {
          generatedTags = ["mandala", "healing", "art"];
        }
        for (const tagName of generatedTags) {
          let tag = await env.DB.prepare("SELECT id FROM tags WHERE name = ?").bind(tagName).first();
          if (!tag) {
            const result = await env.DB.prepare(
              "INSERT INTO tags (name, category) VALUES (?, ?)"
            ).bind(tagName, "ai-generated").run();
            tag = { id: result.meta.last_row_id };
          }
          await env.DB.prepare(
            "INSERT OR IGNORE INTO image_tags (image_id, tag_id) VALUES (?, ?)"
          ).bind(image.id, tag.id).run();
        }
        const enhancedTitle = image.title || `Healing Mandala ${image.id}`;
        const enhancedDescription = `Therapeutic mandala art featuring ${generatedTags.join(", ")} - Perfect for meditation and relaxation`;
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
        console.log(`\u2705 \u5904\u7406\u5B8C\u6210 ${processed}/${images.length}: ${image.filename} - ${generatedTags.length} \u6807\u7B7E`);
      } catch (error) {
        failed++;
        console.error(`\u274C \u5904\u7406\u5931\u8D25: ${image.filename}`, error);
      }
    }
    return jsonResponse({
      success: true,
      processed,
      failed,
      total: images.length,
      samples: processedImages.slice(0, 5)
    });
  } catch (error) {
    console.error("\u6279\u91CF\u751F\u6210\u6807\u7B7E\u5931\u8D25:", error);
    return jsonResponse({
      success: false,
      error: error.message
    }, 500);
  }
}
async function diagnoseR2(env) {
  console.log("\u{1F50D} \u5F00\u59CBR2\u8BCA\u65AD...");
  const diagnosis = {
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    bucket_configured: !!env.BUCKET,
    bucket_name: env.BUCKET ? "manidala-images" : null,
    db_configured: !!env.DB,
    ai_configured: !!env.AI
  };
  if (!env.BUCKET) {
    return jsonResponse({
      success: false,
      error: "R2 bucket (env.BUCKET) not configured",
      diagnosis
    }, 500);
  }
  try {
    console.log("[Diagnosis] Listing R2 objects...");
    const listed = await env.BUCKET.list({
      limit: 100,
      include: ["httpMetadata", "customMetadata"]
    });
    diagnosis.list_success = true;
    diagnosis.total_objects = listed.objects.length;
    diagnosis.truncated = listed.truncated;
    diagnosis.cursor = listed.cursor || null;
    const extensions = {};
    listed.objects.forEach((obj) => {
      const ext = obj.key.split(".").pop().toLowerCase();
      extensions[ext] = (extensions[ext] || 0) + 1;
    });
    diagnosis.file_extensions = extensions;
    const imageExtensions = ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "tiff", "tif"];
    const images = listed.objects.filter((obj) => {
      const ext = obj.key.split(".").pop().toLowerCase();
      return imageExtensions.includes(ext);
    });
    diagnosis.image_count = images.length;
    diagnosis.non_image_count = listed.objects.length - images.length;
    diagnosis.sample_objects = listed.objects.slice(0, 5).map((obj) => ({
      key: obj.key,
      size: obj.size,
      uploaded: obj.uploaded,
      contentType: obj.httpMetadata?.contentType
    }));
    diagnosis.sample_images = images.slice(0, 5).map((obj) => ({
      key: obj.key,
      url: `https://images.manidala.com/${obj.key}`,
      size: obj.size
    }));
    if (env.DB) {
      try {
        const { count } = await env.DB.prepare("SELECT COUNT(*) as count FROM images").first();
        diagnosis.db_image_count = count;
      } catch (err) {
        diagnosis.db_error = err.message;
      }
    }
    return jsonResponse({
      success: true,
      message: "R2 diagnosis complete",
      diagnosis
    });
  } catch (error) {
    diagnosis.error = error.message;
    diagnosis.error_stack = error.stack;
    return jsonResponse({
      success: false,
      error: "R2 diagnosis failed: " + error.message,
      diagnosis
    }, 500);
  }
}
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
export {
  manidala_images_default as default
};
