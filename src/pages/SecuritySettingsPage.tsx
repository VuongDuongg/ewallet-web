import React, { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { userApi } from '../api/user.api';
import { useAuth } from '../auth/AuthContext';
import { SetPinModal } from '../components/pin/SetPinModal';
import { formatDateTime } from '../utils/format';
import { PIN_REGEX, extractApiError } from '../utils/validation';

export const SecuritySettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [showPinSetup, setShowPinSetup] = useState(false);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!PIN_REGEX.test(currentPin) || !PIN_REGEX.test(newPin) || !PIN_REGEX.test(confirmNewPin)) {
      setError('Mã PIN phải gồm đúng 6 chữ số');
      return;
    }
    if (newPin !== confirmNewPin) {
      setError('Mã PIN mới xác nhận không khớp');
      return;
    }

    setSubmitting(true);
    try {
      const res = await userApi.changePin({ currentPin, newPin, confirmNewPin });
      toast.success(res.message || 'Đổi mã PIN giao dịch thành công');
      setCurrentPin('');
      setNewPin('');
      setConfirmNewPin('');
    } catch (err) {
      setError(extractApiError(err, 'Không thể đổi mã PIN').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Tài khoản &amp; Bảo mật PIN</h1>
        <p className="text-sm text-slate-500">Quản lý thông tin hồ sơ và mã PIN 6 chữ số cho giao dịch tài chính</p>
      </div>

      {/* Account Info */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Thông tin tài khoản</h2>
            <p className="text-xs text-slate-500">Đồng bộ trực tiếp từ hệ thống</p>
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-sm">
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Họ và tên</span>
            <span className="font-semibold text-slate-900">{user?.fullName}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Số điện thoại</span>
            <span className="font-mono text-slate-900">{user?.phoneNumber}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Trạng thái tài khoản</span>
            <span className="font-medium text-emerald-700">{user?.status}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Mã PIN giao dịch</span>
            <span className={`font-medium ${user?.hasPin ? 'text-emerald-600' : 'text-amber-600'}`}>
              {user?.hasPin ? 'Đã thiết lập' : 'Chưa thiết lập'}
            </span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Ngày tạo</span>
            <span className="text-slate-700">{formatDateTime(user?.createdAt)}</span>
          </div>
        </div>
      </section>

      {/* Setup or Change PIN */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {user?.hasPin ? 'Đổi mã PIN giao dịch' : 'Thiết lập mã PIN giao dịch'}
            </h2>
            <p className="text-xs text-slate-500">Nhập sai quá 5 lần sẽ tạm khóa 15 phút để bảo vệ ví</p>
          </div>
        </div>

        {!user?.hasPin ? (
          <button
            type="button"
            onClick={() => setShowPinSetup(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 cursor-pointer"
          >
            Thiết lập mã PIN ngay
          </button>
        ) : (
          <form onSubmit={handleChangePin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mã PIN hiện tại</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mã PIN mới (6 chữ số)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Xác nhận mã PIN mới</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={confirmNewPin}
                onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Đang cập nhật...' : 'Cập nhật mã PIN'}
            </button>
          </form>
        )}
      </section>

      <SetPinModal open={showPinSetup} onClose={() => setShowPinSetup(false)} />
    </div>
  );
};
