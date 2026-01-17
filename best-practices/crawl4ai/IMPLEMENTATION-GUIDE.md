# 艺术品爬虫实施指南

## 📋 实施步骤

### 第一阶段：基础设施搭建 ✅

- [x] 项目结构创建
- [x] 数据规范文档
- [x] 配置文件设置
- [x] 图片处理工具

### 第二阶段：核心功能开发

#### 1. 更新数据库结构

```bash
cd art-crawler
python -c "from database import Database; import asyncio; asyncio.run(Database().init())"
```

需要更新 `database.py` 以支持新的数据结构（参考 DATA-SPECIFICATION.md）

#### 2. 实现图片处理流程

```python
# 在 crawlers/art_crawler.py 中集成 ImageProcessor
from utils.image_processor import ImageProcessor

processor = ImageProcessor(config)
variants = processor.generate_all_variants(image)
```

#### 3. 实现 R2 存储

```python
# 创建 utils/r2_storage.py
class R2Storage:
    async def upload_image(self, image_data, path, metadata):
        # 上传到 Cloudflare R2
        pass
```

#### 4. 更新爬虫逻辑

在 `crawlers/art_crawler.py` 中：
- 提取完整的艺术品元数据
- 生成 SPU
- 处理多尺寸图片
- 提取色彩调色板
- 生成 AI 元数据

### 第三阶段：API 开发

#### 1. 更新 FastAPI 应用

在 `app.py` 中添加新的 API 端点：

```python
@app.get("/api/artworks")
async def get_artworks(
    page: int = 1,
    limit: int = 20,
    style: Optional[str] = None,
    artist: Optional[str] = None
):
    # 返回艺术品列表
    pass

@app.get("/api/artworks/{spu}")
async def get_artwork_detail(spu: str):
    # 返回艺术品详情
    pass

@app.post("/api/ai/create")
async def create_ai_artwork(request: AICreateRequest):
    # AI 创作接口
    pass
```

#### 2. 更新前端模板

在 `templates/` 中：
- 更新 gallery.html 显示色彩调色板
- 添加 POD 打印选项
- 显示 AI 创作建议

### 第四阶段：测试与优化

#### 1. 单元测试

```bash
# 创建 tests/ 目录
mkdir tests
```

测试内容：
- 图片处理功能
- SPU 生成
- 色彩提取
- 数据验证

#### 2. 集成测试

- 完整爬取流程
- API 端点测试
- 图片上传到 R2

#### 3. 性能优化

- 并发爬取
- 图片处理缓存
- 数据库索引优化

### 第五阶段：部署

#### 1. 本地测试

```bash
python main.py init
python main.py crawl
python main.py serve
```

#### 2. Railway 部署

```bash
railway login
railway init
railway up
```

#### 3. 配置环境变量

在 Railway 中设置：
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`

---

## 🔧 开发任务清单

### 高优先级

- [ ] 更新 `database.py` 支持新数据结构
- [ ] 集成 `ImageProcessor` 到爬虫
- [ ] 实现 R2 存储功能
- [ ] 更新 `art_crawler.py` 提取完整元数据
- [ ] 添加 SPU 生成逻辑

### 中优先级

- [ ] 实现色彩调色板提取
- [ ] 添加 AI 元数据生成
- [ ] 更新 API 端点
- [ ] 优化前端展示
- [ ] 添加 POD 元数据

### 低优先级

- [ ] 编写单元测试
- [ ] 性能优化
- [ ] 文档完善
- [ ] 监控和日志

---

## 📝 代码示例

### 完整的爬取流程

```python
async def crawl_artwork(url: str):
    """完整的艺术品爬取流程"""
    
    # 1. 爬取页面
    result = await crawler.arun(url)
    
    # 2. 提取基础信息
    artwork_data = {
        'artist': extract_artist(result),
        'title': extract_title(result),
        'description': extract_description(result),
        'year': extract_year(result),
        'style': extract_style(result),
        'medium': extract_medium(result),
        'copyright_status': extract_copyright(result),
        'source_url': url
    }
    
    # 3. 生成 SPU
    processor = ImageProcessor()
    artwork_data['spu'] = processor.generate_spu(
        artwork_data['artist'],
        artwork_data['title']
    )
    
    # 4. 下载原始图片
    image_url = extract_image_url(result)
    image = await download_image(image_url)
    
    # 5. 生成图片变体
    variants = processor.generate_all_variants(image)
    
    # 6. 上传到 R2
    r2 = R2Storage()
    images = {}
    
    for variant_type, variant_data in variants.items():
        if 'data' in variant_data:
            url = await r2.upload_image(
                variant_data['data'],
                f"{variant_type}/{artwork_data['spu']}.{variant_data['format']}",
                variant_data
            )
            images[variant_type] = {
                'url': url,
                **{k: v for k, v in variant_data.items() if k != 'data'}
            }
    
    artwork_data['images'] = images
    artwork_data['color_palette'] = variants['color_palette']
    
    # 7. 生成 AI 元数据
    artwork_data['ai_metadata'] = generate_ai_metadata(artwork_data)
    
    # 8. 生成 POD 元数据
    artwork_data['pod_metadata'] = generate_pod_metadata(artwork_data)
    
    # 9. 验证数据
    if not validate_artwork_data(artwork_data):
        raise ValueError("Invalid artwork data")
    
    # 10. 存储到数据库
    await db.insert_artwork(artwork_data)
    
    return artwork_data
```

---

## 🎯 下一步行动

1. **立即开始**: 更新 `database.py` 添加新字段
2. **今天完成**: 集成 `ImageProcessor` 到爬虫
3. **本周完成**: 实现 R2 存储和完整爬取流程
4. **下周完成**: API 开发和前端更新
5. **两周内**: 测试和部署

---

## 📚 参考文档

- [DATA-SPECIFICATION.md](DATA-SPECIFICATION.md) - 完整数据规范
- [config.yaml](art-crawler/config.yaml) - 配置文件
- [image_processor.py](art-crawler/utils/image_processor.py) - 图片处理工具

---

**维护者**: Manidala 开发团队  
**最后更新**: 2026-01-17
