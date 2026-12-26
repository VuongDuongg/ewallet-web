import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { toast } from 'sonner';
import { userApi } from '../../api/user.api';
import { useAuth } from '../../auth/AuthContext';
import { PIN_REGEX, extractApiError } from '../../utils/validation';

interface SetPinModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SetPinModal: React.FC<SetPinModalProps> = ({ open, onClose, onSuccess }) => {
  const { markPinConfigured } = useAuth();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!PIN_REGEX.test(pin)) {
      setError('Mã PIN phải gồm đúng 6 chữ số');
      return;
    }
    if (pin !== confirmPin) {
      setError('Mã PIN xác nhận không khớp');
      return;
    }

    setSubmitting(true);
    try {
      const res = await userApi.setupPin({ pin, confirmPin });
      markPinConfigured();
      toast.success(res.message || 'Cài đặt mã PIN giao dịch thành công');
      setPin('');
      setConfirmPin('');
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Không thể cài đặt mã PIN').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Thiết lập mã PIN giao dịch</h3>
              <p className="text-xs text-slate-500">Cần có mã PIN 6 chữ số để chuyển tiền hoặc rút tiền</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mã PIN mới (6 chữ số)</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 tracking-widest"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Xác nhận mã PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 tracking-widest"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Để sau
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Đang lưu...' : 'Xác nhận cài PIN'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
