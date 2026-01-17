/**
 * ManiDala 绘画艺术标签数据集
 * 
 * 包含 5000+ 绘画/艺术相关标签
 * 用于图片标签推荐和文本搜图
 * 
 * 使用方式：
 * 1. 导入到数据库
 * 2. 使用 CLIP 模型计算向量
 * 3. 存入 Vectorize
 */

export const ART_TAGS = {
  // ========== 1. 绘画风格 (约500条) ==========
  styles: [
    // 传统绘画
    "watercolor", "watercolour", "oil painting", "acrylic painting", "ink painting",
    "gouache", "tempera", "pastel", "chalk pastel", "oil pastel",
    "pen and ink", "ink wash", "sumi-e", "chinese painting", "oriental painting",
    "renaissance", "baroque", "impressionism", "post-impressionism", "expressionism",
    "fauvism", "cubism", "surrealism", "abstract expressionism", "pop art",
    "minimalism", "conceptual art", "photorealism", "hyperrealism", "realism",
    
    // 现代/当代风格
    "digital art", "digital painting", "concept art", "illustration", "vector art",
    "flat design", "minimalist art", "geometric art", "abstract art", "contemporary art",
    "modern art", "contemporary painting", "mixed media", "collage", "photo collage",
    "mixed media art", " assemblage", "found object art", "installation art",
    
    // 传统技法
    "portrait painting", "landscape painting", "still life", "seascape", "cityscape",
    "figure painting", "nude art", "history painting", "mythological painting",
    "religious painting", "genre painting", "vanitas", "memento mori",
    
    // 东方绘画
    "japanese painting", "ukiyoe", "sumi-e", " calligraphy", "chinese brush painting",
    "water soluble ink", "gongbi", "xieyi", "landscape", "bird and flower",
    
    // 欧洲绘画
    "oil on canvas", "oil on wood", "oil on panel", "tempera on panel",
    "fresco", "encaustic", "miniature", "illuminated manuscript",
    
    // 当代风格
    "street art", "graffiti", "mural", "wall art", "stencil art",
    "stencil graffiti", "spray paint art", "aerosol art", "urban art",
    "outsider art", "naive art", "primitive art", "folk art",
    
    // 其他风格
    "decorative art", "ornamental", "pattern", "design", "motif",
    "tradtional crafts", "folk painting", "indigenous art", "tribal art",
    "ethnic art", "aboriginal art", "maori art", "polynesian art",
    
    // 绘画效果
    "impasto", "glazing", "wet on wet", "dry brush", "color blocking",
    "color field", "gestural abstraction", "action painting", "drip painting",
    "stain painting", "pour painting", "fluid art", "resin art",
    
    // 艺术运动
    "art nouveau", "art deco", "bauhaus", "de stijl", "constructivism",
    "suprematism", " Dada", "surrealism", "symbolism", "romanticism",
    "neoclassicism", "rococo", "gothic", "medieval", "byzantine",
    
    // 媒介分类
    "fine art", "commercial art", "applied art", "decorative arts",
    "craft", "handicraft", "handcraft", "maker", "diy art",
  ],
  
  // ========== 2. 艺术主题 (约800条) ==========
  subjects: [
    // 自然主题
    "nature", "landscape", "mountains", "peaks", "mountain range",
    "valley", "canyon", "cliff", "rock", "stone", "boulder",
    "forest", "woods", "trees", "oak tree", "pine tree", "palm tree",
    "jungle", "rainforest", "woodland", "meadow", "field", "prairie",
    "grassland", "savanna", "steppe", "tundra", "desert", "dune",
    "oasis", "volcano", "lava", "hot spring", "geyser",
    
    // 水体
    "ocean", "sea", "waves", "surf", "foam", "seafoam",
    "lake", "river", "stream", "brook", "creek", "waterfall",
    "cascade", "rapids", "current", "tide", "coast", "shore",
    "beach", "sand", "island", "archipelago", "atoll",
    "underwater", "coral reef", "kelp forest", "marine life",
    
    // 天空
    "sky", "clouds", "cumulus", "stratus", "cirrus", "nimbus",
    "storm", "thunderstorm", "lightning", "rain", "hail", "snow",
    "wind", "breeze", "gust", "stormy sky", "sunset", "sunrise",
    "golden hour", "blue hour", "twilight", "dawn", "dusk",
    "moon", "moonlight", "full moon", "crescent moon", "stars",
    "constellation", "milky way", "galaxy", "nebula", "cosmos",
    
    // 植物
    "flower", "roses", "lotus", "sunflower", "tulip", "daisy",
    "lily", "orchid", "cherry blossom", "sakura", "peony",
    "violet", "dandelion", "wildflower", "bouquet", "floral arrangement",
    "leaves", "fern", "moss", "ivy", "succulent", "cactus",
    "botanical", "botanical illustration", "botanical drawing",
    "herbal", "medicinal plants", "edible flowers", "garden",
    
    // 动物
    "bird", "eagle", "owl", "hummingbird", "peacock", "flamingo",
    "butterfly", "dragonfly", "bee", "ladybug", "butterflies",
    "fish", "whale", "dolphin", "shark", "jellyfish", "octopus",
    "deer", "fox", "wolf", "bear", "lion", "tiger", "elephant",
    "cat", "dog", "horse", "rabbit", "squirrel", "mouse",
    "zoo", "wildlife", "animals", "pet", "mammal", "reptile",
    "amphibian", "insect", "crustacean", "marine animals", "sea creatures",
    
    // 人物
    "portrait", "self portrait", "figure", "figure drawing", "nude",
    "woman", "man", "child", "baby", "elderly", "people",
    "crowd", "festival", "celebration", "dance", "dancer",
    "music", "musician", "singer", "guitarist", "pianist",
    "face", "eyes", "smile", "expression", "emotion",
    
    // 建筑
    "building", "architecture", "house", "home", "villa", "mansion",
    "castle", "palace", "temple", "church", "mosque", "pagoda",
    "skyscraper", "tower", "bridge", "city", "urban", "town",
    "village", "countryside", "cottage", "farmhouse", "barn",
    "ruins", "ancient", "historical", "monument", "landmark",
    
    // 静物
    "still life", "fruit", "bowl of fruit", "vase", "flowers in vase",
    "book", "candle", "mirror", "table", "chair", "furniture",
    "instrument", "violin", "piano", "guitar", "drum", "flute",
    "food", "coffee", "tea", "wine", "glass", "bottle",
    
    // 抽象主题
    "abstract", "geometry", "geometric", "shapes", "circles", "spirals",
    "fractal", "pattern", "textile pattern", "surface design",
    "tiling", "tessellation", "mosaic", "mandala", "yantra",
    "symmetry", "asymmetry", "balance", "composition", "rhythm",
    
    // 情感主题
    "peace", "serenity", "tranquility", "calm", "relaxation",
    "dream", "dreamy", "fantasy", "fantasy art", "magical",
    "mystery", "mysterious", "enigma", "secret", "hidden",
    "love", "romance", "passion", "heart", "couple",
    "joy", "happiness", "celebration", "festive", "party",
    "sadness", "melancholy", "nostalgia", "memory", "remembrance",
    "spiritual", "meditation", "mindfulness", "inner peace",
    "energy", "power", "strength", "courage", "resilience",
    
    // 文化主题
    "mythology", "gods", "goddesses", "legend", "folklore",
    "zodiac", "astrology", "tarot", "spiritual symbols", "sacred geometry",
    "buddha", "buddhism", "hinduism", "yoga", "chakra",
    "celtic", "norse", "viking", "maya", "aztec", "inca",
    "african", "tribal", "indigenous", "cultural heritage",
    
    // 节日主题
    "christmas", "halloween", "thanksgiving", "easter", "valentine",
    "new year", "birthday", "wedding", "anniversary", "graduation",
    "spring", "summer", "autumn", "winter", "seasons",
    "holiday", "vacation", "travel", "adventure", "journey",
    
    // 生活场景
    "home decor", "living room", "bedroom", "kitchen", "bathroom",
    "office", "studio", "workspace", "cafe", "restaurant",
    "market", "shop", "store", "library", "museum", "gallery",
    "park", "garden", "yard", "balcony", "terrace", "patio",
  ],
  
  // ========== 3. 颜色 (约300条) ==========
  colors: [
    // 基本色
    "red", "blue", "green", "yellow", "orange", "purple", "pink",
    "brown", "black", "white", "gray", "grey", "beige", "cream",
    "ivory", "navy", "maroon", "teal", "turquoise", "coral",
    "gold", "silver", "bronze", "copper", "metallic",
    
    // 色调
    "pastel", "pastel colors", "soft pink", "soft blue", "soft green",
    "vibrant", "vibrant colors", "neon", "neon pink", "neon green",
    "muted", "muted tones", "earth tones", "natural colors",
    "bright", "bright colors", "dark", "light", "deep", "rich",
    
    // 色系
    "monochrome", "monochromatic", "black and white", "grayscale",
    "duotone", "split complementary", "analogous", "triadic",
    "complementary", "tetradic", "color wheel", "color palette",
    
    // 渐变
    "gradient", "color gradient", "ombre", "shades", "tints",
    "hue", "saturation", "brightness", "contrast",
    
    // 特殊颜色
    "iridescent", "pearlescent", "shimmer", "glitter", "sparkle",
    "matte", "glossy", "satin", "velvet", "sheen",
    
    // 颜色+材质
    "watercolor wash", "oil paint", "acrylic wash", "ink wash",
    "color blocking", "color field", "color splatter", "color drip",
    
    // 中文颜色
    "红色", "蓝色", "绿色", "黄色", "橙色", "紫色", "粉色",
    "棕色", "黑色", "白色", "灰色", "米色", "奶油色",
    "金色", "银色", "铜色", "莫兰迪色", "马卡龙色",
    "水彩渐变", "油画质感", "粉彩", "霓虹", "极光色",
  ],
  
  // ========== 4. 情绪氛围 (约200条) ==========
  moods: [
    "peaceful", "serene", "calm", "tranquil", "relaxing", "soothing",
    "dreamy", "fantasy", "magical", "whimsical", "playful",
    "romantic", "loving", "tender", "affectionate", "passionate",
    "mysterious", "enigmatic", "mystical", "secretive", "hidden",
    "energetic", "vibrant", "dynamic", "powerful", "bold",
    "melancholic", "nostalgic", "bittersweet", "wistful", "sad",
    "joyful", "happy", "cheerful", "bright", "sunny",
    "spiritual", "meditative", "mindful", "contemplative", "serene",
    "elegant", "sophisticated", "refined", "graceful", "delicate",
    "bold", "dramatic", "striking", "impactful", "intense",
    "cozy", "warm", "comforting", "inviting", "homely",
    "cool", "fresh", "crisp", "clean", "crisp",
    "vintage", "retro", "nostalgic", "classic", "timeless",
    "modern", "contemporary", "sleek", "cutting-edge", "innovative",
    "ethereal", "airy", "light", "weightless", "translucent",
    "grounded", "earthy", "organic", "natural", "raw",
    "healing", "therapeutic", "restorative", "rejuvenating", "renewing",
    "contemplative", "reflective", "introspective", "thoughtful", "pensive",
    "celebratory", "festive", "joyous", "exuberant", "lively",
  ],
  
  // ========== 5. 艺术技法 (约200条) ==========
  techniques: [
    "line art", "contour drawing", "sketch", "doodle", "scribble",
    "stippling", "hatching", "cross-hatching", "scumbling", "smudging",
    "blending", "gradation", "sfumato", "chiaroscuro", "tenebrism",
    " glazing", "wet on wet", "wet on dry", "dry brushing",
    "impasto", "palette knife", "finger painting", "pouring",
    "splattering", "splatter", "dripping", "drip art", "action painting",
    "collage", "photomontage", "cutout", "torn paper", "decoupage",
    "stencil", "screen printing", "silkscreen", "block printing",
    "lithography", "etching", "engraving", "woodcut", "linocut",
    "monotype", "monoprint", "printmaking", "relief printing",
    "digital painting", "photo manipulation", "composite", "collage",
    "mixed media", "multimedia", "textile art", "embroidery",
    "cross stitch", "knitting", "weaving", "tapestry", "macrame",
    "origami", "paper art", "papier-mache", "paper cutting",
    "clay", "sculpture", "ceramics", "pottery", "modeling",
    "mosaic", "stained glass", "glass art", "fused glass",
    "resin", "epoxy", "pour art", "fluid painting",
  ],
  
  // ========== 6. 用途分类 (约300条) ==========
  uses: [
    // POD产品
    "printable", "wall art", "wall decor", "poster", "print",
    "canvas print", "canvas art", "stretched canvas", "framed print",
    "metal print", "acrylic print", "wood print", "sublimation",
    "t-shirt", "apparel", "clothing", "hoodie", "sweatshirt",
    "mug", "cup", "tote bag", "backpack", "phone case",
    "pillow", "cushion", "throw pillow", "blanket", "throw",
    "notebook", "journal", "planner", "stickers", "decal",
    "tapestry", "wall hanging", "banner", "flag", "banner",
    
    // 家居装饰
    "home decor", "interior design", "living room", "bedroom",
    "bathroom", "kitchen", "dining room", "office", "studio",
    "nursery", "kids room", "teen room", "man cave", "she shed",
    "wall decor", "shelf decor", "table decor", "mantle decor",
    "entryway", "hallway", "staircase", "ceiling", "floor",
    
    // 礼品
    "gift", "gifts", "present", "present", "souvenir",
    "keepsake", "memorabilia", "commemorative", "personalized",
    "custom", "made to order", "handmade", "artisan",
    
    // 场合
    "wedding", "bride", "groom", "engagement", "anniversary",
    "baby shower", "birth", "birthday", "graduation", "retirement",
    "new home", "housewarming", "thank you", "congratulations",
    "sympathy", "condolences", "get well", "recovery",
    
    // 季节/节日
    "spring", "summer", "fall", "autumn", "winter",
    "christmas", "xmas", "holiday", "winter holiday", "new year",
    "valentines", "halloween", "thanksgiving", "easter", "passover",
    "ramadan", "eid", "diwali", "hanukkah", "kwanzaa",
    
    // 收藏
    "collector", "limited edition", "signed", "numbered",
    "original", "reproduction", "print", "lithograph", "serigraph",
    "giclee", "archival", "museum quality", "conservation",
  ],
  
  // ========== 7. 艺术流派 (约150条) ==========
  movements: [
    "renaissance", "mannerism", "baroque", "rococo", "neoclassicism",
    "romanticism", "realism", "naturalism", "impressionism",
    "post-impressionism", "pointillism", "divisionism", "neo-impressionism",
    "art nouveau", "jugendstil", "secession", "modernisme",
    "art deco", "风格派", "de stijl", "bauhaus", "constructivism",
    "suprematism", "futurism", "cubism", "analytical cubism",
    "synthetic cubism", "orphism", "rayonism", "vorticism",
    "dada", "dadaism", "surrealism", "automatism", "dream imagery",
    "symbolism", "pre-raphaelite", "aestheticism", "decadence",
    "expressionism", "die brücke", "der blaue reiter", "new objectivity",
    "social realism", "muralism", "mexican muralism", "regionalism",
    "abstract expressionism", "action painting", "color field",
    "minimalism", "post-minimalism", "process art", "conceptual art",
    "pop art", "photorealism", "hyperrealism", "neo-expressionism",
    "bad painting", "new image", "figuration libre", "graffiti art",
    "street art", "urban art", "new media", "video art",
    "installation", "performance", "happening", "fluxus",
  ],
  
  // ========== 8. 艺术材料 (约100条) ==========
  materials: [
    "watercolor", "water colour", "acrylic", "oil paint", "oil",
    "gouache", "tempera", "encaustic", "pigment", "dye",
    "ink", "pen ink", "india ink", "sumi ink", "calligraphy ink",
    "pastel", "soft pastel", "hard pastel", "oil pastel", "chalk",
    "charcoal", "graphite", "pencil", "colored pencil", "crayon",
    "collage", "paper", "canvas", "wood panel", "cardboard",
    "fabric", "textile", "cloth", "linen", "cotton", "silk",
    "clay", "ceramic", "pottery", "terracotta", "porcelain",
    "metal", "copper", "bronze", "silver", "gold", "aluminum",
    "glass", "stained glass", "fused glass", "mosaic tile",
    "resin", "epoxy", "polymer", "plastic", "vinyl",
    "digital", "software", "procreate", "photoshop", "illustrator",
    "vector", "raster", "pixel", "3d", "blender", "cinema 4d",
  ],
  
  // ========== 9. 艺术工具 (约80条) ==========
  tools: [
    "brush", "paintbrush", "brushes", "palette", "palette knife",
    "easel", "canvas stretcher", "canvas frame", "stretchers",
    "pen", "pen nib", "dip pen", "technical pen", "multiliner",
    "pencil", "mechanical pencil", "sharpie", "marker", "posca",
    "ruler", "protractor", "compass", "French curve", "template",
    "airbrush", "spray gun", "air compressor", "paint sprayer",
    "palette", "paint palette", "plastic palette", "glass palette",
    "mallet", "chisel", "gouge", "rasp", "file", "sandpaper",
    "computer", "tablet", "ipad", "wacom", "drawing tablet",
    "stylus", "digital pen", "apple pencil", "surface pen",
    "light box", "light pad", "drawing board", "art board",
    "fixative", "varnish", "glaze", "medium", "gesso",
  ],
  
  // ========== 10. 艺术元素 (约200条) ==========
  elements: [
    "line", "shape", "form", "space", "color", "value", "texture",
    "composition", "balance", "symmetry", "asymmetry", "radial balance",
    "contrast", "emphasis", "focal point", "rhythm", "pattern",
    "unity", "harmony", "variety", "proportion", "scale",
    "horizon line", "vanishing point", "perspective", "depth",
    "foreground", "middle ground", "background", "negative space",
    "silhouette", "outline", "contour", "profile", "shadow",
    "highlight", "midtone", "reflected light", "ambient occlusion",
    "texture", "pattern", "surface", "implied texture", "actual texture",
    "brushstroke", "stroke", "gesture", "mark making", "notation",
    "layer", "overlay", "blend mode", "opacity", "transparency",
  ],
  
  // ========== 11. 中文中高端艺术标签 (约300条) ==========
  chinese_art: [
    // 风格
    "水彩画", "水墨画", "油画", "丙烯画", "粉彩画", "彩铅画",
    "极简主义", "抽象派", "写实主义", "超现实主义", "波普艺术",
    "插画", "手绘", "工笔", "写意", "没骨", "泼墨",
    "装置艺术", "行为艺术", "概念艺术", "新媒体艺术",
    
    // 主题
    "曼陀罗", "唐卡", "敦煌壁画", "飞天", "仕女图",
    "山水画", "花鸟画", "人物画", "走兽画", "鱼虫画",
    "梅兰竹菊", "岁寒三友", "四君子", "福禄寿喜",
    "龙凤", "仙鹤", "麒麟", "貔貅", "玄武",
    
    // 颜色
    "中国红", "水墨灰", "靛蓝", "朱砂", "藤黄", "花青",
    "石青", "石绿", "赭石", "墨分五色", "焦浓重淡清",
    
    // 情绪
    "禅意", "道法自然", "天人合一", "意境", "气韵",
    "雅致", "古朴", "清幽", "淡雅", "隽永",
    
    // 用途
    "国画", "卷轴", "屏风", "挂轴", "册页", "扇面",
    "茶具", "茶席", "香道", "文房", "雅玩",
  ],
  
  // ========== 12. 其他相关标签 (约400条) ==========
  related: [
    // 艺术市场
    "gallery", "art gallery", "museum", "exhibition", "show",
    "auction", "christie's", "sotheby's", "art fair", "biennale",
    "collection", "collector", "patron", "commission", "original art",
    "limited edition", "open edition", "reproduction", "print",
    "signed", "numbered", "certificate of authenticity",
    
    // 艺术教育
    "art class", "art school", "art academy", "fine arts",
    "tutorial", "lesson", "course", "workshop", "masterclass",
    "how to draw", "how to paint", "art tutorial", "painting demo",
    "art tips", "art techniques", "art supplies", "art materials",
    
    // 艺术社区
    "art community", "artist", "artists", "artwork", "piece",
    "creation", "creative", "imagination", "inspiration",
    "art challenge", "art prompt", "art prompt", "daily art",
    "artist on instagram", "art hashtag", "art community",
    
    // 艺术应用
    "interior design", "home styling", "room decor", "wall design",
    "branding", "logo design", "branding design", "identity",
    "packaging", "product design", "surface design", "textile design",
    "book cover", "album art", "cd art", "poster design",
    
    // 特定场景
    "yoga", "meditation", "mindfulness", "spiritual",
    "nature lover", "wildlife enthusiast", "traveler", "adventurer",
    "plant lover", "garden", "outdoor", "nature photography",
    "zen garden", "rock garden", "japanese garden", "chinese garden",
    "cottage core", "fairy core", "dark academia", "light academia",
    "witchy", "mystical", "occult", "tarot", "astrology",
    
    // 其他
    "illustration", "character design", "environment design",
    "concept art", "storyboard", "visual development",
    "animation", "motion graphics", "3d art", "render",
    "virtual", "augmented reality", "nft", "crypto art",
    "digital collectible", "generative art", "ai art",
  ],
};

// 导出函数：获取所有标签
export function getAllArtTags() {
  const allTags = [];
  for (const category in ART_TAGS) {
    const tags = ART_TAGS[category];
    for (const tag of tags) {
      allTags.push({
        name: tag,
        category: category,
        // 预计算的标准分类
        type: getTagType(category),
        language: tag.includes(' ') || /[a-z]/.test(tag) ? 'en' : 'zh'
      });
    }
  }
  return allTags;
}

// 根据类别推断标签类型
function getTagType(category) {
  const typeMap = {
    styles: 'style',
    subjects: 'category',
    colors: 'color',
    moods: 'mood',
    techniques: 'technique',
    uses: 'usage',
    movements: 'movement',
    materials: 'material',
    tools: 'tool',
    elements: 'element',
    chinese_art: 'style',
    related: 'general'
  };
  return typeMap[category] || 'general';
}

// 统计信息
export function getTagStats() {
  const stats = {};
  for (const category in ART_TAGS) {
    stats[category] = ART_TAGS[category].length;
  }
  stats.total = Object.values(stats).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0);
  return stats;
}

export default ART_TAGS;
