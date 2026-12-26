import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { withdrawalApi } from '../api/withdrawal.api';
import { useAuth } from '../auth/AuthContext';
import { SetPinModal } from '../components/pin/SetPinModal';
import { useIdempotencyKey } from '../hooks/useIdempotencyKey';
import type { WithdrawalResponse } from '../types/api';
import { formatDateTime, formatVnd } from '../utils/format';
import { BANK_ACCOUNT_REGEX, BANK_CODE_REGEX, PIN_REGEX, extractApiError } from '../utils/validation';

const BANK_OPTIONS = [
  { code: 'VCB', name: 'Vietcombank (VCB)' },
  { code: 'TCB', name: 'Techcombank (TCB)' },
  { code: 'MB', name: 'MB Bank (MB)' },
  { code: 'ACB', name: 'ACB' },
  { code: 'BIDV', name: 'BIDV' },
  { code: 'CTG', name: 'VietinBank (CTG)' },
  { code: 'TPB', name: 'TPBank (TPB)' },
  { code: 'VPB', name: 'VPBank (VPB)' },
];

export const WithdrawPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [bankCode, setBankCode] = useState('VCB');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [accountHolderName, setAccountHolderName] = useState(user?.fullName ?? '');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<WithdrawalResponse | null>(null);
  const [showPinSetup, setShowPinSetup] = useState(false);

  const fingerprint = useMemo(
    () =>
      `${bankCode.trim()}|${bankAccountNumber.trim()}|${accountHolderName.trim()}|${amount.trim()}|${description.trim()}`,
    [bankCode, bankAccountNumber, accountHolderName, amount, description]
  );
  const { idempotencyKey, rotateKey, handleMutationError } = useIdempotencyKey(fingerprint);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (user && !user.hasPin) {
      setShowPinSetup(true);
      return;
    }

    if (!BANK_CODE_REGEX.test(bankCode.trim())) {
      setError('Mã ngân hàng không hợp lệ');
      return;
    }
    if (!BANK_ACCOUNT_REGEX.test(bankAccountNumber.trim())) {
      setError('Số tài khoản ngân hàng phải gồm 6-20 chữ số');
      return;
    }
    if (accountHolderName.trim().length < 2 || accountHolderName.trim().length > 100) {
      setError('Tên chủ tài khoản phải từ 2 đến 100 ký tự');
      return;
    }
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 10_000 || parsedAmount > 50_000_000) {
      setError('Số tiền rút phải nằm trong khoảng từ 10.000 đến 50.000.000 VND');
      return;
    }
    if (!PIN_REGEX.test(pin)) {
      setError('Mã PIN phải gồm đúng 6 chữ số');
      return;
    }

    setSubmitting(true);
    try {
      const res = await withdrawalApi.withdraw(
        {
          bankCode: bankCode.trim(),
          bankAccountNumber: bankAccountNumber.trim(),
          accountHolderName: accountHolderName.trim(),
          amount: Math.floor(parsedAmount),
          pin,
          description: description.trim() || undefined,
        },
        idempotencyKey
      );
      setReceipt(res);
      setPin('');
      rotateKey();
      toast.success('Rút tiền thành công');
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      void queryClient.invalidateQueries({ queryKey: ['transactions'] });
    } catch (err) {
      handleMutationError(err);
      setError(extractApiError(err, 'Không thể thực hiện rút tiền').message);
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
          <h2 className="text-xl font-bold text-slate-900">Rút tiền thành công</h2>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatVnd(receipt.amount)}</p>
        </div>
        <div className="text-sm border border-slate-200 rounded-xl divide-y divide-slate-100 text-left">
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Mã tham chiếu ngân hàng</span>
            <span className="font-mono font-semibold">{receipt.bankRef}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Ngân hàng / STK</span>
            <span className="font-mono">
              {receipt.bankCode} · {receipt.bankAccountNumber}
            </span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-slate-500">Số dư còn lại</span>
            <span className="font-semibold text-slate-900">{formatVnd(receipt.balanceAfter)}</span>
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
          Thực hiện lệnh rút mới
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Rút tiền về ngân hàng</h1>
        <p className="text-sm text-slate-500">Hạn mức mỗi lần rút: 10.000 ₫ – 50.000.000 ₫</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Ngân hàng nhận</label>
          <select
            value={bankCode}
            onChange={(e) => setBankCode(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {BANK_OPTIONS.map((bank) => (
              <option key={bank.code} value={bank.code}>
                {bank.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Số tài khoản ngân hàng</label>
          <input
            type="text"
            inputMode="numeric"
            value={bankAccountNumber}
            onChange={(e) => setBankAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 20))}
            placeholder="1234567890"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tên chủ tài khoản</label>
          <input
            type="text"
            value={accountHolderName}
            onChange={(e) => setAccountHolderName(e.target.value)}
            placeholder="NGUYEN VAN A"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Số tiền rút (VND)</label>
          <input
            type="number"
            min={10000}
            max={50000000}
            step={1000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="100000"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nội dung rút tiền (tùy chọn)</label>
          <input
            type="text"
            maxLength={255}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Rút tiền về tài khoản cá nhân"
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
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <ArrowUpRight className="w-4 h-4" />
          {submitting ? 'Đang xử lý lệnh rút...' : 'Xác nhận rút tiền'}
        </button>
      </form>

      <SetPinModal open={showPinSetup} onClose={() => setShowPinSetup(false)} />
    </div>
  );
};
