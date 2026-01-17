// ManiDala Image System Initialization Script
// Uses real tags from src/data/tags.js (5000+ tags)

import { ART_TAGS, getAllArtTags, getTagStats } from './src/data/tags.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Generate D1 schema SQL
 */
function generateSchemaSQL() {
  return `
-- ManiDala Image System Schema
-- Generated: ${new Date().toISOString()}

-- ============================================
-- Images Table
-- ============================================
CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  spu_code TEXT UNIQUE NOT NULL,
  title TEXT,
  artist_id TEXT DEFAULT 'anonymous',
  url_original TEXT,
  url_thumb TEXT,
  url_small TEXT,
  url_medium TEXT,
  file_size INTEGER,
  width INTEGER,
  height INTEGER,
  vector_id TEXT,
  ai_tags TEXT,
  ai_description TEXT,
  ai_status TEXT DEFAULT 'pending',
  status TEXT DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_images_spu_code ON images(spu_code);
CREATE INDEX IF NOT EXISTS idx_images_artist ON images(artist_id);
CREATE INDEX IF NOT EXISTS idx_images_status ON images(status);
CREATE INDEX IF NOT EXISTS idx_images_created ON images(created_at DESC);

-- ============================================
-- Tags Table
-- ============================================
CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  name_normalized TEXT NOT NULL UNIQUE,
  name_pinyin TEXT,
  tag_type TEXT DEFAULT 'custom',
  category TEXT,
  usage_count INTEGER DEFAULT 0,
  hot_score REAL DEFAULT 0,
  trending_score REAL DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name_normalized);
CREATE INDEX IF NOT EXISTS idx_tags_category ON tags(category);
CREATE INDEX IF NOT EXISTS idx_tags_hot ON tags(hot_score DESC);
CREATE INDEX IF NOT EXISTS idx_tags_type ON tags(tag_type);

-- ============================================
-- Image-Tags Relation Table
-- ============================================
CREATE TABLE IF NOT EXISTS image_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  image_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  source TEXT DEFAULT 'ai',
  confidence REAL DEFAULT 1.0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(image_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_image_tags_image ON image_tags(image_id);
CREATE INDEX IF NOT EXISTS idx_image_tags_tag ON image_tags(tag_id);
`;
}

/**
 * Generate seed data from ART_TAGS
 */
function generateSeedSQL() {
  const allTags = getAllArtTags();
  const batchSize = 500;
  const values = [];
  
  for (const tag of allTags) {
    const normalized = tag.name.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();
    const pinyin = tag.name_pinyin || '';
    const usageCount = Math.floor(Math.random() * 100) + 10;
    const hotScore = Math.random() * 100;
    
    values.push(
      `('${tag.name.replace(/'/g, "''")}', '${normalized}', '${pinyin}', '${tag.type}', '${tag.category}', ${usageCount}, ${hotScore.toFixed(2)})`
    );
  }

  return `
-- Seed Tags from ART_TAGS (${allTags.length} tags)
-- Category mapping: ${JSON.stringify(getTagStats(), null, 2)}

INSERT OR IGNORE INTO tags (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score)
VALUES ${values.join(',\n')};
`;
}

/**
 * Generate Vectorize schema
 */
function generateVectorizeSchema() {
  return `
-- Vectorize Index Configuration
-- Create index in Cloudflare Dashboard

/*
Name: manidala-tags
Dimensions: 512
Metric: cosine

Metadata schema:
- name: tag_name (string)
- name: category (string)  
- name: tag_type (string)
- name: normalized_name (string)
*/
`;
}

/**
 * Generate wrangler.toml Vectorize config
 */
function generateWranglerVectorize() {
  return `
[[vectorize]]
binding = "VECTORIZE"
index_name = "manidala-tags"
`;
}

/**
 * Main initialization
 */
async function main() {
  console.log('ManiDala Image System Initialization\n');
  console.log('====================================\n');

  const stats = getTagStats();
  console.log('Tag Statistics:');
  Object.entries(stats).forEach(([key, value]) => {
    if (key !== 'total') {
      console.log(`  ${key}: ${value} tags`);
    }
  });
  console.log(`  Total: ${stats.total} tags\n`);

  // Generate files
  const outputDir = path.join(__dirname, 'init-output');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
  }

  // Schema only (seed done via API to avoid duplicates)
  const schemaSQL = generateSchemaSQL();
  fs.writeFileSync(path.join(outputDir, 'schema.sql'), schemaSQL);
  fs.writeFileSync(path.join(outputDir, 'vectorize-schema.txt'), generateVectorizeSchema());

  console.log('Generated files:');
  console.log('  - init-output/schema.sql (Database tables)');
  console.log('  - init-output/vectorize-schema.txt (Vectorize index config)\n');

  console.log('Quick Start:');
  console.log('------------\n');
  
  console.log('1. Create D1 database:');
  console.log('   npx wrangler d1 create manidala-db\n');
  
  console.log('2. Update wrangler.toml with DB config, then apply schema:');
  console.log('   npx wrangler d1 execute manidala-db --file=init-output/schema.sql --remote\n');
  
  console.log('3. Create Vectorize index (via Dashboard):');
  console.log('   - Name: manidala-tags');
  console.log('   - Dimensions: 512');
  console.log('   - Metric: cosine\n');
  
  console.log('4. Deploy worker:');
  console.log('   npx wrangler deploy\n');
  
  console.log('5. Seed tags via API:');
  console.log('   curl -X POST https://your-worker.dev/api/tags/seed \\\n     -H "Content-Type: application/json" \\\n     -d \'{"limit": 1000}\'\n');
  
  console.log('6. Vectorize tags (optional - for semantic search):');
  console.log('   curl -X POST https://your-worker.dev/api/tags/reindex\n');
}

main().catch(console.error);
