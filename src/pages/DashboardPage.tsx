import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, QrCode, Send } from 'lucide-react';
import { paymentApi } from '../api/payment.api';
import { walletApi } from '../api/wallet.api';
import { StatusBadge } from '../components/common/StatusBadge';
import { TransactionDetailDrawer } from '../components/transactions/TransactionDetailDrawer';
import type { TransactionHistoryItemResponse } from '../types/api';
import { formatDateTime, formatVnd, getTransactionTypeLabel } from '../utils/format';

export const DashboardPage: React.FC = () => {
  const [hideBalance, setHideBalance] = useState(false);
  const [selectedItem, setSelectedItem] = useState<TransactionHistoryItemResponse | null>(null);

  const walletQuery = useQuery({
    queryKey: ['wallet'],
    queryFn: walletApi.getMyWallet,
  });

  const recentTxQuery = useQuery({
    queryKey: ['transactions', 'recent'],
    queryFn: () => paymentApi.getTransactions({ page: 0, size: 5 }),
  });

  return (
    <div className="space-y-6">
      {/* Balance Hero Card */}
      <section className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-6 sm:p-7 shadow-sm space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs uppercase tracking-wider text-emerald-100 font-medium">Số dư khả dụng</div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight">
              {walletQuery.isLoading
                ? 'Đang tải...'
                : hideBalance
                  ? '•••••••• ₫'
                  : formatVnd(walletQuery.data?.balance)}
            </div>
            {walletQuery.data && (
              <div className="text-xs text-emerald-100">
                Mã ví #{walletQuery.data.walletId} · Trạng thái: {walletQuery.data.status}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setHideBalance((prev) => !prev)}
            className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
            aria-label="Ẩn/hiện số dư"
          >
            {hideBalance ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <QuickAction to="/topup" icon={ArrowDownLeft} label="Nạp tiền" />
          <QuickAction to="/transfer" icon={Send} label="Chuyển tiền" />
          <QuickAction to="/withdraw" icon={ArrowUpRight} label="Rút tiền" />
          <QuickAction to="/qr" icon={QrCode} label="Mã QR" />
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Giao dịch gần đây</h2>
          <Link to="/transactions" className="text-sm font-medium text-emerald-600 hover:underline">
            Xem tất cả
          </Link>
        </div>

        {recentTxQuery.isLoading ? (
          <div className="p-6 text-sm text-slate-500 text-center">Đang tải lịch sử giao dịch...</div>
        ) : !recentTxQuery.data?.content.length ? (
          <div className="p-8 text-sm text-slate-500 text-center">Chưa có giao dịch nào trong ví.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentTxQuery.data.content.map((item) => {
              const isIn = item.direction === 'IN';
              return (
                <button
                  key={item.transactionId}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {getTransactionTypeLabel(item.type)}
                      {item.counterpartyName ? ` · ${item.counterpartyName}` : ''}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {formatDateTime(item.createdAt)}
                      {item.description ? ` · ${item.description}` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <div className={`text-sm font-bold ${isIn ? 'text-emerald-600' : 'text-slate-900'}`}>
                      {isIn ? '+' : '-'}
                      {formatVnd(item.amount)}
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <TransactionDetailDrawer
        transactionId={selectedItem?.transactionId ?? null}
        historyItem={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
};

const QuickAction: React.FC<{ to: string; icon: React.ComponentType<{ className?: string }>; label: string }> = ({
  to,
  icon: Icon,
  label,
}) => (
  <Link
    to={to}
    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-medium transition-colors"
  >
    <Icon className="w-4 h-4" />
    <span>{label}</span>
  </Link>
);
