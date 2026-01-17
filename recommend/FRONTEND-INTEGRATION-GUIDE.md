# 前端产品推荐集成指南

> 为 ManiDala 前端提供完整的产品推荐集成方案

---

## 快速开始

### 1. 安装依赖

```bash
npm install swr axios
# 或
yarn add swr axios
```

### 2. 配置 API 基础地址

```typescript
// src/config/api.ts
export const API_CONFIG = {
  RECOMMENDATION_API: 'https://manidala-recommendation.soodooi2018.workers.dev',
  IMAGE_API: 'https://manidala-image.soodooi2018.workers.dev'
};
```

### 3. 创建推荐服务

```typescript
// src/services/recommendation.service.ts
import axios from 'axios';
import { API_CONFIG } from '@/config/api';

export interface Product {
  product_id: number;
  product_name: string;
  price: string;
  main_image: string;
  thumbnail?: string;
  category_id?: number;
  sku?: string;
  _rec_reason?: string;
  _rec_score?: number;
}

export interface RecommendationParams {
  scene?: 'homepage' | 'category' | 'detail' | 'cart' | 'designer_products';
  limit?: number;
  strategy?: 'mixed' | 'trending' | 'new' | 'bestseller' | 'personalized';
  user_id?: string;
  product_id?: number;
  category_id?: number;
}

export interface RecommendationResponse {
  success: boolean;
  code: number;
  msg: string;
  data: Product[];
  count: number;
  scene?: string;
  strategy?: string;
  source?: string;
}

class RecommendationService {
  private baseURL = API_CONFIG.RECOMMENDATION_API;

  /**
   * 获取产品推荐
   */
  async getProducts(params: RecommendationParams = {}): Promise<Product[]> {
    try {
      const response = await axios.get<RecommendationResponse>(
        `${this.baseURL}/api/products`,
        { params }
      );
      
      if (response.data.success) {
        return response.data.data;
      }
      
      throw new Error(response.data.msg || 'Failed to fetch recommendations');
    } catch (error) {
      console.error('Recommendation API error:', error);
      return [];
    }
  }

  /**
   * 获取混合推荐（支持所有场景）
   */
  async getRecommendations(
    type: 'product' | 'image' = 'product',
    params: RecommendationParams = {}
  ): Promise<Product[]> {
    try {
      const response = await axios.get<RecommendationResponse>(
        `${this.baseURL}/api/recommendations`,
        { params: { type, ...params } }
      );
      
      if (response.data.success) {
        return response.data.data;
      }
      
      return [];
    } catch (error) {
      console.error('Recommendation API error:', error);
      return [];
    }
  }

  /**
   * 记录用户行为
   */
  async trackBehavior(data: {
    session_id: string;
    action: 'view' | 'click' | 'add_to_cart' | 'purchase';
    target_type: 'product' | 'image';
    target_id: number;
    metadata?: Record<string, any>;
  }): Promise<void> {
    try {
      await axios.post(`${this.baseURL}/api/track-behavior`, data);
    } catch (error) {
      console.error('Track behavior error:', error);
    }
  }

  /**
   * 获取用户偏好
   */
  async getUserPreferences(sessionId: string): Promise<any> {
    try {
      const response = await axios.get(
        `${this.baseURL}/api/preferences`,
        { 
          headers: { 'X-Session-ID': sessionId }
        }
      );
      return response.data.data;
    } catch (error) {
      console.error('Get preferences error:', error);
      return null;
    }
  }
}

export const recommendationService = new RecommendationService();
```

---

## React Hooks

### useRecommendations Hook

```typescript
// src/hooks/useRecommendations.ts
import useSWR from 'swr';
import { recommendationService, RecommendationParams, Product } from '@/services/recommendation.service';

export function useRecommendations(params: RecommendationParams = {}) {
  const key = params ? ['recommendations', JSON.stringify(params)] : null;
  
  const { data, error, isLoading, mutate } = useSWR<Product[]>(
    key,
    () => recommendationService.getProducts(params),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 60000, // 1分钟内不重复请求
    }
  );

  return {
    products: data || [],
    isLoading,
    isError: !!error,
    error,
    refresh: mutate
  };
}
```

### useProductTracking Hook

```typescript
// src/hooks/useProductTracking.ts
import { useCallback } from 'react';
import { recommendationService } from '@/services/recommendation.service';

export function useProductTracking() {
  const getSessionId = useCallback(() => {
    let sessionId = localStorage.getItem('session_id');
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('session_id', sessionId);
    }
    return sessionId;
  }, []);

  const trackView = useCallback((productId: number, metadata?: Record<string, any>) => {
    recommendationService.trackBehavior({
      session_id: getSessionId(),
      action: 'view',
      target_type: 'product',
      target_id: productId,
      metadata
    });
  }, [getSessionId]);

  const trackClick = useCallback((productId: number, metadata?: Record<string, any>) => {
    recommendationService.trackBehavior({
      session_id: getSessionId(),
      action: 'click',
      target_type: 'product',
      target_id: productId,
      metadata
    });
  }, [getSessionId]);

  const trackAddToCart = useCallback((productId: number, metadata?: Record<string, any>) => {
    recommendationService.trackBehavior({
      session_id: getSessionId(),
      action: 'add_to_cart',
      target_type: 'product',
      target_id: productId,
      metadata
    });
  }, [getSessionId]);

  const trackPurchase = useCallback((productId: number, metadata?: Record<string, any>) => {
    recommendationService.trackBehavior({
      session_id: getSessionId(),
      action: 'purchase',
      target_type: 'product',
      target_id: productId,
      metadata
    });
  }, [getSessionId]);

  return {
    trackView,
    trackClick,
    trackAddToCart,
    trackPurchase
  };
}
```

---

## React 组件

### 1. 产品推荐区块组件

```typescript
// src/components/ProductRecommendations.tsx
import React from 'react';
import { useRecommendations } from '@/hooks/useRecommendations';
import { useProductTracking } from '@/hooks/useProductTracking';
import { ProductCard } from './ProductCard';
import { RecommendationParams } from '@/services/recommendation.service';

interface ProductRecommendationsProps {
  title?: string;
  params?: RecommendationParams;
  className?: string;
  showViewAll?: boolean;
  viewAllLink?: string;
}

export function ProductRecommendations({
  title = 'Recommended for You',
  params = { scene: 'homepage', limit: 12 },
  className = '',
  showViewAll = true,
  viewAllLink = '/products'
}: ProductRecommendationsProps) {
  const { products, isLoading, isError } = useRecommendations(params);
  const { trackClick } = useProductTracking();

  if (isLoading) {
    return (
      <section className={`recommendation-section ${className}`}>
        <div className="loading-skeleton">
          <div className="skeleton-title" />
          <div className="skeleton-grid">
            {[...Array(params.limit || 12)].map((_, i) => (
              <div key={i} className="skeleton-card" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (isError || products.length === 0) {
    return null;
  }

  return (
    <section className={`recommendation-section ${className}`}>
      <div className="section-header">
        <h2 className="section-title">{title}</h2>
        {showViewAll && (
          <a href={viewAllLink} className="view-all-link">
            View All →
          </a>
        )}
      </div>

      <div className="products-grid">
        {products.map((product) => (
          <ProductCard
            key={product.product_id}
            product={product}
            onClick={() => trackClick(product.product_id, {
              source: 'recommendation',
              reason: product._rec_reason,
              scene: params.scene
            })}
          />
        ))}
      </div>
    </section>
  );
}
```

### 2. 产品卡片组件

```typescript
// src/components/ProductCard.tsx
import React from 'react';
import { Product } from '@/services/recommendation.service';

interface ProductCardProps {
  product: Product;
  onClick?: () => void;
}

export function ProductCard({ product, onClick }: ProductCardProps) {
  const handleClick = () => {
    onClick?.();
    // 导航到产品详情页
    window.location.href = `/products/${product.product_id}`;
  };

  return (
    <div className="product-card" onClick={handleClick}>
      {/* 推荐标签 */}
      {product._rec_reason && (
        <div className={`badge badge-${product._rec_reason}`}>
          {getBadgeText(product._rec_reason)}
        </div>
      )}

      {/* 产品图片 */}
      <div className="product-image">
        <img
          src={product.thumbnail || product.main_image}
          alt={product.product_name}
          loading="lazy"
        />
      </div>

      {/* 产品信息 */}
      <div className="product-info">
        <h3 className="product-name">{product.product_name}</h3>
        <p className="product-price">${product.price}</p>
      </div>
    </div>
  );
}

function getBadgeText(reason: string): string {
  const badges: Record<string, string> = {
    'new': 'NEW',
    'bestseller': 'BEST SELLER',
    'trending': 'TRENDING',
    'personalized': 'FOR YOU',
    'base_products': 'FEATURED'
  };
  return badges[reason] || '';
}
```

### 3. 横向滚动推荐组件

```typescript
// src/components/HorizontalRecommendations.tsx
import React, { useRef } from 'react';
import { useRecommendations } from '@/hooks/useRecommendations';
import { ProductCard } from './ProductCard';
import { RecommendationParams } from '@/services/recommendation.service';

interface HorizontalRecommendationsProps {
  title: string;
  params: RecommendationParams;
}

export function HorizontalRecommendations({
  title,
  params
}: HorizontalRecommendationsProps) {
  const { products, isLoading } = useRecommendations(params);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -400 : 400;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  if (isLoading || products.length === 0) return null;

  return (
    <section className="horizontal-recommendations">
      <div className="section-header">
        <h2>{title}</h2>
        <div className="scroll-controls">
          <button onClick={() => scroll('left')} aria-label="Scroll left">
            ←
          </button>
          <button onClick={() => scroll('right')} aria-label="Scroll right">
            →
          </button>
        </div>
      </div>

      <div className="products-carousel" ref={scrollRef}>
        {products.map((product) => (
          <div key={product.product_id} className="carousel-item">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}
```

---

## 页面集成示例

### 1. 首页推荐

```typescript
// src/pages/HomePage.tsx
import React from 'react';
import { ProductRecommendations } from '@/components/ProductRecommendations';
import { HorizontalRecommendations } from '@/components/HorizontalRecommendations';

export function HomePage() {
  return (
    <div className="home-page">
      {/* Hero Banner */}
      <section className="hero-banner">
        {/* ... */}
      </section>

      {/* 新品推荐 */}
      <HorizontalRecommendations
        title="New Arrivals"
        params={{ scene: 'homepage', strategy: 'new', limit: 12 }}
      />

      {/* 畅销推荐 */}
      <ProductRecommendations
        title="Best Sellers"
        params={{ scene: 'homepage', strategy: 'bestseller', limit: 12 }}
      />

      {/* 热门推荐 */}
      <HorizontalRecommendations
        title="Trending Now"
        params={{ scene: 'homepage', strategy: 'trending', limit: 12 }}
      />

      {/* 个性化推荐 */}
      <ProductRecommendations
        title="Recommended for You"
        params={{ scene: 'homepage', strategy: 'personalized', limit: 12 }}
      />
    </div>
  );
}
```

### 2. 产品详情页推荐

```typescript
// src/pages/ProductDetailPage.tsx
import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ProductRecommendations } from '@/components/ProductRecommendations';
import { useProductTracking } from '@/hooks/useProductTracking';

export function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const { trackView } = useProductTracking();

  useEffect(() => {
    if (productId) {
      trackView(parseInt(productId), { page: 'detail' });
    }
  }, [productId, trackView]);

  return (
    <div className="product-detail-page">
      {/* 产品详情 */}
      <section className="product-detail">
        {/* ... */}
      </section>

      {/* 相似产品推荐 */}
      <ProductRecommendations
        title="Similar Products"
        params={{
          scene: 'detail',
          strategy: 'mixed',
          product_id: parseInt(productId || '0'),
          limit: 8
        }}
      />

      {/* 其他用户也购买了 */}
      <ProductRecommendations
        title="Customers Also Bought"
        params={{
          scene: 'detail',
          strategy: 'mixed',
          limit: 8
        }}
      />
    </div>
  );
}
```

### 3. 分类页推荐

```typescript
// src/pages/CategoryPage.tsx
import React from 'react';
import { useParams } from 'react-router-dom';
import { ProductRecommendations } from '@/components/ProductRecommendations';

export function CategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();

  return (
    <div className="category-page">
      {/* 分类产品列表 */}
      <section className="category-products">
        {/* ... */}
      </section>

      {/* 分类推荐 */}
      <ProductRecommendations
        title="You May Also Like"
        params={{
          scene: 'category',
          category_id: parseInt(categoryId || '0'),
          strategy: 'personalized',
          limit: 12
        }}
      />
    </div>
  );
}
```

---

## 样式参考

```css
/* src/styles/recommendations.css */

/* 推荐区块 */
.recommendation-section {
  padding: 48px 0;
  max-width: 1200px;
  margin: 0 auto;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.section-title {
  font-size: 24px;
  font-weight: 600;
  color: #1a1a1a;
}

.view-all-link {
  color: #2A3B4C;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s;
}

.view-all-link:hover {
  color: #1a2633;
}

/* 产品网格 */
.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 24px;
}

@media (max-width: 768px) {
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
  }
}

/* 产品卡片 */
.product-card {
  position: relative;
  cursor: pointer;
  transition: transform 0.2s;
  border-radius: 8px;
  overflow: hidden;
}

.product-card:hover {
  transform: translateY(-4px);
}

.product-image {
  aspect-ratio: 1;
  overflow: hidden;
  background: #f5f5f5;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-info {
  padding: 12px;
}

.product-name {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-price {
  font-size: 16px;
  font-weight: 600;
  color: #2A3B4C;
}

/* 推荐标签 */
.badge {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 4px 8px;
  font-size: 10px;
  font-weight: 600;
  color: white;
  border-radius: 4px;
  z-index: 1;
}

.badge-new {
  background: #2A3B4C;
}

.badge-bestseller {
  background: #D4AF37;
}

.badge-trending {
  background: #FF6B35;
}

.badge-personalized {
  background: #6C63FF;
}

/* 横向滚动 */
.horizontal-recommendations {
  padding: 48px 0;
}

.products-carousel {
  display: flex;
  gap: 16px;
  overflow-x: auto;
  scroll-behavior: smooth;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.products-carousel::-webkit-scrollbar {
  display: none;
}

.carousel-item {
  flex: 0 0 250px;
}

.scroll-controls {
  display: flex;
  gap: 8px;
}

.scroll-controls button {
  width: 32px;
  height: 32px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s;
}

.scroll-controls button:hover {
  background: #f5f5f5;
  border-color: #2A3B4C;
}

/* 加载骨架屏 */
.loading-skeleton {
  animation: pulse 1.5s ease-in-out infinite;
}

.skeleton-title {
  height: 32px;
  width: 200px;
  background: #e0e0e0;
  border-radius: 4px;
  margin-bottom: 24px;
}

.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 24px;
}

.skeleton-card {
  aspect-ratio: 1;
  background: #e0e0e0;
  border-radius: 8px;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}
```

---

## 性能优化建议

### 1. 图片懒加载

```typescript
// 使用 Intersection Observer
import { useEffect, useRef, useState } from 'react';

export function LazyImage({ src, alt }: { src: string; alt: string }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsLoaded(true);
          observer.disconnect();
        }
      },
      { rootMargin: '50px' }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <img
      ref={imgRef}
      src={isLoaded ? src : '/placeholder.png'}
      alt={alt}
      loading="lazy"
    />
  );
}
```

### 2. 虚拟滚动（大列表）

```bash
npm install react-window
```

```typescript
import { FixedSizeGrid } from 'react-window';

export function VirtualProductGrid({ products }: { products: Product[] }) {
  return (
    <FixedSizeGrid
      columnCount={4}
      columnWidth={250}
      height={600}
      rowCount={Math.ceil(products.length / 4)}
      rowHeight={350}
      width={1200}
    >
      {({ columnIndex, rowIndex, style }) => {
        const index = rowIndex * 4 + columnIndex;
        const product = products[index];
        return product ? (
          <div style={style}>
            <ProductCard product={product} />
          </div>
        ) : null;
      }}
    </FixedSizeGrid>
  );
}
```

### 3. 预加载关键推荐

```typescript
// 在路由切换时预加载
import { useEffect } from 'react';
import { recommendationService } from '@/services/recommendation.service';

export function usePreloadRecommendations() {
  useEffect(() => {
    // 预加载首页推荐
    recommendationService.getProducts({ scene: 'homepage', limit: 12 });
  }, []);
}
```

---

## 测试

### 单元测试示例

```typescript
// src/services/__tests__/recommendation.service.test.ts
import { recommendationService } from '../recommendation.service';

describe('RecommendationService', () => {
  it('should fetch products successfully', async () => {
    const products = await recommendationService.getProducts({
      scene: 'homepage',
      limit: 12
    });
    
    expect(Array.isArray(products)).toBe(true);
    expect(products.length).toBeLessThanOrEqual(12);
  });

  it('should handle API errors gracefully', async () => {
    const products = await recommendationService.getProducts({
      scene: 'invalid' as any
    });
    
    expect(Array.isArray(products)).toBe(true);
    expect(products.length).toBe(0);
  });
});
```

---

## 监控与分析

### 添加性能监控

```typescript
// src/utils/analytics.ts
export function trackRecommendationPerformance(
  scene: string,
  loadTime: number,
  productCount: number
) {
  // 发送到分析平台
  if (window.gtag) {
    window.gtag('event', 'recommendation_load', {
      scene,
      load_time: loadTime,
      product_count: productCount
    });
  }
}

// 使用
const startTime = performance.now();
const products = await recommendationService.getProducts(params);
const loadTime = performance.now() - startTime;
trackRecommendationPerformance(params.scene, loadTime, products.length);
```

---

## 总结

### 集成清单

- ✅ 安装依赖 (swr, axios)
- ✅ 配置 API 地址
- ✅ 创建推荐服务
- ✅ 实现 React Hooks
- ✅ 开发推荐组件
- ✅ 集成到各页面
- ✅ 添加样式
- ✅ 性能优化
- ✅ 测试验证

### 预期效果

- 📱 响应式设计，移动端友好
- ⚡ 快速加载，< 200ms
- 🎯 个性化推荐，提升转化
- 📊 行为追踪，数据驱动

---

**文档版本**: 1.0  
**创建日期**: 2026-01-17  
**维护者**: ManiDala Frontend Team