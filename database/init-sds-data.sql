-- SDS 产品数据初始化脚本
-- Database: manidala-db (ID: 9aa23fdd-5100-413d-94d7-448c709e5abc)
-- 执行方式: npx wrangler d1 execute manidala-db --file=init-sds-data.sql --remote
-- 日期: 2026-01-12

-- ============================================
-- 1. 初始化 SDS API 配置
-- ============================================
INSERT INTO sds_config (app_id, app_secret, merchant_no, api_base, status, created_at, updated_at)
VALUES (
  'd6397q2ctpqz4k8eqdp8d8y48uo0dmxn',
  '', -- 请通过 Cloudflare Secrets 配置: npx wrangler secret put SDS_APP_SECRET
  'Pandagooo',
  'https://merchantapi.sdspod.com',
  'active',
  datetime('now'),
  datetime('now')
);

-- ============================================
-- 2. 添加默认地区价格配置
-- ============================================
INSERT INTO config (key, value, category, updated_at)
VALUES 
  ('region_pricing_US', '{"multiplier": 1.0, "name": "美国", "flag": "🇺🇸"}', 'pricing', datetime('now')),
  ('region_pricing_UK', '{"multiplier": 0.9, "name": "英国", "flag": "🇬🇧"}', 'pricing', datetime('now')),
  ('region_pricing_EU', '{"multiplier": 0.95, "name": "欧洲", "flag": "🇪🇺"}', 'pricing', datetime('now')),
  ('region_pricing_AU', '{"multiplier": 1.1, "name": "澳大利亚", "flag": "🇦🇺"}', 'pricing', datetime('now')),
  ('region_pricing_CA', '{"multiplier": 0.95, "name": "加拿大", "flag": "🇨🇦"}', 'pricing', datetime('now')),
  ('region_pricing_JP', '{"multiplier": 0.85, "name": "日本", "flag": "🇯🇵"}', 'pricing', datetime('now'));

-- ============================================
-- 3. 添加默认运费配置
-- ============================================
INSERT INTO config (key, value, category, updated_at)
VALUES 
  ('shipping_fee_default', '4.99', 'pricing', datetime('now')),
  ('shipping_fee_free_threshold', '50.00', 'pricing', datetime('now'));

-- ============================================
-- 4. 添加价格系数配置
-- ============================================
INSERT INTO config (key, value, category, updated_at)
VALUES 
  ('price_multiplier_retail', '1.5', 'pricing', datetime('now')),  -- 建议零售价 = 成本价 * 1.5
  ('price_multiplier_profit', '0.3', 'pricing', datetime('now')); -- 利润率 30%

-- ============================================
-- 5. 添加默认分类
-- ============================================
INSERT INTO collections (name, description, cover_image, status, created_at)
VALUES 
  ('T恤', 'T恤类产品合集', NULL, 1, datetime('now')),
  ('卫衣', '卫衣类产品合集', NULL, 1, datetime('now')),
  ('杯子', '杯子类产品合集', NULL, 1, datetime('now')),
  ('手机壳', '手机壳类产品合集', NULL, 1, datetime('now')),
  ('海报', '海报类产品合集', NULL, 1, datetime('now')),
  ('帆布袋', '帆布袋类产品合集', NULL, 1, datetime('now'));

-- ============================================
-- 6. 示例产品数据（用于测试）
-- ============================================
-- 注意：实际产品应该通过 SDS API 同步获取

INSERT INTO products (
  factory_code,
  product_id,
  product_type,
  handle,
  title,
  title_en,
  description,
  price,
  compare_at_price,
  currency,
  category,
  category_id,
  thumbnail,
  main_image,
  images,
  features,
  variants,
  print_areas,
  templates,
  materials,
  weight,
  dimensions,
  status,
  sales_count,
  created_at,
  updated_at
) VALUES 
(
  'sds',
  '202758',
  'pod',
  'mandala-spirit-t-shirt',
  '曼陀罗精神T恤',
  'Mandala Spirit T-Shirt',
  '高品质纯棉T恤，采用曼陀罗精神设计理念，适合日常穿着。',
  25.00,
  35.00,
  'USD',
  'T恤',
  1001,
  'https://via.placeholder.com/300x300',
  'https://via.placeholder.com/600x600',
  '["https://via.placeholder.com/600x600", "https://via.placeholder.com/600x600"]',
  '[{"name": "尺码", "values": ["S", "M", "L", "XL"]}, {"name": "颜色", "values": ["白色", "黑色", "灰色"]}]',
  '[{"id": "202758001", "name": "S码", "price": 25.00}, {"id": "202758002", "name": "M码", "price": 25.00}, {"id": "202758003", "name": "L码", "price": 25.00}, {"id": "202758004", "name": "XL码", "price": 27.00}]',
  '[{"name": "正面", "width": 300, "height": 400, "dpi": 300}]',
  NULL,
  '纯棉',
  0.2,
  '{"length": 70, "width": 50, "height": 1}',
  'active',
  0,
  datetime('now'),
  datetime('now')
),
(
  'sds',
  '202759',
  'pod',
  'mandala-hoodie',
  '曼陀罗精神卫衣',
  'Mandala Spirit Hoodie',
  '舒适保暖的连帽卫衣，经典曼陀罗图案设计。',
  45.00,
  55.00,
  'USD',
  '卫衣',
  1002,
  'https://via.placeholder.com/300x300',
  'https://via.placeholder.com/600x600',
  '["https://via.placeholder.com/600x600"]',
  '[{"name": "尺码", "values": ["S", "M", "L", "XL", "XXL"]}]',
  '[{"id": "202759001", "name": "S码", "price": 45.00}, {"id": "202759002", "name": "M码", "price": 45.00}, {"id": "202759003", "name": "L码", "price": 45.00}]',
  '[{"name": "正面", "width": 350, "height": 400, "dpi": 300}]',
  NULL,
  '加绒棉',
  0.5,
  '{"length": 75, "width": 60, "height": 5}',
  'active',
  0,
  datetime('now'),
  datetime('now')
),
(
  'sds',
  '202760',
  'pod',
  'mandala-mug',
  '曼陀罗马克杯',
  'Mandala Mug',
  '高品质陶瓷马克杯，曼陀罗图案环绕杯身。',
  15.00,
  19.99,
  'USD',
  '杯子',
  1003,
  'https://via.placeholder.com/300x300',
  'https://via.placeholder.com/600x600',
  '["https://via.placeholder.com/600x600"]',
  NULL,
  '[{"id": "202760001", "name": "标准版", "price": 15.00}]',
  '[{"name": "环绕", "width": 500, "height": 150, "dpi": 300}]',
  NULL,
  '陶瓷',
  0.4,
  '{"height": 10, "diameter": 8}',
  'active',
  0,
  datetime('now'),
  datetime('now')
);

-- ============================================
-- 7. 创建视图：产品价格汇总
-- ============================================
CREATE VIEW IF NOT EXISTS v_product_pricing AS
SELECT 
  p.id,
  p.product_id,
  p.title,
  p.title_en,
  p.category,
  p.price as base_price,
  p.compare_at_price as retail_price,
  p.currency,
  p.weight,
  p.status,
  (p.price * 1.5) as suggested_retail_price,
  CASE 
    WHEN p.price <= 0 THEN NULL
    ELSE ROUND((p.price * 1.5 - p.price) / (p.price * 1.5) * 100, 1)
  END as profit_margin_percent,
  p.sales_count,
  p.created_at
FROM products p
WHERE p.factory_code = 'sds';

-- ============================================
-- 8. 创建视图：地区价格
-- ============================================
CREATE VIEW IF NOT EXISTS v_product_region_prices AS
SELECT 
  p.id,
  p.product_id,
  p.title,
  p.category,
  p.price as base_usd,
  ROUND(p.price * 1.0, 2) as price_US,
  ROUND(p.price * 0.9, 2) as price_UK,
  ROUND(p.price * 0.95, 2) as price_EU,
  ROUND(p.price * 1.1, 2) as price_AU,
  ROUND(p.price * 0.95, 2) as price_CA,
  ROUND(p.price * 0.85, 2) as price_JP,
  4.99 as shipping_fee
FROM products p
WHERE p.factory_code = 'sds' AND p.price > 0;

-- ============================================
-- 9. 创建索引优化查询
-- ============================================
CREATE INDEX IF NOT EXISTS idx_products_category_status ON products(category, status);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);
CREATE INDEX IF NOT EXISTS idx_products_created ON products(created_at DESC);

SELECT '✅ 数据初始化完成！';
SELECT '📊 请执行以下命令配置 SDS API:';
SELECT '   npx wrangler secret put SDS_APP_SECRET';
SELECT '';
SELECT '📊 执行同步命令获取最新产品:';
SELECT '   curl https://manidala-best-practice.soodooi2018.workers.dev/api/sync-sds';