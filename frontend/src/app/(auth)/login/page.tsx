'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, Mail, Zap } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/features/auth/api';

const loginSchema = z.object({
  email: z.string().min(1, '아이디를 입력하세요'),
  password: z.string().min(1, '비밀번호를 입력하세요'),
});

type LoginFormData = z.infer<typeof loginSchema>;

const QUICK_ACCOUNTS =
  process.env.NODE_ENV !== 'production'
    ? [
        { label: '관리자', email: 'admin@kkotsuni.com', password: 'Admin1234!', color: 'bg-violet-100 text-violet-700 hover:bg-violet-200' },
        { label: '공장장', email: 'manager@kkotsuni.com', password: 'Admin1234!', color: 'bg-blue-100 text-blue-700 hover:bg-blue-200' },
        { label: '작업자', email: 'operator@kkotsuni.com', password: 'Admin1234!', color: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' },
      ]
    : [];

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const { mutateAsync: login, isPending, error } = useLogin();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data);
      router.replace('/dashboard');
    } catch {
      // error state is shown via `error` from useLogin
    }
  };

  const handleQuickLogin = async (account: typeof QUICK_ACCOUNTS[number]) => {
    setValue('email', account.email);
    setValue('password', account.password);
    try {
      await login({ email: account.email, password: account.password });
      router.replace('/dashboard');
    } catch {
      // error shown below
    }
  };

  const errorMessage =
    (error as { response?: { data?: { error?: { message?: string } } } } | null)
      ?.response?.data?.error?.message ?? null;

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
      {/* Logo */}
      <div className="text-center mb-8">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand shadow-lg shadow-brand/20 mb-4">
          <span className="text-white font-black text-3xl">K</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900">꽃순이김치</h1>
        <p className="text-sm text-brand font-semibold mt-0.5">AI MES 시스템</p>
        <p className="text-xs text-gray-500 mt-2">스마트팩토리 생산실행시스템</p>
      </div>

      {/* Quick Login — development only */}
      {QUICK_ACCOUNTS.length > 0 && (
        <>
          <div className="mb-5">
            <div className="flex items-center gap-1.5 mb-2">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              <span className="text-xs font-medium text-gray-500">퀵 로그인 (개발용)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {QUICK_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => handleQuickLogin(acc)}
                  disabled={isPending}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${acc.color}`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mb-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-2 text-xs text-gray-400">직접 입력</span>
            </div>
          </div>
        </>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="아이디 (이메일)"
          type="text"
          placeholder="example@kkotsuni.com"
          autoComplete="email"
          leftElement={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="비밀번호"
          type={showPassword ? 'text' : 'password'}
          placeholder="비밀번호를 입력하세요"
          autoComplete="current-password"
          leftElement={<Lock className="h-4 w-4" />}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="text-gray-400 hover:text-gray-600 transition-colors min-h-0 min-w-0 p-0"
              aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          error={errors.password?.message}
          {...register('password')}
        />

        {errorMessage && (
          <div className="rounded-lg bg-danger-bg border border-danger/20 px-4 py-3 text-sm text-danger">
            {errorMessage}
          </div>
        )}

        <Button
          type="submit"
          className="w-full mt-2"
          size="lg"
          isLoading={isPending}
        >
          로그인
        </Button>
      </form>

      {/* Footer */}
      <p className="mt-6 text-center text-xs text-gray-400">
        평창꽃순이김치 임직원 전용 시스템입니다.
        <br />
        계정 문의: 시스템 관리자
      </p>
    </div>
  );
}
