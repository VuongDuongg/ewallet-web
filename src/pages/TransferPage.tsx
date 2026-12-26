import React, { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Send, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { transferApi } from '../api/transfer.api';
import { useAuth } from '../auth/AuthContext';
import { SetPinModal } from '../components/pin/SetPinModal';
import { useDebouncedPhoneLookup } from '../hooks/useDebouncedPhoneLookup';
import { useIdempotencyKey } from '../hooks/useIdempotencyKey';
import type { TransferResponse } from '../types/api';
import { formatDateTime, formatVnd } from '../utils/format';
import { PIN_REGEX, VN_PHONE_REGEX, extractApiError } from '../utils/validation';

interface TransferPrefillState {
  receiverPhone?: string;
  amount?: number;
  description?: string;
}

export const TransferPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();
  const prefill = (location.state as TransferPrefillState | null) || null;

  const [receiverPhone, setReceiverPhone] = useState(prefill?.receiverPhone ?? '');
  const [amount, setAmount] = useState(prefill?.amount ? String(prefill.amount) : '');
  const [description, setDescription] = useState(prefill?.description ?? '');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<TransferResponse | null>(null);
  const [showPinSetup, setShowPinSetup] = useState(false);

  const fingerprint = useMemo(
    () => `${receiverPhone.trim()}|${amount.trim()}|${description.trim()}`,
    [receiverPhone, amount, description]
  );
  const { idempotencyKey, rotateKey, handleMutationError } = useIdempotencyKey(fingerprint);
  const lookup = useDebouncedPhoneLookup(receiverPhone);

  const executeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (user && !user.hasPin) {
      setShowPinSetup(true);
      return;
    }

    if (!VN_PHONE_REGEX.test(receiverPhone.trim())) {
      setError('Số điện thoại người nhận không đúng định dạng Việt Nam');
      return;
    }
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Số tiền chuyển phải lớn hơn 0');
      return;
    }
    if (!PIN_REGEX.test(pin)) {
      setError('Mã PIN phải gồm đúng 6 chữ số');
      return;
    }

    setSubmitting(true);
    try {
      const res = await transferApi.transfer(
        {
          receiverPhone: receiverPhone.trim(),
          amount: Math.floor(parsedAmount),
          pin,
          description: description.trim() || undefined,
        },
        idempotencyKey
      );
      setReceipt(res);
      setPin('');
      rotateKey();
      toast.success('Chuyển tiền thành công');
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      void queryClient.invalidateQueries({ queryKey: ['transactions'] });
    } catch (err) {
      handleMutationError(err);
      setError(extractApiError(err, 'Không thể thực hiện chuyển tiền').message);
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Chuyển tiền thành công</h2>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatVnd(receipt.amount)}</p>
        </div>
        <div className="text-sm border border-slate-200 rounded-xl divide-y divide-slate-100 text-left">
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Mã giao dịch</span>
            <span className="font-mono font-semibold">#{receipt.transactionId}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Ví gửi → Ví nhận</span>
            <span className="font-mono">
              #{receipt.senderWalletId} → #{receipt.receiverWalletId}
            </span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Thời gian</span>
            <span>{formatDateTime(receipt.createdAt)}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setReceipt(null);
            setAmount('');
            setDescription('');
          }}
          className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 cursor-pointer"
        >
          Thực hiện giao dịch khác
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Chuyển tiền P2P</h1>
        <p className="text-sm text-slate-500">Chuyển tiền tức thì giữa các ví VWallet qua số điện thoại</p>
      </div>

      <form onSubmit={executeSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại người nhận</label>
          <input
            type="text"
            value={receiverPhone}
            onChange={(e) => setReceiverPhone(e.target.value)}
            placeholder="0987654321"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          {/* Lookup Feedback */}
          {lookup.isPhoneSyntaxValid && lookup.isFetching && (
            <p className="text-xs text-slate-500 mt-1.5">Đang kiểm tra người nhận...</p>
          )}
          {lookup.data && (
            <div
              className={`mt-2 p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                lookup.data.canReceive
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>
                <strong>{lookup.data.fullName}</strong> ({lookup.data.phoneNumber})
                {lookup.data.isSelf && ' — Đây là số điện thoại của bạn'}
                {!lookup.data.isSelf && !lookup.data.canReceive && ' — Ví người nhận chưa sẵn sàng nhận tiền'}
              </span>
            </div>
          )}
          {lookup.isError && (
            <p className="text-xs text-rose-600 mt-1.5">{extractApiError(lookup.error).message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Số tiền (VND)</label>
          <input
            type="number"
            min={1000}
            step={1000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="50000"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nội dung chuyển tiền (tùy chọn)</label>
          <input
            type="text"
            maxLength={255}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Trả tiền ăn trưa"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Mã PIN giao dịch (6 chữ số)</label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="••••••"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 tracking-widest"
          />
        </div>

        <div className="text-[11px] text-slate-400 font-mono truncate">
          Idempotency-Key: {idempotencyKey}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
        )}

        <button
          type="submit"
          disabled={submitting || lookup.data?.isSelf || (lookup.data ? !lookup.data.canReceive : false)}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Đang xử lý giao dịch...' : 'Xác nhận chuyển tiền'}
        </button>
      </form>

      <SetPinModal open={showPinSetup} onClose={() => setShowPinSetup(false)} />
    </div>
  );
};
