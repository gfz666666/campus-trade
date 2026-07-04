import { NavLink } from 'react-router-dom';

const navItems = [
  { to: '/', label: '首页', icon: '🏠' },
  { to: '/products', label: '二手物品', icon: '📦' },
  { to: '/services', label: '技能服务', icon: '🛠️' },
  { to: '/messages', label: '私信', icon: '💬' },
];

export function Sidebar() {
  return (
    <aside className="w-56 h-screen bg-[#0B0E11] border-r border-[#2B3139] flex flex-col p-4 fixed left-0 top-0 z-20">
      <div className="text-xl font-bold text-[#F0B90B] mb-8 px-2">校园交易</div>
      <nav className="flex flex-col gap-1">
        {navItems.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-[#2B3139] text-[#F0B90B]'
                  : 'text-[#848E9C] hover:bg-[#1E2329] hover:text-[#EAECEF]'
              }`
            }
          >
            <span>{icon}</span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
