import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { notificationApi } from '../api/notification.api';
import { TransactionDetailDrawer } from '../components/transactions/TransactionDetailDrawer';
import type { NotificationResponse } from '../types/api';
import { formatDateTime } from '../utils/format';

export const NotificationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [selectedTxId, setSelectedTxId] = useState<number | null>(null);

  const listQuery = useQuery({
    queryKey: ['notifications', { page, unreadOnly }],
    queryFn: () => notificationApi.getNotifications(page, 20, unreadOnly),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationApi.markAsRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: notificationApi.markAllAsRead,
    onSuccess: (res) => {
      toast.success(`Đã đánh dấu đã đọc ${res.updatedCount} thông báo`);
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const handleOpenNotification = (notif: NotificationResponse) => {
    if (!notif.read) {
      markReadMutation.mutate(notif.id);
    }
    if (notif.transactionId !== null) {
      setSelectedTxId(notif.transactionId);
    }
  };

  const data = listQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Hộp thư thông báo</h1>
          <p className="text-sm text-slate-500">Cập nhật biến động số dư theo thời gian thực qua SSE</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUnreadOnly((prev) => !prev);
              setPage(0);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              unreadOnly
                ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            {unreadOnly ? 'Đang lọc: Chưa đọc' : 'Tất cả thông báo'}
          </button>

          <button
            type="button"
            disabled={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            Đọc tất cả
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {listQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">Đang tải thông báo...</div>
        ) : !data?.content.length ? (
          <div className="p-10 text-center space-y-2 text-slate-500">
            <Bell className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-sm">Chưa có thông báo nào.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.content.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenNotification(item)}
                className={`w-full px-6 py-4 text-left flex items-start justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer ${
                  !item.read ? 'bg-emerald-50/40' : ''
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {!item.read && <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />}
                    <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                  </div>
                  <p className="text-sm text-slate-600">{item.message}</p>
                  <div className="text-xs text-slate-400">
                    {formatDateTime(item.createdAt)}
                    {item.transactionId ? ` · Giao dịch #${item.transactionId}` : ''}
                  </div>
                </div>
                {!item.read && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                    Mới
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <TransactionDetailDrawer
        transactionId={selectedTxId}
        onClose={() => setSelectedTxId(null)}
      />
    </div>
  );
};
