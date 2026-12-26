import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { paymentApi } from '../../api/payment.api';
import type { TransactionHistoryItemResponse } from '../../types/api';
import { formatDateTime, formatVnd, getTransactionTypeLabel } from '../../utils/format';
import { extractApiError } from '../../utils/validation';
import { StatusBadge } from '../common/StatusBadge';

interface TransactionDetailDrawerProps {
  transactionId: number | null;
  historyItem?: TransactionHistoryItemResponse | null;
  onClose: () => void;
}

export const TransactionDetailDrawer: React.FC<TransactionDetailDrawerProps> = ({
  transactionId,
  historyItem,
  onClose,
}) => {
  const detailQuery = useQuery({
    queryKey: ['transaction-detail', transactionId],
    queryFn: () => paymentApi.getTransactionById(transactionId!),
    enabled: transactionId !== null,
  });

  if (transactionId === null) {
    return null;
  }

  const tx = detailQuery.data;
  const amount = tx?.amount ?? historyItem?.amount;
  const type = tx?.type ?? historyItem?.type;
  const status = tx?.status ?? historyItem?.status;
  const createdAt = tx?.createdAt ?? historyItem?.createdAt;
  const description = tx?.description ?? historyItem?.description;
  const externalRef = tx?.externalRef ?? historyItem?.externalRef;

  const isIn = historyItem?.direction === 'IN';
  const amountSign = historyItem ? (isIn ? '+' : '-') : '';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Chi tiết giao dịch</h3>
            <p className="text-xs text-slate-500">Mã giao dịch #{transactionId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Đóng chi tiết"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {detailQuery.isLoading && !historyItem ? (
            <div className="py-12 text-center text-sm text-slate-500">Đang tải thông tin giao dịch...</div>
          ) : detailQuery.isError && !historyItem ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {extractApiError(detailQuery.error, 'Không tải được chi tiết giao dịch').message}
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-center space-y-2">
                {type && <div className="text-xs font-medium text-slate-500">{getTransactionTypeLabel(type)}</div>}
                <div
                  className={`text-2xl font-bold ${
                    historyItem ? (isIn ? 'text-emerald-600' : 'text-slate-900') : 'text-slate-900'
                  }`}
                >
                  {amountSign}
                  {formatVnd(amount)}
                </div>
                {status && (
                  <div className="pt-1">
                    <StatusBadge status={status} />
                  </div>
                )}
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl bg-white">
                <DetailRow label="Mã giao dịch" value={`#${transactionId}`} mono />
                {historyItem && (
                  <>
                    <DetailRow
                      label="Biến động"
                      value={historyItem.direction === 'IN' ? 'Tiền vào (+)' : 'Tiền ra (-)'}
                    />
                    {(historyItem.counterpartyName || historyItem.counterpartyPhone) && (
                      <DetailRow
                        label="Đối tác"
                        value={[historyItem.counterpartyName, historyItem.counterpartyPhone]
                          .filter(Boolean)
                          .join(' · ')}
                      />
                    )}
                  </>
                )}
                {tx && (
                  <>
                    <DetailRow label="Ví nguồn (senderWalletId)" value={`#${tx.senderWalletId}`} mono />
                    <DetailRow label="Ví đích (receiverWalletId)" value={`#${tx.receiverWalletId}`} mono />
                  </>
                )}
                <DetailRow label="Mã tham chiếu (externalRef)" value={externalRef || 'Không có'} mono />
                <DetailRow label="Nội dung" value={description || 'Không có'} />
                <DetailRow label="Thời gian tạo" value={formatDateTime(createdAt)} />
              </div>

              {detailQuery.isError && historyItem && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Không tải thêm được thông tin ví nguồn/đích từ máy chủ:{' '}
                  {extractApiError(detailQuery.error).message}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const DetailRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({ label, value, mono }) => (
  <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
    <span className="text-slate-500 shrink-0">{label}</span>
    <span className={`text-slate-900 text-right break-all ${mono ? 'font-mono text-xs' : 'font-medium'}`}>
      {value}
    </span>
  </div>
);
