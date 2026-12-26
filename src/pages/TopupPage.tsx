import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, CheckCircle2, ExternalLink, FlaskConical } from 'lucide-react';
import { toast } from 'sonner';
import { paymentApi } from '../api/payment.api';
import type { TopupResponse } from '../types/api';
import { formatVnd } from '../utils/format';
import { extractApiError } from '../utils/validation';

const PRESET_AMOUNTS = [50_000, 100_000, 200_000, 500_000, 1_000_000];

export const TopupPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('100000');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<TopupResponse | null>(null);
  const [simulatedSuccess, setSimulatedSuccess] = useState(false);

  const handleInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSimulatedSuccess(false);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 10_000 || parsedAmount > 50_000_000) {
      setError('Số tiền nạp phải nằm trong khoảng từ 10.000 đến 50.000.000 VND');
      return;
    }

    setLoading(true);
    try {
      const res = await paymentApi.initiateTopup({
        amount: Math.floor(parsedAmount),
        description: description.trim() || undefined,
        clientType: 'WEB',
      });
      setPendingOrder(res);
    } catch (err) {
      setError(extractApiError(err, 'Không thể khởi tạo giao dịch nạp tiền').message);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateDevIpn = async () => {
    if (!pendingOrder) return;
    setSimulating(true);
    setError(null);
    try {
      const res = await paymentApi.simulateDevIpn({
        transactionId: pendingOrder.transactionId,
        success: true,
      });
      if (res.RspCode === '00') {
        setSimulatedSuccess(true);
        toast.success('Đã giả lập IPN thành công và cộng số dư vào ví');
        void queryClient.invalidateQueries({ queryKey: ['wallet'] });
        void queryClient.invalidateQueries({ queryKey: ['transactions'] });
      } else {
        setError(`IPN trả về mã ${res.RspCode}: ${res.Message}`);
      }
    } catch (err) {
      setError(extractApiError(err, 'Không thể giả lập VNPay IPN').message);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Nạp tiền qua VNPay</h1>
        <p className="text-sm text-slate-500">Hạn mức mỗi lần nạp: 10.000 ₫ – 50.000.000 ₫</p>
      </div>

      {!pendingOrder ? (
        <form onSubmit={handleInitiate} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Chọn nhanh mệnh giá</label>
            <div className="flex flex-wrap gap-2">
              {PRESET_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(String(val))}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                    Number(amount) === val
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {formatVnd(val)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Số tiền nạp (VND)</label>
            <input
              type="number"
              min={10000}
              max={50000000}
              step={1000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nội dung nạp (tùy chọn)</label>
            <input
              type="text"
              maxLength={255}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nạp tiền vào ví qua VNPay"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <ArrowDownLeft className="w-4 h-4" />
            {loading ? 'Đang khởi tạo lệnh nạp...' : 'Tạo giao dịch nạp tiền'}
          </button>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          {simulatedSuccess ? (
            <div className="text-center space-y-3 py-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Nạp tiền thành công!</h2>
              <p className="text-sm text-slate-600">
                Giao dịch <span className="font-mono font-semibold">#{pendingOrder.transactionId}</span> đã được ghi nhận số dư.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <div className="text-xs font-medium text-amber-600 uppercase">Đang chờ thanh toán</div>
                <h2 className="text-lg font-bold text-slate-900">
                  Lệnh nạp #{pendingOrder.transactionId} · {formatVnd(Number(amount))}
                </h2>
                <p className="text-sm text-slate-500">
                  Chuyển hướng sang cổng VNPay Sandbox để thanh toán. Giao dịch sẽ tự hết hạn sau 30 phút nếu chưa thanh toán.
                </p>
              </div>

              <a
                href={pendingOrder.paymentUrl}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                Thanh toán qua cổng VNPay Sandbox
                <ExternalLink className="w-4 h-4" />
              </a>

              {/* Dev Guard: chỉ hiển thị nút mô phỏng IPN ở môi trường dev local */}
              {import.meta.env.DEV && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                    <FlaskConical className="w-4 h-4 text-amber-700" />
                    Công cụ Demo Local (Dev only — không xuất hiện ở production)
                  </div>
                  <p className="text-xs text-amber-800">
                    Trên localhost không có IP public để VNPay tự gọi Webhook IPN. Bạn có thể bấm nút dưới để kích hoạt Backend ký và gọi đúng luồng IPN + Sổ cái + Kafka/SSE.
                  </p>
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={() => void handleSimulateDevIpn()}
                    className="w-full py-2 px-3 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                  >
                    {simulating ? 'Đang xử lý IPN...' : 'Mô phỏng VNPay IPN thành công (Dev)'}
                  </button>
                </div>
              )}
            </>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
          )}

          <button
            type="button"
            onClick={() => {
              setPendingOrder(null);
              setSimulatedSuccess(false);
              setError(null);
            }}
            className="w-full py-2 px-4 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Tạo giao dịch nạp tiền mới
          </button>
        </div>
      )}
    </div>
  );
};
