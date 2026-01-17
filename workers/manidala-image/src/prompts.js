/**
提示 * 艺术专业词库
 * 包含流派、艺术家、时期等艺术专业术语的 CLIP 提示词
 */

// 艺术流派（50个核心流派）
const ART_MOVEMENTS = {
  // 东方艺术
  'chinese-painting': { zh: '中国画', en: 'Chinese painting, traditional ink wash painting', prompts: ['traditional Chinese ink painting', 'gongbi painting', 'xieyi style'] },
  'shui-mo-hua': { zh: '水墨画', en: 'Ink wash painting', prompts: ['ink wash painting', 'shuimo art', 'water and ink landscape'] },
  'gong-bi': { zh: '工笔', en: 'Meticulous brush painting', prompts: ['gongbi meticulous style', 'fine brush technique', 'detailed Chinese painting'] },
  'xie-yi': { zh: '写意', en: 'Freehand brush painting', prompts: ['xieyi freehand style', 'bold brushwork', 'expressive Chinese painting'] },
  'landscape': { zh: '山水画', en: 'Landscape painting', prompts: ['Chinese landscape painting', 'shan shui mountain water', 'mountain and river scene'] },
  'flower-bird': { zh: '花鸟画', en: 'Flower and bird painting', prompts: ['flower and bird painting', 'birds and flowers', 'botanical Chinese art'] },
  'figure-painting': { zh: '人物画', en: 'Figure painting', prompts: ['figure painting', 'human figure art', 'portrait Chinese painting'] },
  
  // 日本艺术
  'ukiyo-e': { zh: '浮世绘', en: 'Ukiyo-e woodblock print', prompts: ['ukiyo-e Japanese print', 'floating world art', 'traditional Japanese woodblock'] },
  'sumi-e': { zh: '水墨画(日)', en: 'Sumi-e ink painting', prompts: ['sumi-e Japanese ink', 'zen brush painting', 'minimalist ink art'] },
  
  // 西方古典
  'renaissance': { zh: '文艺复兴', en: 'Renaissance art', prompts: ['Renaissance painting', 'classical Renaissance', '15th 16th century European art'] },
  'baroque': { zh: '巴洛克', en: 'Baroque art', prompts: ['Baroque painting', 'dramatic Baroque', '17th century European art'] },
  'rococo': { zh: '洛可可', en: 'Rococo art', prompts: ['Rococo painting', 'elegant ornate', '18th century French art'] },
  'impressionism': { zh: '印象派', en: 'Impressionism', prompts: ['Impressionist painting', ' Monet style', 'light and color impression'] },
  'post-impressionism': { zh: '后印象派', en: 'Post-Impressionism', prompts: ['Post-Impressionist', 'Van Gogh Gauguin style', 'synthetic divisionism'] },
  'expressionism': { zh: '表现主义', en: 'Expressionism', prompts: ['Expressionist painting', 'emotional expression', 'Kandinsky Munch style'] },
  'fauvism': { zh: '野兽派', en: 'Fauvism', prompts: ['Fauvist painting', 'wild beasts color', 'Matisse Derain style'] },
  'cubism': { zh: '立体主义', en: 'Cubism', prompts: ['Cubist painting', 'Picasso Braque style', 'geometric fragmentation'] },
  'surrealism': { zh: '超现实主义', en: 'Surrealism', prompts: ['Surrealist painting', 'Dali Magritte style', 'dreamlike irrational'] },
  'dada': { zh: '达达主义', en: 'Dadaism', prompts: ['Dada art', 'anti-art movement', 'nonsense absurd'] },
  'abstract-expressionism': { zh: '抽象表现主义', en: 'Abstract Expressionism', prompts: ['Abstract Expressionist', 'Pollock Rothko style', 'action painting color field'] },
  'pop-art': { zh: '波普艺术', en: 'Pop Art', prompts: ['Pop Art painting', 'Warhol Lichtenstein', 'popular culture imagery'] },
  'minimalism': { zh: '极简主义', en: 'Minimalism', prompts: ['Minimalist painting', 'simple geometric', 'reduction essence'] },
  'conceptual-art': { zh: '概念艺术', en: 'Conceptual Art', prompts: ['Conceptual art', 'idea based', 'philosophical art'] },
  
  // 现代艺术
  'art-nouveau': { zh: '新艺术', en: 'Art Nouveau', prompts: ['Art Nouveau', 'Jugendstil Secession', 'organic flowing lines'] },
  'art-deco': { zh: '装饰艺术', en: 'Art Deco', prompts: ['Art Deco', 'geometric deco', '1920s decorative'] },
  'de-stijl': { zh: '风格派', en: 'De Stijl', prompts: ['De Stijl', 'Mondrian composition', 'primary colors black white'] },
  'bauhaus': { zh: '包豪斯', en: 'Bauhaus', prompts: ['Bauhaus design', 'Kandinsky school', 'functional modern'] },
  
  // 当代艺术
  'contemporary': { zh: '当代艺术', en: 'Contemporary Art', prompts: ['contemporary art', '21st century art', 'modern artistic'] },
  'digital-art': { zh: '数字艺术', en: 'Digital Art', prompts: ['digital artwork', 'computer generated', 'virtual art'] },
  'nft-art': { zh: 'NFT艺术', en: 'NFT Art', prompts: ['NFT digital art', 'crypto art', 'blockchain artwork'] },
  
  // 民族艺术
  'tibetan': { zh: '藏传佛教艺术', en: 'Tibetan Buddhist Art', prompts: ['Tibetan thangka', 'Buddhist mandala', 'spiritual Himalayan art'] },
  'indian': { zh: '印度艺术', en: 'Indian Art', prompts: ['Indian painting', 'Mughal miniature', 'Ayurvedic colors'] },
  'african': { zh: '非洲艺术', en: 'African Art', prompts: ['African tribal art', 'mask sculpture', 'traditional African'] },
  'oceanic': { zh: '大洋洲艺术', en: 'Oceanic Art', prompts: ['Pacific Island art', 'Polynesian Maori', 'tribal ocean'] },
  'islamic': { zh: '伊斯兰艺术', en: 'Islamic Art', prompts: ['Islamic geometric art', 'Arabic calligraphy', 'Moorish pattern'] },
  
  // 其他风格
  'mandala': { zh: '曼陀罗', en: 'Mandala art', prompts: ['mandala pattern', 'sacred circle', 'meditation design'] },
  'geometric': { zh: '几何抽象', en: 'Geometric Abstraction', prompts: ['geometric abstraction', 'Malevich Suprematism', 'pure geometric form'] },
  'abstract': { zh: '抽象艺术', en: 'Abstract Art', prompts: ['abstract painting', 'non-representational', 'modern abstraction'] },
  'psychedelic': { zh: '迷幻艺术', en: 'Psychedelic Art', prompts: ['psychedelic art', 'trippy visual', 'acid art kaleidoscope'] },
  'tribal-art': { zh: '部落艺术', en: 'Tribal Art', prompts: ['tribal art', 'primitive indigenous', 'ethnic pattern'] },
  'vintage': { zh: '复古', en: 'Vintage Art', prompts: ['vintage illustration', 'retro style', 'nostalgic antique'] },
  'retro': { zh: '复古风', en: 'Retro Style', prompts: ['retro design', 'mid-century modern', '50s 60s style'] },
  'illustration': { zh: '插画', en: 'Illustration', prompts: ['illustration art', 'editorial illustration', 'narrative image'] },
  'vector-art': { zh: '矢量艺术', en: 'Vector Art', prompts: ['vector illustration', 'flat design art', 'clean lines graphic'] },
  'pixel-art': { zh: '像素艺术', en: 'Pixel Art', prompts: ['pixel art', '8-bit style', 'retro gaming'] },
  'graffiti': { zh: '涂鸦', en: 'Graffiti Art', prompts: ['graffiti street art', 'urban mural', 'spray paint art'] },
  'street-art': { zh: '街头艺术', en: 'Street Art', prompts: ['street art', 'urban mural', 'Banksy style'] }
};

// 艺术时期
const ART_PERIODS = {
  'ancient': { zh: '古代', start: -3000, end: 500, prompts: ['ancient art', 'classical antiquity', 'Greek Roman art'] },
  'medieval': { zh: '中世纪', start: 500, end: 1400, prompts: ['medieval art', 'Gothic Romanesque', 'religious medieval'] },
  'renaissance-period': { zh: '文艺复兴时期', start: 1400, end: 1600, prompts: ['Renaissance period', 'High Renaissance', 'Italian Renaissance'] },
  'baroque-period': { zh: '巴洛克时期', start: 1600, end: 1750, prompts: ['Baroque period', 'Baroque era', '17th century art'] },
  'romanticism': { zh: '浪漫主义时期', start: 1780, end: 1850, prompts: ['Romanticism', 'Romantic period', '19th century Romantic'] },
  'modern-period': { zh: '现代时期', start: 1860, end: 1970, prompts: ['Modern art period', '19th 20th century', 'modernist art'] },
  'contemporary-period': { zh: '当代时期', start: 1970, end: 2024, prompts: ['contemporary period', '21st century', 'modern era art'] },
  'traditional': { zh: '传统', start: 0, end: 1900, prompts: ['traditional art', 'classical style', 'heritage art'] },
  'contemporary-era': { zh: '当代', start: 2000, end: 2024, prompts: ['contemporary art', 'current era', '21st century'] }
};

// 构图类型
const COMPOSITION_TYPES = {
  'central': { zh: '中心构图', prompts: ['central composition', 'symmetrical center', 'focal point middle'] },
  'rule-of-thirds': { zh: '三分法构图', prompts: ['rule of thirds', 'thirds composition', 'balanced placement'] },
  'diagonal': { zh: '对角线构图', prompts: ['diagonal composition', 'diagonal lines', 'dynamic movement'] },
  'symmetrical': { zh: '对称构图', prompts: ['symmetrical composition', 'mirror image', 'balanced symmetry'] },
  'asymmetrical': { zh: '不对称构图', prompts: ['asymmetrical composition', 'unbalanced design', 'dynamic tension'] },
  'frame': { zh: '框架构图', prompts: ['frame composition', 'window framing', 'foreground framing'] },
  'golden-ratio': { zh: '黄金分割', prompts: ['golden ratio composition', 'golden spiral', 'divine proportion'] },
  'layered': { zh: '层次构图', prompts: ['layered composition', 'depth layers', 'foreground middle background'] },
  'radial': { zh: '放射状构图', prompts: ['radial composition', 'radiating lines', 'center outward'] },
  'fill': { zh: '满版构图', prompts: ['full frame composition', 'edge to edge', 'no negative space'] }
};

// 色彩特点
const COLOR_CHARACTERISTICS = {
  'vibrant': { zh: '鲜艳', prompts: ['vibrant colors', 'saturated bright', 'bold chromatic'] },
  'muted': { zh: '柔和', prompts: ['muted colors', 'soft pastel', 'low saturation'] },
  'monochrome': { zh: '单色', prompts: ['monochrome', 'single color', 'tonal variation'] },
  'duotone': { zh: '双色', prompts: ['two tone', 'dual color', 'limited palette'] },
  'complementary': { zh: '互补色', prompts: ['complementary colors', 'opposite hues', 'contrast colors'] },
  'analogous': { zh: '类似色', prompts: ['analogous colors', 'adjacent hues', 'harmonious colors'] },
  'triadic': { zh: '三色', prompts: ['triadic colors', 'three point palette', 'balanced triad'] },
  'high-contrast': { zh: '高对比', prompts: ['high contrast', 'strong value difference', 'dramatic lighting'] },
  'low-contrast': { zh: '低对比', prompts: ['low contrast', 'subtle values', 'soft gentle'] },
  'warm': { zh: '暖色调', prompts: ['warm colors', 'red orange yellow', 'cozy inviting'] },
  'cool': { zh: '冷色调', prompts: ['cool colors', 'blue green purple', 'calm serene'] },
  'earthy': { zh: '大地色', prompts: ['earth tones', 'browns greens', 'natural organic'] },
  'metallic': { zh: '金属色', prompts: ['metallic colors', 'gold silver bronze', 'shiny metallic'] },
  'neon': { zh: '霓虹色', prompts: ['neon colors', 'electric bright', 'glow effect'] },
  'gradient': { zh: '渐变色', prompts: ['gradient colors', 'color transition', 'ombré effect'] },
  'grayscale': { zh: '灰度', prompts: ['grayscale', 'black white gray', 'achromatic'] },
  'sepia': { zh: '褐色/怀旧', prompts: ['sepia tone', 'aged vintage', 'brown antique'] }
};

// 情感表达
const EMOTIONAL_EXPRESSIONS = {
  'peaceful': { zh: '平静', prompts: ['peaceful serene', 'calm tranquility', 'meditative'] },
  'energetic': { zh: '活力', prompts: ['energetic dynamic', 'vibrant lively', 'active'] },
  'mysterious': { zh: '神秘', prompts: ['mysterious enigmatic', 'hidden depth', 'secretive'] },
  'romantic': { zh: '浪漫', prompts: ['romantic love', 'passionate tender', 'dreamy'] },
  'dramatic': { zh: '戏剧性', prompts: ['dramatic intense', 'theatrical', 'powerful'] },
  'elegant': { zh: '优雅', prompts: ['elegant refined', 'sophisticated', 'graceful'] },
  'playful': { zh: '俏皮', prompts: ['playful fun', 'whimsical', 'cheerful'] },
  'melancholic': { zh: '忧郁', prompts: ['melancholic sad', 'bittersweet', 'nostalgic'] },
  'spiritual': { zh: '灵性', prompts: ['spiritual transcendent', 'sacred divine', 'meditative'] },
  'chaotic': { zh: '混乱', prompts: ['chaotic turbulent', 'disordered', 'energetic mess'] },
  'minimalist-calm': { zh: '极简宁静', prompts: ['minimalist calm', 'simple peaceful', 'clean zen'] },
  'ethereal': { zh: '空灵', prompts: ['ethereal dreamy', 'otherworldly', 'cloud-like'] },
  'bold': { zh: '大胆', prompts: ['bold striking', 'confident powerful', 'strong'] },
  'delicate': { zh: '精致', prompts: ['delicate intricate', 'fine detailed', 'gentle'] },
  'powerful': { zh: '力量感', prompts: ['powerful strong', 'impactful', 'commanding'] },
  'subtle': { zh: '微妙', prompts: ['subtle nuanced', 'understated', 'restrained'] },
  'nostalgic': { zh: '怀旧', prompts: ['nostalgic wistful', 'memory evokes', 'longing'] },
  'joyful': { zh: '欢乐', prompts: ['joyful happy', 'celebratory', 'delightful'] },
  'contemplative': { zh: '沉思', prompts: ['contemplative thoughtful', 'reflective', 'pensive'] },
  'surreal-dream': { zh: '超现实梦幻', prompts: ['surreal dreamlike', 'fantasy illogical', 'unconscious'] }
};

// 中文术语映射（支持中文搜索）
const ZH_TERM_MAPPING = {
  // 传统国画术语
  '工笔': 'gong-bi',
  '写意': 'xie-yi',
  '水墨': 'shui-mo-hua',
  '山水': 'landscape',
  '花鸟': 'flower-bird',
  '人物': 'figure-painting',
  '泼墨': 'shui-mo-hua',
  '没骨': 'gong-bi',
  '勾勒': 'line-art',
  '皴法': 'landscape',
  
  // 色彩术语
  '水墨': 'monochrome',
  '黑白': 'grayscale',
  '彩色': 'vibrant',
  '金色': 'metallic',
  '渐变': 'gradient',
  
  // 风格术语
  '古典': 'renaissance-period',
  '现代': 'modern-period',
  '抽象': 'abstract',
  '写实': 'realistic',
  '装饰': 'art-deco',
  '极简': 'minimalism',
  '波普': 'pop-art',
  
  // 情感术语
  '宁静': 'peaceful',
  '平静': 'peaceful',
  '梦幻': 'dreamy',
  '神秘': 'mysterious',
  '浪漫': 'romantic',
  '优雅': 'elegant',
  '平静': 'peaceful',
  '治愈': 'peaceful',
  '能量': 'energetic'
};

export { ART_MOVEMENTS, ART_PERIODS, COMPOSITION_TYPES, COLOR_CHARACTERISTICS, EMOTIONAL_EXPRESSIONS, ZH_TERM_MAPPING };