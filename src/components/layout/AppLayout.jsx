import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  Store,
  Package,
  ShoppingBag,
  Wallet,
  Users,
  Settings,
  Plus,
  Moon,
  Sun,
  LogOut,
  WifiOff,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLoading } from '../../context/LoadingContext';
import { BrandLogo, EntityImage, StatusBadge } from '../common/UIComponents';
import { TopProgressBar } from '../loaders/Skeletons';

export function AppLayout() {
  const { user, logout, canManageUsers, canViewAnalytics } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { isGlobalLoading, isOnline } = useLoading();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { to: '/search', label: 'Search', icon: Search, show: true },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, show: canViewAnalytics },
    { to: '/clients', label: 'Clients', icon: Store, show: true },
    { to: '/products', label: 'Products', icon: Package, show: true },
    { to: '/orders', label: 'Orders', icon: ShoppingBag, show: true },
    { to: '/payments', label: 'Payments', icon: Wallet, show: true },
    { to: '/users', label: 'Users', icon: Users, show: canManageUsers },
    { to: '/settings', label: 'Settings', icon: Settings, show: true },
  ].filter((n) => n.show);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-sand-50 text-sand-900 dark:bg-[#141210] dark:text-[#f5efe8] flex flex-col lg:flex-row">
      <TopProgressBar active={isGlobalLoading} />

      {/* Offline Banner */}
      {!isOnline && (
        <div className="no-print fixed top-0 left-0 right-0 z-50 flex items-center justify-center gap-2 bg-amber-600 px-4 py-1.5 text-xs font-semibold text-white">
          <WifiOff className="h-3.5 w-3.5" />
          Offline mode – showing cached data where available.
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r bg-white dark:bg-[#191613] z-30">
        <div className="flex h-16 items-center px-5 border-b">
          <Link to="/search" className="focus:outline-none">
            <BrandLogo size="sm" showSubtitle />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <Link
            to="/orders/new"
            className="mb-4 flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-500/20 hover:bg-brand-600 transition"
          >
            <Plus className="h-4 w-4" />
            New Order
          </Link>

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-brand-50 text-brand-600 dark:bg-brand-900/25 dark:text-brand-300'
                      : 'text-sand-700 hover:bg-sand-100 dark:text-stone-400 dark:hover:bg-[#231f1b] dark:hover:text-stone-200'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t p-3 space-y-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-sand-700 hover:bg-sand-100 dark:text-stone-300 dark:hover:bg-[#231f1b]"
          >
            <span className="flex items-center gap-2.5">
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </span>
          </button>

          <div className="flex items-center gap-2.5 rounded-xl bg-sand-50 p-2.5 dark:bg-[#221e1a]">
            <EntityImage
              src={user?.profile_image}
              alt={user?.name}
              type="user"
              className="h-9 w-9 rounded-lg shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-sand-900 dark:text-white">
                {user?.name || 'User'}
              </div>
              <StatusBadge status={user?.role} className="mt-0.5 text-[10px] px-1.5 py-0" />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="rounded-lg p-1.5 text-sand-700/70 hover:bg-rose-50 hover:text-rose-600 dark:text-stone-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/45" onClick={() => setSidebarOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[82vw] bg-white dark:bg-[#191613] shadow-2xl flex flex-col">
            <div className="flex h-16 items-center justify-between px-4 border-b">
              <BrandLogo size="sm" showSubtitle />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-xl p-2 hover:bg-sand-100 dark:hover:bg-[#231f1b]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-brand-50 text-brand-600 dark:bg-brand-900/25 dark:text-brand-300'
                          : 'text-sand-700 hover:bg-sand-100 dark:text-stone-300 dark:hover:bg-[#231f1b]'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-40" />
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t p-3 space-y-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-sand-100 dark:hover:bg-[#231f1b]"
              >
                {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-white/90 px-4 backdrop-blur-md lg:hidden dark:bg-[#191613]/90">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-1.5 -ml-1.5 hover:bg-sand-100 dark:hover:bg-[#231f1b]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/search">
              <BrandLogo size="sm" />
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl p-2 hover:bg-sand-100 dark:hover:bg-[#231f1b]"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/settings" className="rounded-xl">
              <EntityImage
                src={user?.profile_image}
                alt={user?.name}
                type="user"
                className="h-8 w-8 rounded-lg"
              />
            </Link>
          </div>
        </header>

        <main
          className={`flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8 ${
            !isOnline ? 'pt-10' : ''
          }`}
        >
          <Outlet />
        </main>
      </div>

      {/* Quick Add Floating Menu (Mobile Bottom Nav "+") */}
      {quickAddOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" onClick={() => setQuickAddOpen(false)}>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px]" />
          <div
            className="fixed bottom-20 left-4 right-4 z-50 rounded-2xl border bg-white p-3 shadow-2xl dark:bg-[#1d1a17]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs font-bold uppercase tracking-wider text-sand-700/60 dark:text-stone-400 px-2 pb-2">
              Quick Actions
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  navigate('/orders/new');
                }}
                className="flex items-center gap-2.5 rounded-xl bg-brand-50 p-3 text-left text-sm font-semibold text-brand-700 dark:bg-brand-900/30 dark:text-brand-200"
              >
                <ShoppingBag className="h-4 w-4" />
                New Order
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  navigate('/clients/new');
                }}
                className="flex items-center gap-2.5 rounded-xl bg-sage-50 p-3 text-left text-sm font-semibold text-sage-600 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <Store className="h-4 w-4" />
                Add Client
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  navigate('/products/new');
                }}
                className="flex items-center gap-2.5 rounded-xl bg-amber-50 p-3 text-left text-sm font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <Package className="h-4 w-4" />
                Add Product
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  navigate('/payments');
                }}
                className="flex items-center gap-2.5 rounded-xl bg-blue-50 p-3 text-left text-sm font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
              >
                <Wallet className="h-4 w-4" />
                Payments
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="no-print fixed bottom-0 left-0 right-0 z-30 border-t bg-white/95 backdrop-blur-md pb-safe lg:hidden dark:bg-[#191613]/95">
        <div className="grid grid-cols-4 h-16">
          <NavLink
            to="/search"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                isActive ? 'text-brand-500' : 'text-sand-700/70 dark:text-stone-400'
              }`
            }
          >
            <Search className="h-5 w-5" />
            Search
          </NavLink>
          <NavLink
            to={canViewAnalytics ? '/dashboard' : '/clients'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                isActive ? 'text-brand-500' : 'text-sand-700/70 dark:text-stone-400'
              }`
            }
          >
            {canViewAnalytics ? <LayoutDashboard className="h-5 w-5" /> : <Store className="h-5 w-5" />}
            {canViewAnalytics ? 'Dashboard' : 'Clients'}
          </NavLink>
          <NavLink
            to="/orders"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                isActive || location.pathname === '/orders/new'
                  ? 'text-brand-500'
                  : 'text-sand-700/70 dark:text-stone-400'
              }`
            }
          >
            <ShoppingBag className="h-5 w-5" />
            Orders
          </NavLink>
          <button
            type="button"
            onClick={() => setQuickAddOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              quickAddOpen ? 'text-brand-500' : 'text-sand-700/70 dark:text-stone-400'
            }`}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm">
              <Plus className={`h-4 w-4 transition-transform ${quickAddOpen ? 'rotate-45' : ''}`} />
            </div>
            Add
          </button>
        </div>
      </nav>
    </div>
  );
}
