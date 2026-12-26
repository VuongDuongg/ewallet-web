import React, { useState } from 'react';
import { QrGeneratorCard } from '../components/qr/QrGeneratorCard';
import { QrScannerPanel } from '../components/qr/QrScannerPanel';

export const QrPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'generate' | 'scan'>('generate');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Mã QR thanh toán</h1>
          <p className="text-sm text-slate-500">Tạo mã QR nhận tiền ký số hoặc quét QR để chuyển khoản nhanh</p>
        </div>
        <div className="grid grid-cols-2 p-1 bg-slate-200/70 rounded-xl w-full sm:w-64">
          <button
            type="button"
            onClick={() => setActiveTab('generate')}
            className={`py-2 text-sm font-medium rounded-lg cursor-pointer ${
              activeTab === 'generate' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Nhận tiền (Tạo QR)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('scan')}
            className={`py-2 text-sm font-medium rounded-lg cursor-pointer ${
              activeTab === 'scan' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Chuyển tiền (Quét)
          </button>
        </div>
      </div>

      {activeTab === 'generate' ? <QrGeneratorCard /> : <QrScannerPanel />}
    </div>
  );
};
