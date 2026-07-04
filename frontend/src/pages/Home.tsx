import { useEffect, useState } from 'react';
import { getProducts } from '../api/products';
import { ProductCard } from '../components/product/ProductCard';
import type { Product } from '../types';

const categories = [
  { key: 'books', label: '教材', icon: '📚' },
  { key: 'electronics', label: '电子产品', icon: '💻' },
  { key: 'daily', label: '生活用品', icon: '🏠' },
  { key: 'clothing', label: '服饰', icon: '👗' },
  { key: 'sports', label: '运动', icon: '⚽' },
  { key: 'other', label: '其他', icon: '📦' },
];

export function Home() {
  const [latest, setLatest] = useState<Product[]>([]);

  useEffect(() => {
    getProducts({ sort_by: 'latest', page_size: 12 }).then((res) => setLatest(res.items)).catch(() => {});
  }, []);

  return (
    <div>
      {/* 分类入口 */}
      <div className="grid grid-cols-6 gap-4 mb-8">
        {categories.map(({ key, label, icon }) => (
          <a
            key={key}
            href={`/products?category=${key}`}
            className="bg-[#1E2329] border border-[#2B3139] rounded-xl p-4 text-center hover:border-[#F0B90B] transition-colors no-underline"
          >
            <div className="text-3xl mb-2">{icon}</div>
            <div className="text-sm text-[#EAECEF]">{label}</div>
          </a>
        ))}
      </div>

      {/* 最新商品 */}
      <h2 className="text-lg font-bold mb-4 text-[#EAECEF]">最新发布</h2>
      {latest.length === 0 ? (
        <p className="text-[#848E9C] text-center py-10">暂无商品，快来发布第一个吧！</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {latest.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
