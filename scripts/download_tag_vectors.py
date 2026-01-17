#!/usr/bin/env python3
"""
ManiDala 标签向量数据下载脚本

功能：
1. 从 Hugging Face 下载预训练 CLIP 向量
2. 筛选艺术/绘画相关标签
3. 存入数据库

使用方式：
    python scripts/download_tag_vectors.py --limit 10000
"""

import os
import sys
import json
import argparse
import sqlite3
from pathlib import Path

# 添加项目根目录到路径
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

# 尝试导入必要的库
try:
    from datasets import load_dataset
    HAS_DATASETS = True
except ImportError:
    HAS_DATASETS = False
    print("⚠️  未安装 datasets 库，请运行: pip install datasets")

try:
    import numpy as np
    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False
    print("⚠️  未安装 numpy 库，请运行: pip install numpy")


# ============ 配置 ============

# 艺术/设计相关关键词（用于筛选标签）
ART_KEYWORDS = [
    # 风格
    'watercolor', 'oil painting', 'acrylic', 'ink', 'pastel', 'digital art',
    'line art', 'minimalist', 'abstract', 'hand drawn', 'flat design',
    'vintage', 'bohemian', 'modern', 'impressionist', 'surreal',
    'geometric', 'floral', 'botanical', 'calligraphy', 'sketch',
    
    # 主题
    'mandala', 'nature', 'landscape', 'portrait', 'still life',
    'animal', 'bird', 'butterfly', 'flower', 'tree', 'ocean',
    'moon', 'star', 'sunset', 'forest', 'mountain', 'garden',
    
    # 颜色
    'blue', 'pink', 'purple', 'green', 'gold', 'rainbow', 'gradient',
    'pastel', 'neon', 'black and white', 'monochrome', 'vibrant',
    
    # 情绪/氛围
    'peaceful', 'dreamy', 'calm', 'meditation', 'zen', 'healing',
    'spiritual', 'romantic', 'mysterious', 'energetic', 'serene',
    
    # 中文
    '水彩', '油画', '水墨', '彩铅', '极简', '手绘', '抽象',
    '曼陀罗', '几何', '植物', '花卉', '星空', '治愈', '梦幻', '禅意',
    
    # 用途
    'wall art', 'printable', 'home decor', 'gift', 'textile',
    'pattern', 'design', 'illustration', 'artwork', 'deco',
]

# 排除关键词（排除非艺术类）
EXCLUDE_KEYWORDS = [
    'adult', 'nsfw', 'porn', 'sex', 'violence', 'gore', 'blood',
    'weapon', 'gun', 'military', 'war', 'politics', 'religion',
    'news', 'sports', 'food', 'recipe', 'technology', 'gadget',
    'car', 'vehicle', 'sport', 'fitness', 'workout',
]


def load_clip_vectors_from_huggingface(limit=10000):
    """
    从 Hugging Face 加载 CLIP 向量数据
    
    数据集：laion/clip-vit-b-32-vectors
    包含：图文对 + CLIP 文本向量
    """
    if not HAS_DATASETS:
        print("❌ 需要安装 datasets 库")
        return []
    
    print(f"📥 从 Hugging Face 加载 CLIP 向量数据...")
    print(f"   限制: {limit} 条")
    
    try:
        # 加载数据集
        ds = load_dataset("laion/clip-vit-b-32-vectors", split="train")
        
        # 筛选有文本标签的数据
        vectors = []
        count = 0
        
        for item in ds:
            if len(vectors) >= limit:
                break
            
            # 获取文本和向量
            text = item.get('text', '')
            caption = item.get('caption', '')
            embedding = item.get('embedding', None)
            
            # 优先使用 caption
            query_text = caption or text
            if not query_text or not embedding:
                continue
            
            # 筛选艺术相关标签
            if is_art_related(query_text):
                vectors.append({
                    'text': query_text,
                    'embedding': embedding
                })
                count += 1
                
                if count % 100 == 0:
                    print(f"   已加载: {count}/{limit}")
        
        print(f"✅ 成功加载 {len(vectors)} 条艺术相关向量")
        return vectors
        
    except Exception as e:
        print(f"❌ 加载失败: {e}")
        return []


def load_clip_vectors_local(csv_path=None, limit=10000):
    """
    从本地 CSV 文件加载 CLIP 向量
    
    格式：text,embedding
    embedding 为 JSON 数组格式
    """
    if csv_path is None:
        csv_path = project_root / "data" / "clip_vectors.csv"
    
    if not csv_path.exists():
        print(f"❌ 文件不存在: {csv_path}")
        return []
    
    print(f"📂 从本地文件加载向量数据: {csv_path}")
    
    vectors = []
    count = 0
    
    with open(csv_path, 'r', encoding='utf-8') as f:
        for line in f:
            if len(vectors) >= limit:
                break
            
            try:
                parts = line.strip().split(',', 1)
                if len(parts) != 2:
                    continue
                
                text = parts[0].strip()
                embedding_str = parts[1].strip()
                embedding = json.loads(embedding_str)
                
                if is_art_related(text):
                    vectors.append({
                        'text': text,
                        'embedding': embedding
                    })
                    count += 1
                    
            except Exception as e:
                continue
    
    print(f"✅ 成功加载 {len(vectors)} 条艺术相关向量")
    return vectors


def is_art_related(text):
    """
    判断文本是否与艺术相关
    """
    text_lower = text.lower()
    
    # 检查是否包含排除关键词
    for keyword in EXCLUDE_KEYWORDS:
        if keyword in text_lower:
            return False
    
    # 检查是否包含艺术关键词
    match_count = 0
    for keyword in ART_KEYWORDS:
        if keyword.lower() in text_lower:
            match_count += 1
    
    # 至少匹配 1 个艺术关键词
    return match_count >= 1


def normalize_embedding(embedding):
    """
    归一化向量（L2 归一化）
    """
    if not HAS_NUMPY:
        return embedding
    
    arr = np.array(embedding)
    norm = np.linalg.norm(arr)
    if norm > 0:
        arr = arr / norm
    return arr.tolist()


def save_to_database(vectors, db_path=None):
    """
    将向量数据保存到数据库
    """
    if db_path is None:
        db_path = project_root / "data" / "tags.db"
    
    # 确保目录存在
    db_path.parent.mkdir(parents=True, exist_ok=True)
    
    print(f"💾 保存到数据库: {db_path}")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # 创建表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS tag_vectors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT UNIQUE NOT NULL,
            embedding TEXT NOT NULL,
            category TEXT,
            is_processed INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 插入数据
    inserted = 0
    skipped = 0
    
    for item in vectors:
        text = item['text'][:200]  # 限制长度
        embedding = json.dumps(item['embedding'])
        category = guess_category(text)
        
        try:
            cursor.execute('''
                INSERT OR IGNORE INTO tag_vectors (text, embedding, category)
                VALUES (?, ?, ?)
            ''', (text, embedding, category))
            
            if cursor.rowcount > 0:
                inserted += 1
            else:
                skipped += 1
                
        except Exception as e:
            skipped += 1
            continue
    
    conn.commit()
    conn.close()
    
    print(f"✅ 插入: {inserted}, 跳过: {skipped}")
    return inserted


def guess_category(text):
    """
    根据文本猜测分类
    """
    text_lower = text.lower()
    
    categories = {
        'style': ['watercolor', 'oil painting', 'acrylic', 'ink', 'pastel', 'digital art', 'line art', 'minimalist', 'abstract', 'hand drawn', 'flat design', 'vintage', 'modern'],
        'theme': ['mandala', 'nature', 'landscape', 'portrait', 'animal', 'flower', 'bird', 'ocean', 'moon', 'forest', 'geometric', 'floral'],
        'color': ['blue', 'pink', 'purple', 'green', 'gold', 'rainbow', 'gradient', 'pastel', 'neon', 'black', 'white'],
        'mood': ['peaceful', 'dreamy', 'calm', 'meditation', 'zen', 'healing', 'spiritual', 'romantic', 'mysterious'],
    }
    
    for cat, keywords in categories.items():
        for keyword in keywords:
            if keyword in text_lower:
                return cat
    
    return 'general'


def export_for_vectorize(limit=1000):
    """
    导出数据用于上传到 Vectorize
    """
    db_path = project_root / "data" / "tags.db"
    
    if not db_path.exists():
        print("❌ 数据库文件不存在")
        return
    
    print(f"📤 导出数据用于 Vectorize...")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT text, embedding FROM tag_vectors
        WHERE is_processed = 0
        LIMIT ?
    ''', [limit])
    
    rows = cursor.fetchall()
    
    output = []
    for text, embedding_str in rows:
        embedding = json.loads(embedding_str)
        output.append({
            'id': f"tag_{hash(text) % 1000000}",
            'values': embedding,
            'metadata': {
                'text': text[:100],
                'category': guess_category(text)
    
    conn            }
        })
.close()
    
    # 保存为 JSONL 格式（适合 Vectorize 导入）
    output_path = project_root / "data" / "vectors_export.jsonl"
    with open(output_path, 'w', encoding='utf-8') as f:
        for item in output:
            f.write(json.dumps(item) + '\n')
    
    print(f"✅ 导出 {len(output)} 条向量到: {output_path}")
    return output_path


def main():
    parser = argparse.ArgumentParser(description='下载和管理 CLIP 标签向量')
    parser.add_argument('--source', choices=['huggingface', 'local', 'demo'], default='demo',
                        help='数据源: huggingface, local, 或 demo (默认)')
    parser.add_argument('--limit', type=int, default=10000,
                        help='加载数量限制')
    parser.add_argument('--export', action='store_true',
                        help='导出用于 Vectorize')
    parser.add_argument('--local-file', type=str,
                        help='本地文件路径')
    
    args = parser.parse_args()
    
    print("=" * 50)
    print("ManiDala 标签向量下载工具")
    print("=" * 50)
    
    vectors = []
    
    if args.source == 'huggingface':
        if HAS_DATASETS:
            vectors = load_clip_vectors_from_huggingface(args.limit)
        else:
            print("❌ datasets 库未安装，使用 demo 模式")
            args.source = 'demo'
    
    if args.source == 'local':
        vectors = load_clip_vectors_local(args.local_file, args.limit)
    
    if args.source == 'demo':
        # 使用内置的演示数据
        print("📝 使用内置演示数据...")
        vectors = generate_demo_vectors(args.limit)
    
    if vectors:
        # 保存到数据库
        save_to_database(vectors)
        
        # 导出用于 Vectorize
        if args.export:
            export_for_vectorize(min(args.limit, 1000))
    
    print("\n" + "=" * 50)
    print("完成！")
    print("=" * 50)


def generate_demo_vectors(count=100):
    """
    生成演示向量数据
    """
    print(f"🎨 生成 {count} 条演示向量...")
    
    # 艺术相关标签列表
    demo_texts = [
        "watercolor mandala pattern art",
        "oil painting landscape nature",
        "digital art abstract design",
        "minimalist geometric pattern",
        "floral botanical illustration",
        "zen meditation mandala",
        "pastel color palette dreamy",
        "line art sketch hand drawn",
        "bohemian style decorative",
        "vintage art deco pattern",
        "ocean waves sunset",
        "forest mountains nature",
        "butterfly floral design",
        "moon stars celestial",
        "healing spiritual art",
        "romantic floral bouquet",
        "peaceful nature scene",
        "colorful abstract composition",
        "black and white minimalist",
        "gold accent luxury design",
        "水彩曼陀罗艺术",
        "油画风格风景",
        "极简几何图案",
        "梦幻紫色渐变",
        "治愈系植物",
        "禅意冥想",
    ]
    
    vectors = []
    import random
    random.seed(42)
    
    for i in range(count):
        text = demo_texts[i % len(demo_texts)]
        # 生成随机向量（演示用）
        embedding = [random.gauss(0, 1) for _ in range(512)]
        # 归一化
        norm = sum(x*x for x in embedding) ** 0.5
        embedding = [x/norm for x in embedding]
        
        vectors.append({
            'text': text,
            'embedding': embedding
        })
    
    print(f"✅ 生成 {len(vectors)} 条演示向量")
    return vectors


if __name__ == '__main__':
    main()
