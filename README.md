# VWallet Web (`ewallet-web`)

Giao diện Web cho hệ thống ví điện tử **VWallet**, xây dựng bằng **React + Vite + TypeScript + Tailwind CSS**, tích hợp song song với `ewallet-backend`.

## Yêu cầu môi trường
- Node.js >= 20
- `ewallet-backend` đang chạy tại `http://localhost:8080`

## Chạy ở môi trường phát triển (Local)
```bash
npm install
npm run dev
```
Mặc định Web chạy tại `http://localhost:5173` và proxy toàn bộ `/api/**` (bao gồm luồng SSE `/api/v1/notifications/stream`) sang `http://localhost:8080`.

## Kiểm thử & Build
```bash
npm run test
npm run build
```
