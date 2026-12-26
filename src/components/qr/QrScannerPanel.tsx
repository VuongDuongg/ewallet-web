import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { ArrowRight, Camera, ClipboardPaste, ImageUp, RotateCcw } from 'lucide-react';
import { qrApi } from '../../api/qr.api';
import type { QrParseResponse } from '../../types/api';
import { formatDateTime, formatVnd } from '../../utils/format';
import { extractApiError } from '../../utils/validation';

type ScanMode = 'camera' | 'file' | 'paste';

const CAMERA_REGION_ID = 'vwallet-qr-camera-region';
const FILE_REGION_ID = 'vwallet-qr-file-region';

export const QrScannerPanel: React.FC = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<ScanMode>('paste');
  const [pasteInput, setPasteInput] = useState('');
  const [parsing, setParsing] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<QrParseResponse | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isScanningRef = useRef(false);
  const isHandledRef = useRef(false);

  const stopCameraSafe = useCallback(async () => {
    const scanner = scannerRef.current;
    if (!scanner) {
      return;
    }
    try {
      if (isScanningRef.current) {
        isScanningRef.current = false;
        await scanner.stop();
      }
    } catch {
      // Ignore stop errors if already stopped
    }
    try {
      scanner.clear();
    } catch {
      // Ignore clear errors
    }
    scannerRef.current = null;
    setCameraActive(false);
  }, []);

  const parseQrContent = useCallback(async (qrContent: string) => {
    setError(null);
    setParsing(true);
    try {
      const res = await qrApi.parse({ qrContent: qrContent.trim() });
      setParsedResult(res);
    } catch (err) {
      setParsedResult(null);
      setError(extractApiError(err, 'Mã QR không hợp lệ').message);
    } finally {
      setParsing(false);
    }
  }, []);

  const startCamera = useCallback(async () => {
    await stopCameraSafe();
    setError(null);
    setParsedResult(null);
    isHandledRef.current = false;

    const scanner = new Html5Qrcode(CAMERA_REGION_ID);
    scannerRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          // One-shot lock: khóa ngay lập tức để camera không bắn parseQr liên tục nhiều lần/giây
          if (isHandledRef.current) {
            return;
          }
          isHandledRef.current = true;
          void stopCameraSafe().then(() => parseQrContent(decodedText));
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
      isScanningRef.current = true;
      setCameraActive(true);
    } catch (err) {
      scannerRef.current = null;
      isScanningRef.current = false;
      setCameraActive(false);
      setError(
        err instanceof Error
          ? `Không thể bật camera: ${err.message}`
          : 'Không thể truy cập camera. Bạn có thể chuyển sang tải ảnh QR hoặc dán chuỗi QR.'
      );
    }
  }, [parseQrContent, stopCameraSafe]);

  useEffect(() => {
    if (mode === 'camera') {
      void startCamera();
    } else {
      void stopCameraSafe();
    }

    return () => {
      void stopCameraSafe();
    };
  }, [mode, startCamera, stopCameraSafe]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setParsedResult(null);
    const fileScanner = new Html5Qrcode(FILE_REGION_ID);
    try {
      const decodedText = await fileScanner.scanFile(file, true);
      await parseQrContent(decodedText);
    } catch {
      setError('Không đọc được mã QR từ ảnh đã chọn. Hãy chọn ảnh rõ nét hơn.');
    } finally {
      try {
        fileScanner.clear();
      } catch {
        // Ignore cleanup failure
      }
    }
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteInput.trim()) {
      setError('Vui lòng dán nội dung mã QR');
      return;
    }
    void parseQrContent(pasteInput);
  };

  const handleProceedTransfer = () => {
    if (!parsedResult || !parsedResult.canTransfer) return;
    navigate('/transfer', {
      state: {
        receiverPhone: parsedResult.receiverPhone,
        amount: parsedResult.amount ?? undefined,
        description: parsedResult.description ?? undefined,
      },
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900">Quét hoặc nhập mã QR chuyển tiền</h3>

        <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setMode('camera')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer ${
              mode === 'camera' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Camera className="w-4 h-4" />
            Webcam
          </button>
          <button
            type="button"
            onClick={() => setMode('file')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer ${
              mode === 'file' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <ImageUp className="w-4 h-4" />
            Tải ảnh QR
          </button>
          <button
            type="button"
            onClick={() => setMode('paste')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer ${
              mode === 'paste' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <ClipboardPaste className="w-4 h-4" />
            Dán chuỗi
          </button>
        </div>

        {/* Camera Mode */}
        <div className={mode === 'camera' ? 'space-y-3' : 'hidden'}>
          <div id={CAMERA_REGION_ID} className="w-full rounded-xl overflow-hidden border border-slate-200 min-h-[240px] bg-slate-900" />
          {!cameraActive && !parsing && (
            <button
              type="button"
              onClick={() => void startCamera()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Quét lại bằng Webcam
            </button>
          )}
        </div>

        {/* Hidden DOM element needed by Html5Qrcode.scanFile */}
        <div id={FILE_REGION_ID} className="hidden" />

        {/* File Upload Mode */}
        {mode === 'file' && (
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/30 transition-colors">
            <ImageUp className="w-8 h-8 text-slate-400 mb-2" />
            <span className="text-sm font-medium text-slate-700">Chọn ảnh chứa mã QR (PNG, JPG)</span>
            <span className="text-xs text-slate-500 mt-1">Hệ thống tự đọc nội dung và xác thực chữ ký Backend</span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>
        )}

        {/* Paste URI Mode */}
        {mode === 'paste' && (
          <form onSubmit={handlePasteSubmit} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Chuỗi QR vWallet</label>
              <textarea
                rows={3}
                value={pasteInput}
                onChange={(e) => setPasteInput(e.target.value)}
                placeholder="vwallet://transfer?d=...&sig=..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={parsing}
              className="w-full px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {parsing ? 'Đang xác thực mã QR...' : 'Kiểm tra mã QR'}
            </button>
          </form>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
        )}
      </div>

      {/* Parsed QR Result Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-4">
        {parsing ? (
          <div className="py-12 text-center text-sm text-slate-500">Đang giải mã & xác thực chữ ký HMAC-SHA256...</div>
        ) : parsedResult ? (
          <>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-semibold text-slate-900">Thông tin người nhận từ QR</h4>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  {parsedResult.type === 'DYNAMIC' ? 'QR Động' : 'QR Tĩnh'}
                </span>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                <div className="flex justify-between px-4 py-2.5 text-sm">
                  <span className="text-slate-500">Người nhận</span>
                  <span className="font-semibold text-slate-900">{parsedResult.receiverName}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5 text-sm">
                  <span className="text-slate-500">Số điện thoại</span>
                  <span className="font-mono text-slate-900">{parsedResult.receiverPhone}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5 text-sm">
                  <span className="text-slate-500">Số tiền</span>
                  <span className="font-semibold text-emerald-600">
                    {parsedResult.amount ? formatVnd(parsedResult.amount) : 'Tự nhập khi chuyển'}
                  </span>
                </div>
                {parsedResult.description && (
                  <div className="flex justify-between px-4 py-2.5 text-sm">
                    <span className="text-slate-500">Nội dung</span>
                    <span className="text-slate-900">{parsedResult.description}</span>
                  </div>
                )}
                {parsedResult.expiresAt && (
                  <div className="flex justify-between px-4 py-2.5 text-sm">
                    <span className="text-slate-500">Hết hạn lúc</span>
                    <span className="text-slate-700">{formatDateTime(parsedResult.expiresAt)}</span>
                  </div>
                )}
              </div>

              {parsedResult.isSelf && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
                  Đây là mã QR nhận tiền của chính bạn. Không thể tự chuyển tiền cho mình.
                </div>
              )}
              {!parsedResult.isSelf && !parsedResult.canTransfer && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  Ví hoặc tài khoản người nhận hiện không ở trạng thái hoạt động.
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!parsedResult.canTransfer}
              onClick={handleProceedTransfer}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Tiếp tục chuyển tiền
              <ArrowRight className="w-4 h-4" />
            </button>
          </>
        ) : (
          <div className="py-12 text-center text-sm text-slate-500">
            Kết quả xác thực mã QR sẽ hiển thị ở đây trước khi chuyển sang bước nhập PIN.
          </div>
        )}
      </div>
    </div>
  );
};
