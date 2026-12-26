import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { paymentApi } from '../api/payment.api';
import { StatusBadge } from '../components/common/StatusBadge';
import { TransactionDetailDrawer } from '../components/transactions/TransactionDetailDrawer';
import type { TransactionHistoryItemResponse, TransactionStatus, TransactionType } from '../types/api';
import { formatDateTime, formatVnd, getTransactionTypeLabel } from '../utils/format';

export const TransactionsPage: React.FC = () => {
  const [page, setPage] = useState(0);
  const [type, setType] = useState<TransactionType | ''>('');
  const [status, setStatus] = useState<TransactionStatus | ''>('');
  const [direction, setDirection] = useState<'ALL' | 'IN' | 'OUT'>('ALL');
  const [selectedItem, setSelectedItem] = useState<TransactionHistoryItemResponse | null>(null);

  const historyQuery = useQuery({
    queryKey: ['transactions', { page, type, status, direction }],
    queryFn: () =>
      paymentApi.getTransactions({
        page,
        size: 12,
        type,
        status,
        direction,
      }),
  });

  const data = historyQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Lịch sử giao dịch</h1>
        <p className="text-sm text-slate-500">Bấm vào từng giao dịch để mở chi tiết đối tác và mã ví nguồn/đích</p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Loại giao dịch</label>
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value as TransactionType | '');
              setPage(0);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          >
            <option value="">Tất cả loại</option>
            <option value="P2P_TRANSFER">Chuyển tiền P2P</option>
            <option value="TOPUP">Nạp tiền VNPay</option>
            <option value="WITHDRAW">Rút tiền ngân hàng</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Trạng thái</label>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as TransactionStatus | '');
              setPage(0);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="COMPLETED">Thành công</option>
            <option value="PENDING">Đang chờ xử lý</option>
            <option value="FAILED">Thất bại</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Chiều biến động</label>
          <select
            value={direction}
            onChange={(e) => {
              setDirection(e.target.value as 'ALL' | 'IN' | 'OUT');
              setPage(0);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          >
            <option value="ALL">Tất cả (Vào &amp; Ra)</option>
            <option value="IN">Tiền vào (+)</option>
            <option value="OUT">Tiền ra (-)</option>
          </select>
        </div>
      </div>

      {/* Table / List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {historyQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">Đang tải danh sách giao dịch...</div>
        ) : !data?.content.length ? (
          <div className="p-8 text-center text-sm text-slate-500">Không có giao dịch phù hợp bộ lọc.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.content.map((item) => {
              const isIn = item.direction === 'IN';
              return (
                <button
                  key={item.transactionId}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900">
                        {getTransactionTypeLabel(item.type)}
                      </span>
                      {item.counterpartyName && (
                        <span className="text-xs text-slate-600">
                          · {item.counterpartyName}
                          {item.counterpartyPhone ? ` (${item.counterpartyPhone})` : ''}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      #{item.transactionId} · {formatDateTime(item.createdAt)}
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

        {data && data.totalPages > 1 && (
          <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Trang {data.page + 1} / {data.totalPages} ({data.totalElements} giao dịch)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={data.first}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                aria-label="Trang trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={data.last}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                aria-label="Trang sau"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <TransactionDetailDrawer
        transactionId={selectedItem?.transactionId ?? null}
        historyItem={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
};
