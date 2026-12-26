import React, { useEffect, useState } from 'react';
import { Copy, QrCode, RefreshCw } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { qrApi } from '../../api/qr.api';
import type { QrGenerateResponse } from '../../types/api';
import { formatVnd } from '../../utils/format';
import { extractApiError } from '../../utils/validation';

export const QrGeneratorCard: React.FC = () => {
  const [type, setType] = useState<'STATIC' | 'DYNAMIC'>('STATIC');
  const [amount, setAmount] = useState<string>('100000');
  const [description, setDescription] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QrGenerateResponse | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!result?.expiresAt) {
      setSecondsLeft(null);
      return;
    }

    const updateRemaining = () => {
      const diff = Math.max(0, Math.floor((new Date(result.expiresAt!).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [result?.expiresAt]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let parsedAmount: number | undefined;
    if (type === 'DYNAMIC') {
      parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount < 1000 || parsedAmount > 50_000_000) {
        setError('Số tiền QR động phải từ 1.000 đến 50.000.000 VND');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await qrApi.generate({
        type,
        amount: parsedAmount,
        description: description.trim() || undefined,
      });
      setResult(res);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tạo mã QR').message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.qrContent) return;
    try {
      await navigator.clipboard.writeText(result.qrContent);
      toast.success('Đã sao chép chuỗi QR');
    } catch {
      toast.error('Không thể sao chép chuỗi QR');
    }
  };

  const formatCountdown = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={handleGenerate} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900">Tạo mã QR nhận tiền</h3>

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setType('STATIC')}
            className={`py-2 text-sm font-medium rounded-lg cursor-pointer transition-colors ${
              type === 'STATIC' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            QR Tĩnh (Lâu dài)
          </button>
          <button
            type="button"
            onClick={() => setType('DYNAMIC')}
            className={`py-2 text-sm font-medium rounded-lg cursor-pointer transition-colors ${
              type === 'DYNAMIC' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            QR Động (Kèm số tiền)
          </button>
        </div>

        {type === 'DYNAMIC' && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Số tiền nhận (VND)</label>
            <input
              type="number"
              min={1000}
              max={50000000}
              step={1000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Ví dụ: 100000"
            />
            <p className="text-xs text-slate-500 mt-1">Hạn mức QR động: 1.000 ₫ – 50.000.000 ₫ (hiệu lực 15 phút)</p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nội dung gợi ý (tùy chọn)</label>
          <input
            type="text"
            maxLength={255}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ví dụ: Thanh toán đơn hàng"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Đang tạo mã QR...' : 'Tạo mã QR'}
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-4">
        {result ? (
          <>
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <QRCodeSVG value={result.qrContent} size={200} level="M" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-900">
                {result.receiverName} · {result.receiverPhone}
              </div>
              {result.amount ? (
                <div className="text-lg font-bold text-emerald-600">{formatVnd(result.amount)}</div>
              ) : (
                <div className="text-xs text-slate-500">Người quét tự nhập số tiền khi chuyển</div>
              )}
              {result.description && <div className="text-xs text-slate-600">Nội dung: {result.description}</div>}
              {secondsLeft !== null && (
                <div className={`text-xs font-medium ${secondsLeft > 0 ? 'text-amber-600' : 'text-rose-600'}`}>
                  {secondsLeft > 0 ? `Hết hạn sau ${formatCountdown(secondsLeft)}` : 'Mã QR động đã hết hạn'}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Sao chép chuỗi QR
            </button>
          </>
        ) : (
          <div className="py-8 space-y-2 text-slate-400">
            <QrCode className="w-12 h-12 mx-auto text-slate-300" />
            <p className="text-sm text-slate-500">Chọn loại QR và bấm "Tạo mã QR" để hiển thị mã nhận tiền.</p>
          </div>
        )}
      </div>
    </div>
  );
};
