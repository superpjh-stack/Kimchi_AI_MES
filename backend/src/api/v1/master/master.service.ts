import { NotFoundError } from '../../../utils/AppError';
import { parsePagination } from '../../../utils/pagination';
import { Request } from 'express';
import {
  itemsRepository,
  partnersRepository,
  equipmentRepository,
  bomRepository,
} from './master.repository';
import type { CreateItemInput, CreatePartnerInput, CreateEquipmentInput, UpsertBomInput } from './master.validator';

// ─── Items ────────────────────────────────────────────────────────────────────

export const itemsService = {
  async findAll(req: Request) {
    const pagination = parsePagination(req);
    return itemsRepository.findAll({
      offset: pagination.offset,
      limit: pagination.limit,
      itemType: req.query.itemType as string | undefined,
      search: req.query.search as string | undefined,
    });
  },

  async findById(id: string) {
    const item = await itemsRepository.findById(id);
    if (!item) throw new NotFoundError('품목');
    return item;
  },

  async create(input: CreateItemInput) {
    return itemsRepository.create({
      item_code: input.itemCode,
      item_name: input.itemName,
      item_type: input.itemType,
      unit: input.unit,
      min_stock_qty: input.minStockQty ?? 0,
    });
  },

  async update(id: string, input: Partial<CreateItemInput>) {
    const item = await itemsRepository.update(id, {
      item_name: input.itemName,
      item_type: input.itemType,
      unit: input.unit,
      min_stock_qty: input.minStockQty,
    });
    if (!item) throw new NotFoundError('품목');
    return item;
  },

  async delete(id: string) {
    await itemsRepository.delete(id);
  },
};

// ─── Partners ────────────────────────────────────────────────────────────────

export const partnersService = {
  async findAll(req: Request) {
    const pagination = parsePagination(req);
    return partnersRepository.findAll({
      offset: pagination.offset,
      limit: pagination.limit,
      partnerType: req.query.partnerType as string | undefined,
    });
  },

  async findById(id: string) {
    const partner = await partnersRepository.findById(id);
    if (!partner) throw new NotFoundError('거래처');
    return partner;
  },

  async create(input: CreatePartnerInput) {
    return partnersRepository.create({
      partner_code: input.partnerCode,
      partner_name: input.partnerName,
      partner_type: input.partnerType,
      contact_person: input.ceo ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      address: input.address ?? null,
    });
  },

  async update(id: string, input: Partial<CreatePartnerInput>) {
    const partner = await partnersRepository.update(id, {
      partner_name: input.partnerName,
      partner_type: input.partnerType,
      contact_person: input.ceo,
      phone: input.phone,
      email: input.email,
      address: input.address,
    });
    if (!partner) throw new NotFoundError('거래처');
    return partner;
  },
};

// ─── Equipment ────────────────────────────────────────────────────────────────

export const equipmentService = {
  async findAll(req: Request) {
    const pagination = parsePagination(req);
    return equipmentRepository.findAll({
      offset: pagination.offset,
      limit: pagination.limit,
      equipmentType: req.query.equipmentType as string | undefined,
    });
  },

  async findById(id: string) {
    const equip = await equipmentRepository.findById(id);
    if (!equip) throw new NotFoundError('설비');
    return equip;
  },

  async create(input: CreateEquipmentInput) {
    return equipmentRepository.create({
      equipment_code: input.equipmentCode,
      equipment_name: input.equipmentName,
      equipment_type: input.equipmentType,
      location: input.location ?? null,
      status: 'NORMAL',
    });
  },

  async update(id: string, input: Partial<CreateEquipmentInput>) {
    const equip = await equipmentRepository.update(id, {
      equipment_name: input.equipmentName,
      equipment_type: input.equipmentType,
      location: input.location,
    });
    if (!equip) throw new NotFoundError('설비');
    return equip;
  },
};

// ─── BOM ──────────────────────────────────────────────────────────────────────

export const bomService = {
  async findByProduct(productId: string) {
    return bomRepository.findByProductId(productId);
  },

  async upsert(productId: string, input: UpsertBomInput) {
    return bomRepository.upsertBom(
      productId,
      input.components.map((c) => ({
        childItemId: c.childItemId,
        quantity: c.quantity,
        unit: c.unit,
        lossRatePct: c.lossRatePct,
      }))
    );
  },
};
