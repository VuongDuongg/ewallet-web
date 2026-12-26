import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  QrCode,
  Send,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { notificationApi } from '../../api/notification.api';
import { useAuth } from '../../auth/AuthContext';
import { useSseNotifications } from '../../hooks/useSseNotifications';
import { SetPinModal } from '../pin/SetPinModal';

const NAV_ITEMS = [
  { to: '/', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/transfer', label: 'Chuyển tiền', icon: Send },
  { to: '/topup', label: 'Nạp tiền', icon: ArrowDownLeft },
  { to: '/withdraw', label: 'Rút tiền', icon: ArrowUpRight },
  { to: '/qr', label: 'Mã QR', icon: QrCode },
  { to: '/transactions', label: 'Lịch sử', icon: History },
  { to: '/notifications', label: 'Thông báo', icon: Bell },
  { to: '/settings/security', label: 'Bảo mật & PIN', icon: ShieldCheck },
];

const MOBILE_NAV_ITEMS = [
  { to: '/', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/transfer', label: 'Chuyển', icon: Send },
  { to: '/qr', label: 'Quét QR', icon: QrCode },
  { to: '/transactions', label: 'Lịch sử', icon: History },
  { to: '/settings/security', label: 'Bảo mật', icon: ShieldCheck },
];

export const AppShell: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pinModalOpen, setPinModalOpen] = useState(false);

  // Kích hoạt kết nối SSE real-time cho toàn phiên đăng nhập
  useSseNotifications();

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: notificationApi.getUnreadCount,
    staleTime: 15_000,
  });

  const unreadCount = unreadQuery.data?.unreadCount ?? 0;

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-slate-200">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-slate-900 leading-tight">VWallet</div>
            <div className="text-[11px] text-slate-500">Ví điện tử cá nhân</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.to === '/notifications' && unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-rose-500 text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="px-2">
            <div className="text-sm font-semibold text-slate-900 truncate">{user?.fullName}</div>
            <div className="text-xs text-slate-500">{user?.phoneNumber}</div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-8">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900">VWallet</span>
          </div>

          <div className="hidden lg:block text-sm text-slate-500">
            Xin chào, <span className="font-semibold text-slate-900">{user?.fullName}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Thông báo"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Đăng xuất"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* PIN Warning Banner when hasPin === false */}
        {user && !user.hasPin && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-3">
            <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2.5 text-sm text-amber-900">
                <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Tài khoản của bạn chưa thiết lập mã PIN giao dịch (6 chữ số) để chuyển tiền và rút tiền.</span>
              </div>
              <button
                type="button"
                onClick={() => setPinModalOpen(true)}
                className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer shrink-0"
              >
                Thiết lập PIN ngay
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-5 h-16">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive ? 'text-emerald-600' : 'text-slate-500'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <SetPinModal open={pinModalOpen} onClose={() => setPinModalOpen(false)} />
    </div>
  );
};
