import { z } from 'zod';

const ROLES = ['EXECUTIVE', 'MANAGER', 'QUALITY_MANAGER', 'OPERATOR'] as const;

export const createUserSchema = z.object({
  email: z.string().email('유효한 이메일을 입력해주세요'),
  password: z.string().min(8, '비밀번호는 최소 8자 이상이어야 합니다'),
  name: z.string().min(1, '이름을 입력해주세요'),
  role: z.enum(ROLES, { errorMap: () => ({ message: '올바른 역할을 선택해주세요' }) }),
  phone: z.string().optional(),
  employeeNo: z.string().optional(),
  department: z.string().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().min(1, '이름을 입력해주세요').optional(),
  role: z.enum(ROLES).optional(),
  phone: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, '현재 비밀번호를 입력해주세요'),
  newPassword: z.string().min(8, '새 비밀번호는 최소 8자 이상이어야 합니다'),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
