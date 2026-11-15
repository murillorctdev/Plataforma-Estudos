import { randomBytes } from 'node:crypto';

// Stable text identifiers keep existing URLs and seed references compatible.
export const createId = () => randomBytes(12).toString('hex');
export const isValidId = (value: unknown): value is string => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
