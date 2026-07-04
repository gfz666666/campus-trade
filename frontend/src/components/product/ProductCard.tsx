import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { Card } from '../ui/Card';

const categoryLabels: Record<string, string> = {
  books: '📚 教材',
  electronics: '💻 电子产品',
  daily: '🏠 生活用品',
  clothing: '👗 服饰',
  sports: '⚽ 运动',
  other: '📦 其他',
};

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link to={`/products/${product.id}`}>
      <Card className="hover:border-[#F0B90B] transition-colors group h-full flex flex-col">
        <div className="aspect-square bg-[#2B3139] rounded-lg mb-3 flex items-center justify-center text-4xl overflow-hidden">
          {product.images?.[0] ? (
            <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover" />
          ) : (
            '📷'
          )}
        </div>
        <h3 className="text-sm font-medium text-[#EAECEF] line-clamp-2 mb-1 group-hover:text-[#F0B90B] transition-colors">
          {product.title}
        </h3>
        <div className="flex items-center justify-between mt-auto">
          <span className="text-[#0ECB81] font-bold">¥{product.price.toFixed(2)}</span>
          <span className="text-xs text-[#848E9C]">
            {categoryLabels[product.category] || product.category}
          </span>
        </div>
        {product.original_price && product.original_price > product.price && (
          <span className="text-xs text-[#5E6673] line-through">
            ¥{product.original_price.toFixed(2)}
          </span>
        )}
      </Card>
    </Link>
  );
}
