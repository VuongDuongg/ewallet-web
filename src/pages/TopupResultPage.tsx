import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, FlaskConical, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { paymentApi } from '../api/payment.api';
import { useAuth } from '../auth/AuthContext';
import { InitializingScreen } from '../auth/RouteGuards';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatVnd } from '../utils/format';
import { extractApiError } from '../utils/validation';

export const TopupResultPage: React.FC = () => {
  const { status: authStatus } = useAuth();
  const queryClient = useQueryClient();
  // Giữ nguyên chuỗi raw query từ trình duyệt (không parse/re-encode qua URLSearchParams)
  const rawSearch = typeof window !== 'undefined' ? window.location.search : '';
  const [simulating, setSimulating] = useState(false);
  const [simulateError, setSimulateError] = useState<string | null>(null);

  const returnQuery = useQuery({
    queryKey: ['vnpay-return', rawSearch],
    queryFn: () => paymentApi.verifyVnpayReturn(rawSearch),
    enabled: authStatus !== 'initializing' && Boolean(rawSearch),
    retry: false,
  });

  const parsedTxId = returnQuery.data?.transactionId ? Number(returnQuery.data.transactionId) : null;
  const txQuery = useQuery({
    queryKey: ['transaction-detail', parsedTxId],
    queryFn: () => paymentApi.getTransactionById(parsedTxId!),
    enabled: authStatus === 'authenticated' && parsedTxId !== null && Number.isFinite(parsedTxId),
    retry: false,
  });

  useEffect(() => {
    if (txQuery.data?.status === 'COMPLETED') {
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      void queryClient.invalidateQueries({ queryKey: ['transactions'] });
    }
  }, [txQuery.data?.status, queryClient]);

  if (authStatus === 'initializing') {
    return <InitializingScreen />;
  }

  const handleSimulateIpn = async () => {
    if (!parsedTxId) return;
    setSimulating(true);
    setSimulateError(null);
    try {
      const res = await paymentApi.simulateDevIpn({ transactionId: parsedTxId, success: true });
      if (res.RspCode === '00') {
        toast.success('Đã chốt giao dịch nạp tiền qua IPN (Dev)');
        await txQuery.refetch();
        void queryClient.invalidateQueries({ queryKey: ['wallet'] });
        void queryClient.invalidateQueries({ queryKey: ['transactions'] });
      } else {
        setSimulateError(`IPN trả về mã ${res.RspCode}: ${res.Message}`);
      }
    } catch (err) {
      setSimulateError(extractApiError(err, 'Không thể giả lập IPN').message);
    } finally {
      setSimulating(false);
    }
  };

  if (!rawSearch) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
          <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Thiếu tham số kết quả VNPay</h2>
          <Link to="/" className="inline-block px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const returnData = returnQuery.data;
  const dbTx = txQuery.data;
  const isCompleted = dbTx?.status === 'COMPLETED';
  const isGatewaySuccessButPendingDb = Boolean(returnData?.validSignature && returnData?.success && dbTx?.status === 'PENDING');

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-8">
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 text-center shadow-sm">
        {returnQuery.isLoading ? (
          <div className="py-8 space-y-3">
            <div className="w-10 h-10 mx-auto rounded-full border-4 border-emerald-200 border-t-emerald-600 animate-spin" />
            <p className="text-sm text-slate-600">Đang xác thực chữ ký giao dịch từ VNPay...</p>
          </div>
        ) : returnQuery.isError ? (
          <>
            <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">Không thể xác thực kết quả thanh toán</h2>
            <p className="text-sm text-rose-600">{extractApiError(returnQuery.error).message}</p>
          </>
        ) : !returnData?.validSignature || !returnData.success ? (
          <>
            <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">Thanh toán chưa thành công</h2>
            <p className="text-sm text-slate-600">{returnData?.message}</p>
          </>
        ) : isCompleted ? (
          <>
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-bold text-slate-900">Nạp tiền thành công!</h2>
            <p className="text-2xl font-bold text-emerald-600">{formatVnd(dbTx?.amount)}</p>
            <p className="text-sm text-slate-600">Số dư ví của bạn đã được cập nhật.</p>
          </>
        ) : (
          <>
            <Clock className="w-12 h-12 text-amber-500 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">Cổng VNPay đã thanh toán — đang chờ xác nhận IPN</h2>
            <p className="text-sm text-slate-600">
              Theo thiết kế an toàn 2 pha, số dư chỉ được cộng sau khi Backend nhận Webhook IPN từ VNPay.
            </p>
          </>
        )}

        {(returnData?.transactionId || dbTx) && (
          <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-left text-sm">
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-slate-500">Mã giao dịch</span>
              <span className="font-mono font-semibold">#{returnData?.transactionId || dbTx?.transactionId}</span>
            </div>
            {returnData?.responseCode && (
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-slate-500">Mã cổng VNPay</span>
                <span className="font-mono">{returnData.responseCode}</span>
              </div>
            )}
            {dbTx && (
              <div className="flex justify-between items-center px-4 py-2.5">
                <span className="text-slate-500">Trạng thái trong DB</span>
                <StatusBadge status={dbTx.status} />
              </div>
            )}
          </div>
        )}

        {import.meta.env.DEV && isGatewaySuccessButPendingDb && parsedTxId && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-left space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
              <FlaskConical className="w-4 h-4 text-amber-700" />
              Môi trường Local (Dev only)
            </div>
            <button
              type="button"
              disabled={simulating}
              onClick={() => void handleSimulateIpn()}
              className="w-full py-2 px-3 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
            >
              {simulating ? 'Đang kích hoạt IPN...' : 'Mô phỏng VNPay IPN thành công (Dev)'}
            </button>
            {simulateError && <p className="text-xs text-rose-700">{simulateError}</p>}
          </div>
        )}

        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            Về Tổng quan
          </Link>
          <Link
            to="/transactions"
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Xem lịch sử
          </Link>
        </div>
      </div>
    </div>
  );
};
