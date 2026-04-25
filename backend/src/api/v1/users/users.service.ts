import bcrypt from 'bcryptjs';
import { usersRepository } from './users.repository';
import { ConflictError, NotFoundError } from '../../../utils/AppError';
import { parsePagination } from '../../../utils/pagination';
import { Request } from 'express';

export const usersService = {
  async findAll(req: Request) {
    const pagination = parsePagination(req, 'created_at', 'DESC');
    const role = req.query.role as string | undefined;

    return usersRepository.findAll({
      page: pagination.page,
      limit: pagination.limit,
      offset: pagination.offset,
      role,
    });
  },

  async findById(id: string) {
    const user = await usersRepository.findById(id);
    if (!user) throw new NotFoundError('사용자');
    return user;
  },

  async create(input: {
    email: string;
    password: string;
    name: string;
    role: string;
    phone?: string;
    employeeNo?: string;
    department?: string;
  }) {
    const existing = await usersRepository.findByEmail(input.email);
    if (existing) throw new ConflictError('이미 사용 중인 이메일입니다');

    return usersRepository.create(input);
  },

  async update(
    id: string,
    fields: { name?: string; role?: string; phone?: string; isActive?: boolean }
  ) {
    const user = await usersRepository.findById(id);
    if (!user) throw new NotFoundError('사용자');

    const updated = await usersRepository.update(id, fields);
    if (!updated) throw new NotFoundError('사용자');
    return updated;
  },

  async delete(id: string): Promise<void> {
    const user = await usersRepository.findById(id);
    if (!user) throw new NotFoundError('사용자');
    await usersRepository.delete(id);
  },

  async changePassword(id: string, currentPassword: string, newPassword: string): Promise<void> {
    const passwordHash = await usersRepository.findPasswordHash(id);
    if (!passwordHash) throw new NotFoundError('사용자');

    const isValid = await bcrypt.compare(currentPassword, passwordHash);
    if (!isValid) throw new ConflictError('현재 비밀번호가 올바르지 않습니다');

    const hashed = await bcrypt.hash(newPassword, 12);
    await usersRepository.updatePassword(id, hashed);
  },
};
