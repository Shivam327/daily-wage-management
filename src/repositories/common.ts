import { executeSql } from '../db/database';

export const toBool = (value: number): boolean => value === 1;

export const fromBool = (value: boolean): number => (value ? 1 : 0);

export const mapRows = <T = any>(result: any): T[] => {
  const { rows } = result;
  if (!rows) return [];
  if (Array.isArray((rows as any)._array)) {
    return (rows as any)._array as T[];
  }
  const out: T[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    out.push(rows.item(i));
  }
  return out;
};

export { executeSql };


