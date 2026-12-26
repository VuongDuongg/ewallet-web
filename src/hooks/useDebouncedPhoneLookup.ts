import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { userApi } from '../api/user.api';
import { isValidVnPhone } from '../utils/validation';

/**
 * Chỉ debounce gọi GET /api/v1/users/lookup khi số điện thoại đã khớp chuẩn Việt Nam
 * (^(\+84|0)[35789][0-9]{8}$) để bảo vệ hạn mức 30 lần/phút trên Redis.
 */
export function useDebouncedPhoneLookup(rawPhone: string, delayMs = 400) {
  const trimmed = rawPhone.trim();
  const isPhoneSyntaxValid = isValidVnPhone(trimmed);
  const [debouncedPhone, setDebouncedPhone] = useState<string>('');

  useEffect(() => {
    if (!isPhoneSyntaxValid) {
      setDebouncedPhone('');
      return;
    }

    const timer = window.setTimeout(() => {
      setDebouncedPhone(trimmed);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [trimmed, isPhoneSyntaxValid, delayMs]);

  const query = useQuery({
    queryKey: ['user-lookup', debouncedPhone],
    queryFn: () => userApi.lookupByPhone(debouncedPhone),
    enabled: Boolean(debouncedPhone),
    staleTime: 30_000,
    retry: false,
  });

  return {
    isPhoneSyntaxValid,
    debouncedPhone,
    ...query,
  };
}
