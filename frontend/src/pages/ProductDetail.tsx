import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getProduct } from '../api/products';
import type { Product } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';

const conditionLabels: Record<string, string> = {
  new: '全新',
  like_new: '几乎全新',
  slightly_used: '轻微使用',
  heavily_used: '明显使用痕迹',
};

const categoryLabels: Record<string, string> = {
  books: '教材',
  electronics: '电子产品',
  daily: '生活用品',
  clothing: '服饰',
  sports: '运动',
  other: '其他',
};

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentImage, setCurrentImage] = useState(0);
  const { isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    if (!id) return;
    getProduct(id)
      .then((data) => setProduct(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-center py-20 text-[#848E9C]">加载中...</div>;
  if (!product) return <div className="text-center py-20 text-[#848E9C]">商品不存在或已下架</div>;

  const isOwner = user?.id === product.seller_id;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid md:grid-cols-2 gap-8">
        {/* 图片区 */}
        <div>
          <div className="aspect-square bg-[#1E2329] rounded-xl border border-[#2B3139] flex items-center justify-center overflow-hidden mb-3">
            {product.images?.[currentImage] ? (
              <img
                src={product.images[currentImage]}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-6xl">📷</span>
            )}
          </div>
          {(product.images?.length || 0) > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentImage(i)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 flex-shrink-0 cursor-pointer ${
                    i === currentImage ? 'border-[#F0B90B]' : 'border-[#2B3139]'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 信息区 */}
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-xs bg-[#2B3139] text-[#848E9C] px-2 py-0.5 rounded">
              {categoryLabels[product.category] || product.category}
            </span>
            <span className="text-xs bg-[#2B3139] text-[#848E9C] px-2 py-0.5 rounded">
              {conditionLabels[product.condition] || product.condition}
            </span>
            {product.has_escrow && (
              <span className="text-xs bg-[#0ECB81]/10 text-[#0ECB81] px-2 py-0.5 rounded">
                担保交易
              </span>
            )}
          </div>

          <h1 className="text-xl font-bold text-[#EAECEF] mb-3">{product.title}</h1>

          <div className="flex items-baseline gap-2 mb-4">
            <span className="text-3xl font-bold text-[#0ECB81]">
              ¥{product.price.toFixed(2)}
            </span>
            {product.original_price && product.original_price > product.price && (
              <span className="text-sm text-[#5E6673] line-through">
                ¥{product.original_price.toFixed(2)}
              </span>
            )}
          </div>

          <div className="bg-[#1E2329] rounded-lg p-4 mb-4">
            <p className="text-sm text-[#848E9C] whitespace-pre-wrap">{product.description}</p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#848E9C] mb-4">
            <span>浏览 {product.view_count}</span>
            <span>·</span>
            <span>{new Date(product.created_at).toLocaleDateString()}</span>
          </div>

          {/* 卖家信息 */}
          <Link
            to={`/profile/${product.seller_id}`}
            className="flex items-center gap-3 mb-4 p-3 bg-[#1E2329] rounded-lg hover:bg-[#2B3139] transition-colors no-underline"
          >
            <div className="w-10 h-10 rounded-full bg-[#2B3139] flex items-center justify-center text-lg overflow-hidden">
              {product.seller_avatar ? (
                <img src={product.seller_avatar} className="w-full h-full rounded-full object-cover" />
              ) : (
                '👤'
              )}
            </div>
            <div>
              <div className="text-sm text-[#EAECEF]">{product.seller_name}</div>
              <div className="text-xs text-[#848E9C]">信用分: 100</div>
            </div>
          </Link>

          {/* 操作按钮 */}
          {isAuthenticated && !isOwner && (
            <Button className="w-full" onClick={() => {/* TODO: 跳转私信 */}}>
              我想要
            </Button>
          )}
          {isOwner && (
            <Link to={`/products/${product.id}/edit`}>
              <Button variant="secondary" className="w-full">
                编辑商品
              </Button>
            </Link>
          )}
          {!isAuthenticated && (
            <Link to="/login">
              <Button className="w-full">登录后联系卖家</Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
