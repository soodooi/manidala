# 推广链接识别逻辑详解

> **版本**: 1.0 | **创建日期**: 2026-01-17 | **作者**: Kilo Code

---

## 🎯 核心问题解答

### Q1: 短链接是固定的吗？
**A**: 是的，每个创作者的推广链接是固定的，但可以生成多个不同的链接。

### Q2: 怎么识别是哪个用户（创作者）？
**A**: 通过推广码（ref code）识别，每个推广码唯一对应一个创作者。

---

## 📊 完整流程图解

### 流程 1: 创作者生成推广链接

```
┌─────────────────────────────────────────────────────────────────┐
│                  创作者生成推广链接                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  创作者 A (ID: 123)                                              │
│    ↓                                                            │
│  点击"生成推广链接"按钮                                          │
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  后端生成唯一推广码                                      │   │
│  │  • 基于创作者ID: 123                                     │   │
│  │  • 生成随机字符串: abc123                                │   │
│  │  • 组合成推广码: artist_123_abc123                       │   │
│  │  • 保存到数据库:                                         │   │
│  │    - artist_id: 123                                      │   │
│  │    - code: artist_123_abc123                             │   │
│  │    - target: /designs/456                                │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  生成两种链接:                                                   │
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  1. 完整链接（固定）                                     │   │
│  │  https://manidala.com/designs/456?ref=artist_123_abc123  │   │
│  │                                           ↑               │   │
│  │                                    唯一推广码             │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  2. 短链接（固定）                                       │   │
│  │  https://mnd.la/a/xyz789                                 │   │
│  │                      ↑                                   │   │
│  │                  短链码（映射到推广码）                   │   │
│  │                                                          │   │
│  │  数据库映射:                                             │   │
│  │  short_code: xyz789 → code: artist_123_abc123            │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  创作者获得固定的推广链接                                        │
│  • 可以重复使用                                                 │
│  • 可以分享到任何地方                                           │
│  • 永久有效（除非手动禁用）                                     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 流程 2: 用户点击推广链接

```
┌─────────────────────────────────────────────────────────────────┐
│                  用户点击推广链接                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  用户 B 在 Instagram 看到创作者 A 的推广链接                     │
│    ↓                                                            │
│  点击链接: https://manidala.com/designs/456?ref=artist_123_abc123│
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  浏览器发送请求到服务器                                  │   │
│  │  GET /designs/456?ref=artist_123_abc123                  │   │
│  │                                                          │   │
│  │  请求头包含:                                             │   │
│  │  • User-Agent: Mozilla/5.0 (iPhone...)                  │   │
│  │  • IP: 123.45.67.89                                      │   │
│  │  • Referer: https://instagram.com                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  前端 JavaScript 检测到 ?ref= 参数                       │   │
│  │                                                          │   │
│  │  1. 提取推广码: artist_123_abc123                        │   │
│  │  2. 生成访客ID:                                          │   │
│  │     • 基于 IP + User-Agent 生成哈希                      │   │
│  │     • visitor_id: v_abc123def456                         │   │
│  │  3. 设置 Cookie (30天):                                  │   │
│  │     • affiliate_ref=artist_123_abc123                    │   │
│  │     • visitor_id=v_abc123def456                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  调用后端 API 记录点击                                   │   │
│  │  POST /api/affiliate/track-click                         │   │
│  │  {                                                       │   │
│  │    "ref_code": "artist_123_abc123",                      │   │
│  │    "visitor_id": "v_abc123def456",                       │   │
│  │    "ip": "123.45.67.89",                                 │   │
│  │    "user_agent": "Mozilla/5.0...",                       │   │
│  │    "referrer": "https://instagram.com"                   │   │
│  │  }                                                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  后端处理                                                │   │
│  │                                                          │   │
│  │  1. 查找推广链接:                                        │   │
│  │     SELECT * FROM affiliate_links                        │   │
│  │     WHERE code = 'artist_123_abc123'                     │   │
│  │     → 找到: artist_id = 123                              │   │
│  │                                                          │   │
│  │  2. 保存点击记录:                                        │   │
│  │     INSERT INTO affiliate_clicks (                       │   │
│  │       link_id, artist_id, visitor_id,                    │   │
│  │       ip_address, user_agent, referrer                   │   │
│  │     )                                                    │   │
│  │                                                          │   │
│  │  3. 更新统计:                                            │   │
│  │     UPDATE affiliate_links                               │   │
│  │     SET click_count = click_count + 1                    │   │
│  │     WHERE code = 'artist_123_abc123'                     │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  用户正常浏览网站                                                │
│  • Cookie 已设置，记住了推广来源                                │
│  • 30天内购买都会归因到创作者 A                                 │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 流程 3: 用户购买商品

```
┌─────────────────────────────────────────────────────────────────┐
│                  用户购买商品（转化）                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  用户 B 在网站浏览了几天后决定购买                               │
│    ↓                                                            │
│  加入购物车 → 结算 → 支付成功                                   │
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  订单创建成功                                            │   │
│  │  Order ID: 789                                           │   │
│  │  Amount: $100                                            │   │
│  │  Customer: 用户 B                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  前端 JavaScript 检测到购买完成                          │   │
│  │                                                          │   │
│  │  1. 读取 Cookie:                                         │   │
│  │     • affiliate_ref = artist_123_abc123 ✅               │   │
│  │     • visitor_id = v_abc123def456                        │   │
│  │                                                          │   │
│  │  2. 调用转化追踪 API:                                    │   │
│  │     POST /api/affiliate/track-conversion                 │   │
│  │     {                                                    │   │
│  │       "ref_code": "artist_123_abc123",                   │   │
│  │       "visitor_id": "v_abc123def456",                    │   │
│  │       "order_id": 789,                                   │   │
│  │       "order_amount": 100                                │   │
│  │     }                                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  后端处理转化                                            │   │
│  │                                                          │   │
│  │  1. 查找推广链接:                                        │   │
│  │     SELECT * FROM affiliate_links                        │   │
│  │     WHERE code = 'artist_123_abc123'                     │   │
│  │     → 找到: artist_id = 123 ✅                           │   │
│  │                                                          │   │
│  │  2. 计算佣金:                                            │   │
│  │     commission = $100 × 5% = $5                          │   │
│  │                                                          │   │
│  │  3. 保存转化记录:                                        │   │
│  │     INSERT INTO affiliate_conversions (                  │   │
│  │       link_id, artist_id, order_id,                      │   │
│  │       order_amount, commission_amount                    │   │
│  │     ) VALUES (                                           │   │
│  │       link_id, 123, 789, 100, 5                          │   │
│  │     )                                                    │   │
│  │                                                          │   │
│  │  4. 更新创作者账户:                                      │   │
│  │     UPDATE artist_accounts                               │   │
│  │     SET available_balance = available_balance + 5        │   │
│  │     WHERE artist_id = 123                                │   │
│  │                                                          │   │
│  │  5. 创建收益记录:                                        │   │
│  │     INSERT INTO revenue_records (                        │   │
│  │       artist_id, order_id, type, amount                  │   │
│  │     ) VALUES (                                           │   │
│  │       123, 789, 'affiliate_commission', 5                │   │
│  │     )                                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│    ↓                                                            │
│  创作者 A 获得 $5 佣金 ✅                                        │
│  • 可以在后台看到统计数据                                       │
│  • 余额增加 $5                                                  │
│  • 可以申请提现                                                 │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔑 关键识别机制

### 1. 推广码（Ref Code）

```javascript
// 推广码结构
const refCode = "artist_123_abc123";
//               ↑      ↑    ↑
//               |      |    └─ 随机字符串（防重复）
//               |      └────── 创作者ID
//               └──────────── 前缀标识

// 数据库存储
{
  id: 1,
  artist_id: 123,              // 创作者ID ← 关键！
  code: "artist_123_abc123",   // 推广码（唯一）
  short_code: "xyz789",        // 短链码
  target_type: "design",
  target_id: 456,
  click_count: 100,
  conversion_count: 5
}
```

### 2. 访客ID（Visitor ID）

```javascript
// 生成访客ID（用于追踪同一用户）
async function generateVisitorId(ip, userAgent) {
  // 方法1: 基于 IP + User-Agent 的哈希
  const data = `${ip}:${userAgent}`;
  const hash = await sha256(data);
  return hash.substring(0, 16); // v_abc123def456
  
  // 方法2: 使用浏览器指纹（更准确）
  const fingerprint = await getFingerprint();
  return `v_${fingerprint}`;
}

// 用途
// 1. 识别同一用户的多次访问
// 2. 防止重复计数
// 3. 追踪转化路径
```

### 3. Cookie 存储

```javascript
// 设置 Cookie（30天有效期）
document.cookie = [
  `affiliate_ref=artist_123_abc123`,  // 推广码
  `visitor_id=v_abc123def456`,        // 访客ID
  `max-age=${30 * 24 * 60 * 60}`,    // 30天
  `path=/`,                           // 全站有效
  `SameSite=Lax`                      // 安全策略
].join('; ');

// 读取 Cookie
function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop().split(';').shift();
  }
  return null;
}

// 购买时读取
const refCode = getCookie('affiliate_ref');
// → "artist_123_abc123"
// → 查数据库 → artist_id = 123 ✅
```

---

## 📋 数据库关联关系

```sql
-- 1. 推广链接表（核心）
CREATE TABLE affiliate_links (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER,              -- 创作者ID ← 关键！
  code TEXT UNIQUE,               -- 推广码（唯一）
  short_code TEXT UNIQUE,         -- 短链码
  click_count INTEGER,
  conversion_count INTEGER
);

-- 2. 点击记录表
CREATE TABLE affiliate_clicks (
  id INTEGER PRIMARY KEY,
  link_id INTEGER,                -- 关联推广链接
  artist_id INTEGER,              -- 冗余存储，方便查询
  visitor_id TEXT,                -- 访客ID
  ip_address TEXT,
  clicked_at TEXT
);

-- 3. 转化记录表
CREATE TABLE affiliate_conversions (
  id INTEGER PRIMARY KEY,
  link_id INTEGER,                -- 关联推广链接
  artist_id INTEGER,              -- 冗余存储，方便查询
  order_id INTEGER,               -- 关联订单
  visitor_id TEXT,                -- 访客ID
  commission_amount REAL,         -- 佣金金额
  converted_at TEXT
);

-- 查询示例：找出某个订单的推广者
SELECT 
  ac.artist_id,
  ap.display_name,
  ac.commission_amount
FROM affiliate_conversions ac
JOIN artist_profiles ap ON ac.artist_id = ap.id
WHERE ac.order_id = 789;

-- 结果:
-- artist_id: 123
-- display_name: "创作者 A"
-- commission_amount: 5.00
```

---

## 🎨 实际案例演示

### 案例：创作者 Alice 推广自己的作品

```
步骤 1: Alice 生成推广链接
─────────────────────────────────────────
Alice (ID: 100) 登录创作者后台
→ 点击"生成推广链接"
→ 选择作品: "猫咪T恤" (ID: 200)

系统生成:
• 推广码: artist_100_cat2024
• 完整链接: https://manidala.com/designs/200?ref=artist_100_cat2024
• 短链接: https://mnd.la/a/cat100

数据库记录:
{
  id: 50,
  artist_id: 100,              ← Alice 的ID
  code: "artist_100_cat2024",
  short_code: "cat100",
  target_type: "design",
  target_id: 200
}


步骤 2: Bob 点击 Alice 的推广链接
─────────────────────────────────────────
Bob 在 Instagram 看到 Alice 分享的链接
→ 点击: https://mnd.la/a/cat100

浏览器:
1. 访问短链接服务
2. 重定向到: https://manidala.com/designs/200?ref=artist_100_cat2024
3. 前端 JS 检测到 ?ref= 参数
4. 生成 Bob 的访客ID: v_bob123
5. 设置 Cookie:
   • affiliate_ref=artist_100_cat2024
   • visitor_id=v_bob123

后端记录点击:
{
  link_id: 50,
  artist_id: 100,              ← Alice 的ID
  visitor_id: "v_bob123",      ← Bob 的ID
  ip_address: "1.2.3.4",
  clicked_at: "2026-01-17 10:00:00"
}


步骤 3: Bob 购买商品
─────────────────────────────────────────
3天后，Bob 决定购买
→ 加入购物车
→ 结算支付: $50

订单创建:
{
  id: 999,
  customer_name: "Bob",
  total_amount: 50,
  design_id: 200
}

前端读取 Cookie:
• affiliate_ref = "artist_100_cat2024" ✅
• visitor_id = "v_bob123"

后端处理:
1. 查找推广链接:
   code = "artist_100_cat2024"
   → artist_id = 100 ← Alice!

2. 计算佣金:
   • 作品收益: $50 × 30% = $15 (Alice 是设计师)
   • 推广佣金: $50 × 5% = $2.5 (Alice 是推广者)
   • 总收益: $15 + $2.5 = $17.5 ✅

3. 更新 Alice 账户:
   available_balance += $17.5

4. 记录转化:
   {
     link_id: 50,
     artist_id: 100,           ← Alice
     order_id: 999,
     commission_amount: 2.5,
     converted_at: "2026-01-20 15:30:00"
   }


结果: Alice 获得 $17.5
─────────────────────────────────────────
• 作品销售收益: $15
• 推广佣金: $2.5
• 总计: $17.5

Alice 在后台可以看到:
• 点击数: 1
• 转化数: 1
• 转化率: 100%
• 总佣金: $2.5
```

---

## 🔄 多个推广链接的情况

### 场景：创作者可以生成多个推广链接

```javascript
// Alice 可以为不同渠道生成不同的推广链接

// 1. Instagram 推广链接
const instagramLink = {
  code: "artist_100_ig2024",
  short_code: "ig100",
  url: "https://mnd.la/a/ig100",
  utm_source: "instagram"
};

// 2. Twitter 推广链接
const twitterLink = {
  code: "artist_100_tw2024",
  short_code: "tw100",
  url: "https://mnd.la/a/tw100",
  utm_source: "twitter"
};

// 3. 小红书推广链接
const xiaohongshuLink = {
  code: "artist_100_xhs2024",
  short_code: "xhs100",
  url: "https://mnd.la/a/xhs100",
  utm_source: "xiaohongshu"
};

// 所有链接都指向同一个创作者（Alice, ID: 100）
// 但可以分别统计不同渠道的效果

// 查询 Alice 的所有推广链接
SELECT * FROM affiliate_links WHERE artist_id = 100;

// 结果:
// code                  | short_code | click_count | conversion_count
// artist_100_ig2024     | ig100      | 500         | 25
// artist_100_tw2024     | tw100      | 300         | 15
// artist_100_xhs2024    | xhs100     | 800         | 40

// Alice 可以看到:
// Instagram 转化率: 25/500 = 5%
// Twitter 转化率: 15/300 = 5%
// 小红书 转化率: 40/800 = 5%
```

---

## ✅ 总结

### 核心识别逻辑

```
推广链接 → 推广码 → 创作者ID
   ↓
https://mnd.la/a/xyz789
   ↓
重定向到: https://manidala.com/designs/456?ref=artist_123_abc123
                                                  ↑
                                            推广码（唯一）
   ↓
查数据库: SELECT artist_id FROM affiliate_links WHERE code = 'artist_123_abc123'
   ↓
找到: artist_id = 123 ← 这就是推广者！
   ↓
设置 Cookie: affiliate_ref=artist_123_abc123
   ↓
30天内购买 → 读取 Cookie → 找到推广者 → 计算佣金 → 更新账户
```

### 关键点

1. **推广码是固定的** ✅
   - 每个推广链接对应一个唯一的推广码
   - 推广码永久有效（除非手动禁用）
   - 可以重复使用

2. **通过推广码识别创作者** ✅
   - 推广码 → 数据库查询 → 创作者ID
   - 一对一映射关系
   - 查询速度快（有索引）

3. **Cookie 记住推广来源** ✅
   - 30天有效期
   - 即使用户关闭浏览器也能记住
   - 购买时读取 Cookie 确定归因

4. **支持多个推广链接** ✅
   - 同一创作者可以生成多个推广链接
   - 用于不同渠道的效果追踪
   - 所有链接都指向同一个创作者

这就是整个推广链接系统的识别逻辑！简单、可靠、易于追踪。