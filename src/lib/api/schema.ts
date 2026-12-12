import { z } from 'zod';

export const identifier = z.string().trim().toUpperCase().min(1).max(40);
export const optionalText = (max: number) => z.string().trim().max(max).nullish().transform(value => value || null);
export const searchText = z.string().trim().max(120).transform(value => value || undefined).optional();
const integer = (max: number) => z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(max));
export const pagination = { page: integer(100_000).default(1), pageSize: integer(100).default(20) };
export const historyQuery = z.strictObject(pagination);
export type Page = { page: number; pageSize: number };
