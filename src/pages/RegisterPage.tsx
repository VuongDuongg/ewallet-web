import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '../api/auth.api';
import { useAuth } from '../auth/AuthContext';
import { PASSWORD_REGEX, VN_PHONE_REGEX, extractApiError } from '../utils/validation';

const registerSchema = z.object({
  phoneNumber: z.string().trim().regex(VN_PHONE_REGEX, 'Số điện thoại không đúng định dạng Việt Nam'),
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ và tên phải từ 2 đến 100 ký tự')
    .max(100, 'Họ và tên phải từ 2 đến 100 ký tự'),
  password: z
    .string()
    .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
    .regex(PASSWORD_REGEX, 'Mật khẩu phải chứa ít nhất 1 chữ cái và 1 chữ số'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { completeAuth } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { phoneNumber: '', fullName: '', password: '' },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const auth = await authApi.register(values);
      await completeAuth(auth);
      toast.success('Đăng ký tài khoản thành công');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(extractApiError(err, 'Không thể đăng ký tài khoản').message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Wallet className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Tạo ví VWallet mới</h1>
          <p className="text-sm text-slate-500">Mở tài khoản và ví điện tử VND miễn phí</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại</label>
            <input
              type="text"
              {...register('phoneNumber')}
              placeholder="0912345678"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {errors.phoneNumber && <p className="text-xs text-rose-600 mt-1">{errors.phoneNumber.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Họ và tên</label>
            <input
              type="text"
              {...register('fullName')}
              placeholder="Nguyễn Văn A"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {errors.fullName && <p className="text-xs text-rose-600 mt-1">{errors.fullName.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu</label>
            <input
              type="password"
              {...register('password')}
              placeholder="Tối thiểu 8 ký tự, gồm chữ và số"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
          </div>

          {serverError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-emerald-600 hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
};
