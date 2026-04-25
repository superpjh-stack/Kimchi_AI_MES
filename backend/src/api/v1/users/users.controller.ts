import { Request, Response } from 'express';
import { usersService } from './users.service';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { createUserSchema, updateUserSchema, changePasswordSchema } from './users.validator';

export const usersController = {
  findAll: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await usersService.findAll(req);
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const user = await usersService.findById(req.params.id);
    res.json({ success: true, data: user });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const input = createUserSchema.parse(req.body);
    const user = await usersService.create(input);
    res.status(201).json({ success: true, data: user });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const input = updateUserSchema.parse(req.body);
    const user = await usersService.update(req.params.id, input);
    res.json({ success: true, data: user });
  }),

  delete: asyncHandler(async (req: Request, res: Response) => {
    await usersService.delete(req.params.id);
    res.json({ success: true, data: { message: '사용자가 삭제되었습니다' } });
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const user = await usersService.findById(req.user!.id);
    res.json({ success: true, data: user });
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    await usersService.changePassword(req.user!.id, currentPassword, newPassword);
    res.json({ success: true, data: { message: '비밀번호가 변경되었습니다' } });
  }),
};
