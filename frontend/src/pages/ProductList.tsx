import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProducts } from '../api/products';
import { ProductCard } from '../components/product/ProductCard';
import type { Product } from '../types';

const sortOptions = [
  { value: 'latest', label: '最新' },
  { value: 'price_asc', label: '价格↑' },
  { value: 'price_desc', label: '价格↓' },
  { value: 'popular', label: '最热' },
];

export function ProductList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const params = Object.fromEntries(searchParams.entries());

  useEffect(() => {
    setLoading(true);
    getProducts(params)
      .then((res) => {
        setProducts(res.items);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [searchParams]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const currentPage = Number(params.page || 1);
  const totalPages = Math.ceil(total / 20);

  return (
    <div>
      <h1 className="text-xl font-bold mb-4 text-[#EAECEF]">二手物品</h1>

      {/* 筛选栏 */}
      <div className="flex flex-wrap gap-3 mb-6 items-center">
        <select
          value={params.sort_by || 'latest'}
          onChange={(e) => updateParam('sort_by', e.target.value)}
          className="bg-[#1E2329] border border-[#2B3139] rounded-lg px-3 py-1.5 text-sm text-[#EAECEF] focus:outline-none"
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="搜索关键词..."
          defaultValue={params.keyword}
          onKeyDown={(e) => {
            if (e.key === 'Enter') updateParam('keyword', (e.target as HTMLInputElement).value);
          }}
          className="bg-[#1E2329] border border-[#2B3139] rounded-lg px-3 py-1.5 text-sm text-[#EAECEF] placeholder-[#5E6673] focus:outline-none focus:border-[#F0B90B]"
        />
      </div>

      {/* 商品列表 */}
      {loading ? (
        <div className="text-center py-20 text-[#848E9C]">加载中...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-[#848E9C]">暂无商品</div>
      ) : (
        <>
          <div className="text-sm text-[#848E9C] mb-3">共 {total} 件商品</div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => updateParam('page', String(page))}
                  className={`px-3 py-1 rounded text-sm cursor-pointer ${
                    currentPage === page
                      ? 'bg-[#F0B90B] text-black'
                      : 'bg-[#1E2329] text-[#848E9C] hover:bg-[#2B3139]'
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
