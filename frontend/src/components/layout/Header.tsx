import { useAuthStore } from '../../store/authStore';
import { Link, useNavigate } from 'react-router-dom';

export function Header() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();

  return (
    <header className="h-14 bg-[#0B0E11] border-b border-[#2B3139] flex items-center justify-between px-6 fixed top-0 left-56 right-0 z-10">
      <div className="flex-1 max-w-xl">
        <input
          type="text"
          placeholder="搜索商品或服务..."
          className="bg-[#1E2329] border border-[#2B3139] rounded-lg px-4 py-1.5 text-sm text-[#EAECEF] placeholder-[#5E6673] w-full focus:outline-none focus:border-[#F0B90B]"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              navigate(`/products?keyword=${encodeURIComponent((e.target as HTMLInputElement).value)}`);
            }
          }}
        />
      </div>
      <div className="flex items-center gap-4 ml-4">
        {isAuthenticated ? (
          <>
            <Link to="/me" className="text-sm text-[#848E9C] hover:text-[#EAECEF]">
              {user?.nickname}
            </Link>
            <Link to="/notifications" className="text-sm text-[#848E9C] hover:text-[#EAECEF] relative">
              🔔
            </Link>
            <button onClick={logout} className="text-sm text-[#848E9C] hover:text-[#F6465D] cursor-pointer">
              退出
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="text-sm text-[#848E9C] hover:text-[#EAECEF]">
              登录
            </Link>
            <Link
              to="/register"
              className="text-sm bg-[#F0B90B] text-black px-4 py-1.5 rounded-lg font-medium"
            >
              注册
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
