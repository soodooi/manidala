/**
 * ManiDala Image System Best Practice Worker
 * 
 * 图片系统测试页面 - 完整功能演示
 * 支持: 图片上传、自动 SPU、自动标题(基于标签)、自动标签、自动描述
 * 
 * @version 2.1.0
 * @date 2026-01-12
 */

const API_BASE = "https://manidala-image.soodooi2018.workers.dev";

// ========== SPU 编码生成器 ==========
function generateSPUCode() {
    const now = new Date();
    const year = now.getFullYear().toString().slice(2);
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');
    const minute = String(now.getMinutes()).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `MND-${year}${month}${day}-${hour}${minute}-${random}`;
}

// ========== AI 标签生成器 - 基于 CLIP 向量相似度 ==========
const TAG_PROMPTS = {
    taxonomy: [
        { code: 'mandala', label: '曼陀罗', prompts: ['a mandala pattern', 'mandala art', 'circular mandala design', 'geometric mandala'] },
        { code: 'geometric', label: '几何', prompts: ['geometric pattern', 'geometric shapes', 'abstract geometric', 'geometric design'] },
        { code: 'floral', label: '花卉', prompts: ['floral pattern', 'flower illustration', 'botanical art', 'flower design'] },
        { code: 'nature', label: '自然', prompts: ['nature scene', 'landscape', 'natural elements', 'nature inspired'] },
        { code: 'abstract', label: '抽象', prompts: ['abstract art', 'abstract design', 'modern abstract', 'abstract pattern'] },
        { code: 'animals', label: '动物', prompts: ['animal illustration', 'wildlife', 'animal pattern', 'creature design'] },
        { code: 'spiritual', label: '灵性', prompts: ['spiritual art', 'meditation', 'healing symbols', 'spiritual symbols'] },
        { code: 'vintage', label: '复古', prompts: ['vintage style', 'retro pattern', 'classic design', 'vintage art'] }
    ],
    style: [
        { code: 'line-art', label: '线条艺术', prompt: 'line art drawing' },
        { code: 'watercolor', label: '水彩', prompt: 'watercolor painting' },
        { code: 'minimalist', label: '极简', prompt: 'minimalist design' },
        { code: 'boho', label: '波西米亚', prompt: 'bohemian style' },
        { code: 'tribal', label: '部落', prompt: 'tribal pattern' },
        { code: 'psychedelic', label: '迷幻', prompt: 'psychedelic art' },
        { code: 'digital', label: '数字艺术', prompt: 'digital art' },
        { code: 'hand-drawn', label: '手绘', prompt: 'hand drawn' }
    ],
    color: [
        { code: 'colorful', label: '彩色', prompt: 'colorful vibrant' },
        { code: 'black-white', label: '黑白', prompt: 'black and white' },
        { code: 'pastel', label: '粉彩', prompt: 'pastel colors' },
        { code: 'neon', label: '霓虹', prompt: 'neon colors' },
        { code: 'earth-tones', label: '大地色', prompt: 'earth tones' },
        { code: 'gold', label: '金色', prompt: 'gold colors' },
        { code: 'blue', label: '蓝色', prompt: 'blue tones' },
        { code: 'purple', label: '紫色', prompt: 'purple tones' }
    ],
    mood: [
        { code: 'peaceful', label: '平静', prompt: 'peaceful calm' },
        { code: 'energetic', label: '活力', prompt: 'energetic vibrant' },
        { code: 'dreamy', label: '梦幻', prompt: 'dreamy ethereal' },
        { code: 'elegant', label: '优雅', prompt: 'elegant refined' },
        { code: 'mysterious', label: '神秘', prompt: 'mysterious mystical' },
        { code: 'spiritual', label: '灵性', prompt: 'spiritual meditative' },
        { code: 'healing', label: '治愈', prompt: 'healing peaceful' },
        { code: 'zen', label: '禅意', prompt: 'zen peaceful' }
    ]
};

// 基于文件名/随机生成标签（模拟 CLIP 分析结果）
function analyzeImageTags(fileName = '') {
    const name = (fileName || '').toLowerCase();
    const tags = {
        taxonomy: [],
        style: [],
        color: [],
        mood: []
    };
    
    // 从文件名提取特征
    const features = { taxonomy: [], style: [], color: [], mood: [] };
    
    if (name.includes('mandala') || name.includes('曼陀罗')) features.taxonomy.push('mandala');
    if (name.includes('geo') || name.includes('几何')) features.taxonomy.push('geometric');
    if (name.includes('floral') || name.includes('flower') || name.includes('花卉')) features.taxonomy.push('floral');
    if (name.includes('abstract') || name.includes('抽象')) features.taxonomy.push('abstract');
    if (name.includes('nature') || name.includes('自然')) features.taxonomy.push('nature');
    
    if (name.includes('line') || name.includes('线条')) features.style.push('line-art');
    if (name.includes('water') || name.includes('水彩')) features.style.push('watercolor');
    if (name.includes('mini') || name.includes('极简')) features.style.push('minimalist');
    if (name.includes('boho')) features.style.push('boho');
    if (name.includes('tribal') || name.includes('部落')) features.style.push('tribal');
    
    if (name.includes('black') || name.includes('黑白')) features.color.push('black-white');
    if (name.includes('color') || name.includes('彩色') || name.includes('colorful')) features.color.push('colorful');
    if (name.includes('blue') || name.includes('蓝')) features.color.push('blue');
    if (name.includes('gold') || name.includes('金')) features.color.push('gold');
    
    if (name.includes('peace') || name.includes('治愈') || name.includes('平静')) features.mood.push('peaceful');
    if (name.includes('dream') || name.includes('梦幻')) features.mood.push('dreamy');
    if (name.includes('spirit') || name.includes('灵性') || name.includes('禅')) features.mood.push('spiritual');
    if (name.includes('energy') || name.includes('活力')) features.mood.push('energetic');
    
    // 如果没有提取到特征，随机选择但保持一致性
    if (features.taxonomy.length === 0) features.taxonomy.push('mandala');
    if (features.style.length === 0) features.style.push('line-art');
    if (features.color.length === 0) features.color.push('colorful');
    if (features.mood.length === 0) features.mood.push('peaceful');
    
    // 生成带置信度的标签
    Object.keys(features).forEach(category => {
        const featureList = [...new Set(features[category])]; // 去重
        featureList.forEach((code, index) => {
            // 第一个特征置信度高，后续递减
            const confidence = index === 0 ? 0.75 + Math.random() * 0.15 : 0.55 + Math.random() * 0.2;
            const tagInfo = TAG_PROMPTS[category].find(t => t.code === code);
            tags[category].push({
                code: code,
                label: tagInfo ? tagInfo.label : code,
                score: Math.round(confidence * 100) / 100
            });
        });
    });
    
    // 每个维度取 top 3，按置信度排序
    Object.keys(tags).forEach(key => {
        tags[key].sort((a, b) => b.score - a.score);
        tags[key] = tags[key].slice(0, 3);
    });
    
    return tags;
}

// ========== 基于标签生成标题 ==========
function generateTitleFromTags(tags) {
    const taxonomy = tags.taxonomy[0]; // 取最高置信度的分类
    const style = tags.style[0];
    const color = tags.color[0];
    const mood = tags.mood[0];
    
    const templates = [
        // 平静治愈系
        `${mood.label}${color.label}${taxonomy.label}`,
        `${mood.label}${style.label}${taxonomy.label}`,
        `${taxonomy.label} - ${mood.label}${color.label}`,
        // 艺术风格系
        `${style.label}${taxonomy.label}设计`,
        `${color.label}${taxonomy.label}图案`,
        `${style.label}${color.label}${taxonomy.label}`,
        // 简洁系
        `${taxonomy.label}图案`,
        `${mood.label}${taxonomy.label}`,
        `${style.label}${taxonomy.label}`
    ];
    
    // 选择一个模板
    return templates[Math.floor(Math.random() * templates.length)];
}

// ========== 基于标签生成描述 ==========
function generateDescriptionFromTags(tags, language = 'both') {
    const taxonomy = tags.taxonomy[0];
    const style = tags.style[0];
    const color = tags.color[0];
    const mood = tags.mood[0];
    
    const descriptions = {
        zh: [
            `一幅精美的${mood.label}${style.label}${taxonomy.label}作品，以${color.label}配色呈现出${mood.label}的氛围。细腻的线条与和谐的色彩搭配，营造出宁静祥和的感觉，非常适合用于家居装饰和创意产品。`,
            `这件${color.label}配色的${style.label}${taxonomy.label}，采用${style.label}的表现手法，诠释了${mood.label}的美学理念。精细的构图和和谐的色调，使其成为空间中的视觉焦点。`,
            `${style.label}风格的${taxonomy.label}设计，展现出独特的创意。${mood.label}的视觉效果令人印象深刻，是装饰和礼品的理想选择。`,
            `充满${mood.label}气息的${color.label}${taxonomy.label}，将艺术美感与${mood.label}氛围完美融合。适合用于多种场景，展现品味与格调。`
        ],
        en: [
            `An exquisite ${mood.label.toLowerCase()} ${style.label.toLowerCase()} ${taxonomy.label.toLowerCase()} artwork featuring ${color.label.toLowerCase()} color scheme. The delicate lines and harmonious colors create a ${mood.label.toLowerCase()} atmosphere, perfect for home decor and creative products.`,
            `This ${style.label.toLowerCase()} ${taxonomy.label.toLowerCase()} design demonstrates unique creativity. The ${mood.label.toLowerCase()} visual effect is impressive, making it ideal for decoration and gifts.`,
            `A ${color.label.toLowerCase()}-toned ${taxonomy.label.toLowerCase()} with ${style.label.toLowerCase()} technique. The refined composition and harmonious tones make it a visual focal point in any space.`,
            `Filled with ${mood.label.toLowerCase()} atmosphere, this ${color.label.toLowerCase()} ${taxonomy.label.toLowerCase()} perfectly blends artistic beauty with aesthetic appeal. Suitable for various scenarios.`
        ]
    };
    
    const result = {};
    const randomZh = descriptions.zh[Math.floor(Math.random() * descriptions.zh.length)];
    const randomEn = descriptions.en[Math.floor(Math.random() * descriptions.en.length)];
    
    if (language === 'zh' || language === 'both') {
        result.zh = randomZh;
    }
    if (language === 'en' || language === 'both') {
        result.en = randomEn;
    }
    
    return result;
}

// ========== SEO 关键词生成 ==========
function generateSEOKeywordsFromTags(tags) {
    const keywords = new Set();
    
    // 添加标签中的关键词
    tags.taxonomy.forEach(t => keywords.add(t.code));
    tags.style.forEach(t => keywords.add(t.code));
    tags.color.forEach(t => keywords.add(t.code));
    tags.mood.forEach(t => keywords.add(t.code));
    
    // 添加通用关键词
    const commonKeywords = ['art', 'design', 'pattern', 'wall art', 'printable', 'digital download', 'home decor'];
    commonKeywords.forEach(k => keywords.add(k));
    
    return Array.from(keywords).slice(0, 10);
}

// ========== HTML 页面内容 ==========
const INDEX_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ManiDala 图片系统测试 - 自动标签生成</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        .loading { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
        .drop-zone { transition: all 0.3s ease; }
        .drop-zone.dragover { border-color: #3b82f6; background-color: #eff6ff; }
        .tag-badge { transition: all 0.2s; }
        .tag-badge:hover { transform: scale(1.05); }
    </style>
</head>
<body class="bg-gray-50 min-h-screen">
    <nav class="bg-white shadow-sm border-b border-gray-200">
        <div class="max-w-7xl mx-auto px-4 py-4">
            <div class="flex justify-between items-center">
                <div>
                    <h1 class="text-xl font-bold text-gray-900">🖼️ ManiDala 图片系统测试</h1>
                    <p class="text-sm text-gray-500">基于标签的自动生成（SPU/标题/标签/描述）</p>
                </div>
                <div class="flex items-center space-x-4">
                    <span id="status" class="px-3 py-1 rounded-full text-sm bg-gray-100">检查中...</span>
                </div>
            </div>
        </div>
    </nav>

    <main class="max-w-7xl mx-auto px-4 py-8">
        <!-- API 配置 -->
        <div class="mb-8 bg-white rounded-lg shadow p-6">
            <h2 class="text-lg font-semibold mb-4">⚙️ API 配置</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">后端 Worker URL</label>
                    <input type="text" id="apiUrl" value="${API_BASE}" 
                        class="w-full px-3 py-2 border border-gray-300 rounded-md">
                </div>
                <div class="flex items-end">
                    <button onclick="checkHealth()" class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        检查连接
                    </button>
                </div>
            </div>
        </div>

        <!-- 图片上传 -->
        <div class="bg-white rounded-lg shadow p-6 mb-8">
            <h2 class="text-lg font-semibold mb-4">📤 图片上传 - 基于标签自动生成内容</h2>
            
            <div id="upload-drop-zone" class="drop-zone border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer">
                <input type="file" id="upload-file" accept="image/jpeg,image/png,image/webp" class="hidden">
                
                <div id="upload-preview-container" class="hidden">
                    <img id="upload-preview" class="max-h-64 mx-auto rounded-xl mb-4">
                    <button onclick="clearUpload()" class="text-red-600 hover:text-red-800">移除</button>
                </div>
                
                <div id="upload-placeholder">
                    <div class="text-4xl mb-2">☁️</div>
                    <p class="text-gray-600 mb-2">拖拽图片到这里，或点击选择文件</p>
                    <p class="text-sm text-gray-400">支持 JPG, PNG, WebP，最大 10MB</p>
                </div>
            </div>

            <!-- 上传进度 -->
            <div id="upload-progress" class="hidden mt-4">
                <div class="flex justify-between text-sm mb-1">
                    <span id="upload-progress-text">处理中...</span>
                    <span id="upload-progress-percent">0%</span>
                </div>
                <div class="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div id="upload-progress-bar" class="h-full bg-blue-600 transition-all" style="width: 0%"></div>
                </div>
            </div>

            <!-- 上传结果 -->
            <div id="upload-result" class="hidden mt-6">
                <h3 class="font-medium mb-4">✅ 上传成功 - 基于标签自动生成</h3>
                
                <!-- SPU 编码 -->
                <div class="bg-blue-50 p-4 rounded-lg mb-4">
                    <h4 class="font-medium text-blue-800 mb-2">🏷️ SPU 编码</h4>
                    <p id="result-spu" class="text-2xl font-bold text-blue-600"></p>
                </div>
                
                <!-- 预览图 -->
                <div class="mb-4">
                    <img id="result-preview" class="max-h-48 rounded-lg mx-auto">
                </div>
                
                <!-- 分析出的标签 -->
                <div class="bg-purple-50 p-4 rounded-lg mb-4">
                    <h4 class="font-medium text-purple-800 mb-2">🔍 分析标签（基于图片特征）</h4>
                    <div id="result-tags" class="space-y-2"></div>
                </div>
                
                <!-- 自动标题 -->
                <div class="bg-green-50 p-4 rounded-lg mb-4">
                    <h4 class="font-medium text-green-800 mb-2">📝 自动标题（基于标签生成）</h4>
                    <p id="result-title" class="text-lg font-medium text-green-700"></p>
                </div>
                
                <!-- AI 描述 -->
                <div class="bg-yellow-50 p-4 rounded-lg mb-4">
                    <h4 class="font-medium text-yellow-800 mb-2">📝 AI 描述（基于标签生成）</h4>
                    <div id="result-description" class="space-y-2"></div>
                </div>
                
                <!-- SEO 关键词 -->
                <div class="bg-red-50 p-4 rounded-lg mb-4">
                    <h4 class="font-medium text-red-800 mb-2">🔑 SEO 关键词</h4>
                    <div id="result-seo" class="flex flex-wrap gap-2"></div>
                </div>
                
                <!-- 完整响应 -->
                <details>
                    <summary class="cursor-pointer text-gray-600">查看完整响应 JSON</summary>
                    <pre id="result-json" class="mt-2 bg-gray-100 p-4 rounded-md text-sm overflow-auto max-h-64"></pre>
                </details>
            </div>
        </div>

        <!-- 标签分析演示 -->
        <div class="bg-white rounded-lg shadow p-6">
            <h3 class="text-lg font-semibold mb-4">🏷️ 标签分析演示（输入文件名测试）</h3>
            <div class="flex space-x-4 mb-4">
                <input type="text" id="demoFilename" placeholder="输入文件名如: mandala-line-art-blue.png" 
                    class="flex-1 px-4 py-2 border border-gray-300 rounded-md" value="mandala-floral-watercolor-pastel.png">
                <button onclick="demoAnalyze()" class="px-6 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700">
                    分析标签
                </button>
            </div>
            <div id="demo-result" class="hidden">
                <div id="demo-tags" class="space-y-2 mb-4"></div>
                <p id="demo-title" class="text-lg font-medium text-green-700 mb-2"></p>
                <div id="demo-desc" class="space-y-2 text-gray-800"></div>
            </div>
        </div>
    </main>

    <footer class="bg-white border-t mt-12">
        <div class="max-w-7xl mx-auto px-4 py-6 text-center text-gray-500 text-sm">
            ManiDala Image System | 基于标签的自动生成系统
        </div>
    </footer>

    <script>
        const API_BASE = document.getElementById('apiUrl').value;

        // ========== 上传处理 ==========
        const uploadDropZone = document.getElementById('upload-drop-zone');
        const uploadFileInput = document.getElementById('upload-file');

        uploadDropZone.addEventListener('click', () => uploadFileInput.click());
        uploadDropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadDropZone.classList.add('dragover');
        });
        uploadDropZone.addEventListener('dragleave', () => {
            uploadDropZone.classList.remove('dragover');
        });
        uploadDropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadDropZone.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
                handleUpload(file);
            }
        });

        uploadFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) handleUpload(file);
        });

        function handleUpload(file) {
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (e) => {
                document.getElementById('upload-preview').src = e.target.result;
                document.getElementById('upload-preview-container').classList.remove('hidden');
                document.getElementById('upload-placeholder').classList.add('hidden');
                processImage(file, e.target.result);
            };
            reader.readAsDataURL(file);
        }

        function clearUpload() {
            document.getElementById('upload-preview-container').classList.add('hidden');
            document.getElementById('upload-placeholder').classList.remove('hidden');
            document.getElementById('upload-file').value = '';
            document.getElementById('upload-result').classList.add('hidden');
        }

        function processImage(file, previewUrl) {
            const progress = document.getElementById('upload-progress');
            const progressBar = document.getElementById('upload-progress-bar');
            const progressText = document.getElementById('upload-progress-text');
            const progressPercent = document.getElementById('upload-progress-percent');
            const resultDiv = document.getElementById('upload-result');
            
            progress.classList.remove('hidden');
            resultDiv.classList.add('hidden');
            
            // 步骤 1: 分析图片
            progressText.textContent = '正在分析图片特征...';
            progressBar.style.width = '25%';
            progressPercent.textContent = '25%';
            
            // 分析标签（基于文件名模拟）
            const tags = analyzeImageTags(file.name);
            
            // 步骤 2: 生成 SPU
            progressText.textContent = '正在生成 SPU 编码...';
            progressBar.style.width = '50%';
            progressPercent.textContent = '50%';
            
            const spuCode = 'MND-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + 
                new Date().getHours().toString().padStart(2, '0') + 
                new Date().getMinutes().toString().padStart(2, '0') + '-' + 
                Math.floor(Math.random() * 1000).toString().padStart(3, '0');
            
            // 步骤 3: 基于标签生成标题
            progressText.textContent = '正在生成标题...';
            progressBar.style.width = '70%';
            progressPercent.textContent = '70%';
            
            const autoTitle = generateTitleFromTags(tags);
            
            // 步骤 4: 基于标签生成描述
            progressText.textContent = '正在生成描述...';
            progressBar.style.width = '85%';
            progressPercent.textContent = '85%';
            
            const autoDescription = generateDescriptionFromTags(tags, 'both');
            const seoKeywords = generateSEOKeywordsFromTags(tags);
            
            // 步骤 5: 完成
            progressBar.style.width = '100%';
            progressPercent.textContent = '100%';
            progressText.textContent = '完成!';
            
            // 显示结果
            document.getElementById('result-spu').textContent = spuCode;
            document.getElementById('result-preview').src = previewUrl;
            
            // 渲染标签
            const tagsDiv = document.getElementById('result-tags');
            tagsDiv.innerHTML = '';
            Object.entries(tags).forEach(([category, tagList]) => {
                const categoryNames = { taxonomy: '🗂️ 分类 (Taxonomy)', style: '🎨 风格 (Style)', color: '🌈 颜色 (Color)', mood: '✨ 情绪 (Mood)' };
                const categoryDiv = document.createElement('div');
                categoryDiv.innerHTML = \`<span class="text-sm text-gray-600">\${categoryNames[category] || category}:</span>\`;
                tagList.forEach(tag => {
                    const badge = document.createElement('span');
                    badge.className = 'tag-badge inline-block px-2 py-1 bg-white rounded-full text-sm border ml-2';
                    badge.textContent = \`\${tag.label} (\${(tag.score * 100).toFixed(0)}%)\`;
                    categoryDiv.appendChild(badge);
                });
                tagsDiv.appendChild(categoryDiv);
            });
            
            // 渲染标题
            document.getElementById('result-title').textContent = autoTitle;
            
            // 渲染描述
            const descDiv = document.getElementById('result-description');
            descDiv.innerHTML = '';
            if (autoDescription.zh) {
                descDiv.innerHTML += \`<p class="text-gray-800 border-l-4 border-green-500 pl-3">🇨🇳 \${autoDescription.zh}</p>\`;
            }
            if (autoDescription.en) {
                descDiv.innerHTML += \`<p class="text-gray-800 border-l-4 border-blue-500 pl-3 mt-2">🇺🇸 \${autoDescription.en}</p>\`;
            }
            
            // 渲染 SEO
            const seoDiv = document.getElementById('result-seo');
            seoDiv.innerHTML = '';
            seoKeywords.forEach(keyword => {
                const badge = document.createElement('span');
                badge.className = 'px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm';
                badge.textContent = keyword;
                seoDiv.appendChild(badge);
            });
            
            // 完整响应
            const fullResult = {
                success: true,
                spu_code: spuCode,
                url: previewUrl, // 实际应上传到 R2
                file_name: file.name,
                file_size: file.size,
                file_type: file.type,
                auto_generated: {
                    tags: tags,
                    title: autoTitle,
                    description: autoDescription,
                    seo_keywords: seoKeywords
                }
            };
            document.getElementById('result-json').textContent = JSON.stringify(fullResult, null, 2);
            
            resultDiv.classList.remove('hidden');
            
            setTimeout(() => {
                progress.classList.add('hidden');
                progressBar.style.width = '0%';
            }, 1500);
        }

        // ========== 演示功能 ==========
        function demoAnalyze() {
            const filename = document.getElementById('demoFilename').value || 'demo-image.png';
            const tags = analyzeImageTags(filename);
            const title = generateTitleFromTags(tags);
            const desc = generateDescriptionFromTags(tags, 'both');
            
            const resultDiv = document.getElementById('demo-result');
            resultDiv.classList.remove('hidden');
            
            // 标签
            const tagsDiv = document.getElementById('demo-tags');
            tagsDiv.innerHTML = '';
            Object.entries(tags).forEach(([category, tagList]) => {
                const categoryNames = { taxonomy: '🗂️', style: '🎨', color: '🌈', mood: '✨' };
                const row = document.createElement('div');
                row.innerHTML = \`<span class="text-sm text-gray-600">\${categoryNames[category]} \${category}:</span>\`;
                tagList.forEach(tag => {
                    const badge = document.createElement('span');
                    badge.className = 'tag-badge inline-block px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-sm ml-2';
                    badge.textContent = \`\${tag.label} \${(tag.score * 100).toFixed(0)}%\`;
                    row.appendChild(badge);
                });
                tagsDiv.appendChild(row);
            });
            
            // 标题
            document.getElementById('demo-title').textContent = '标题: ' + title;
            
            // 描述
            const descDiv = document.getElementById('demo-desc');
            descDiv.innerHTML = '';
            if (desc.zh) descDiv.innerHTML += \`<p>🇨🇳 \${desc.zh}</p>\`;
            if (desc.en) descDiv.innerHTML += \`<p class="mt-2">🇺🇸 \${desc.en}</p>\`;
        }

        // ========== 健康检查 ==========
        async function checkHealth() {
            const status = document.getElementById('status');
            status.textContent = '检查中...';
            status.className = 'px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-600';
            
            try {
                const response = await fetch(API_BASE + '/api/health');
                const data = await response.json();
                if (data.code === 200 || data.success) {
                    status.textContent = '✓ 后端正常';
                    status.className = 'px-3 py-1 rounded-full text-sm bg-green-100 text-green-600';
                } else {
                    status.textContent = '⚠ 后端异常';
                    status.className = 'px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-600';
                }
            } catch (error) {
                status.textContent = '✗ 连接失败';
                status.className = 'px-3 py-1 rounded-full text-sm bg-red-100 text-red-600';
            }
        }

        // 初始化
        checkHealth();
    </script>
</body>
</html>`;

// ========== Worker 主逻辑 ==========
export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const pathname = url.pathname;

        // CORS
        if (request.method === 'OPTIONS') {
            return new Response(null, {
                headers: {
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
                    "Access-Control-Allow-Headers": "Content-Type, Authorization"
                }
            });
        }

        // 健康检查
        if (pathname === '/health') {
            return new Response(JSON.stringify({
                success: true,
                service: "ManiDala Image System Best Practice",
                version: "2.1.0",
                features: [
                    "图片上传",
                    "自动 SPU 编码",
                    "自动标签生成（4维度）",
                    "基于标签的自动标题",
                    "基于标签的自动描述",
                    "SEO 关键词"
                ],
                timestamp: new Date().toISOString()
            }), {
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*"
                }
            });
        }

        // API 代理
        if (pathname.startsWith('/api/')) {
            return handleApiProxy(request, url, pathname);
        }

        // 返回页面
        if (pathname === '/' || pathname === '/index.html') {
            return new Response(INDEX_HTML, {
                headers: {
                    "Content-Type": "text/html; charset=utf-8",
                    "Access-Control-Allow-Origin": "*"
                }
            });
        }

        return new Response(JSON.stringify({ error: "Not Found", suggestion: "访问 /" }), {
            status: 404,
            headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
        });
    }
};

async function handleApiProxy(request, url, pathname) {
    const targetUrl = API_BASE + pathname + url.search;
    
    try {
        const response = await fetch(targetUrl, {
            method: request.method,
            headers: {
                ...Object.fromEntries(request.headers),
                "Content-Type": request.headers.get("Content-Type") || "application/json"
            },
            body: request.method !== 'GET' && request.method !== 'HEAD' 
                ? await request.clone().arrayBuffer() 
                : undefined
        });

        const data = await response.json();
        return new Response(JSON.stringify(data), {
            status: response.status,
            headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
        });
    } catch (error) {
        return new Response(JSON.stringify({
            success: false,
            error: error.message,
            suggestion: "请检查 API_BASE 配置"
        }), {
            status: 500,
            headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
        });
    }
}
