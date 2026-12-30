import type { BillTemplate, BillTemplateItem } from "@/models";
import { inTransaction, seedBillTemplates } from "@/db/migrations";
import { newBillId } from "@/utils/billMath";
import { executeSql, mapRows } from "./common";

export type BillTemplateWithItems = BillTemplate & { items: BillTemplateItem[] };

const insertItem = (templateId: string, i: Omit<BillTemplateItem, "templateId"> & { id: string }) =>
  executeSql(
    `INSERT INTO bill_template_items (id, templateId, name, kind, groupLabel, sortOrder) VALUES (?, ?, ?, ?, ?, ?);`,
    [i.id, templateId, i.name.trim(), i.kind ?? "point", i.groupLabel ?? null, i.sortOrder],
  );

type NewItem = Pick<BillTemplateItem, "name" | "kind" | "groupLabel">;

const insertItems = async (templateId: string, items: NewItem[]) => {
  for (let idx = 0; idx < items.length; idx += 1) {
    await insertItem(templateId, { ...items[idx], id: newBillId("bill-tpl-item"), sortOrder: idx });
  }
};

export const BillTemplateRepository = {
  async list(): Promise<BillTemplateWithItems[]> {
    const templates = mapRows<BillTemplate>(
      await executeSql<any>("SELECT * FROM bill_templates ORDER BY sortOrder ASC, name ASC;"),
    );
    const items = await BillTemplateRepository.listItems();
    return templates.map((t) => ({ ...t, items: items.filter((i) => i.templateId === t.id) }));
  },

  async listItems(): Promise<BillTemplateItem[]> {
    return mapRows<BillTemplateItem>(
      await executeSql<any>("SELECT * FROM bill_template_items ORDER BY templateId, sortOrder ASC;"),
    );
  },

  async getFull(templateId: string): Promise<BillTemplateWithItems | null> {
    const t = mapRows<BillTemplate>(
      await executeSql<any>("SELECT * FROM bill_templates WHERE id = ?;", [templateId]),
    )[0];
    if (!t) return null;
    const items = mapRows<BillTemplateItem>(
      await executeSql<any>("SELECT * FROM bill_template_items WHERE templateId = ? ORDER BY sortOrder ASC;", [
        templateId,
      ]),
    );
    return { ...t, items };
  },

  async create(template: BillTemplate, items: NewItem[]): Promise<void> {
    await inTransaction(async () => {
      await executeSql("INSERT INTO bill_templates (id, name, sortOrder) VALUES (?, ?, ?);", [
        template.id,
        template.name.trim(),
        template.sortOrder,
      ]);
      await insertItems(template.id, items);
    });
  },

  // Replaces the whole item list.
  async update(templateId: string, updates: { name?: string; sortOrder?: number }, items?: NewItem[]): Promise<void> {
    await inTransaction(async () => {
      if (updates.name !== undefined) {
        await executeSql("UPDATE bill_templates SET name = ? WHERE id = ?;", [updates.name.trim(), templateId]);
      }
      if (updates.sortOrder !== undefined) {
        await executeSql("UPDATE bill_templates SET sortOrder = ? WHERE id = ?;", [updates.sortOrder, templateId]);
      }
      if (items) {
        await executeSql("DELETE FROM bill_template_items WHERE templateId = ?;", [templateId]);
        await insertItems(templateId, items);
      }
    });
  },

  async delete(templateId: string): Promise<void> {
    await inTransaction(async () => {
      await executeSql("DELETE FROM bill_template_items WHERE templateId = ?;", [templateId]);
      await executeSql("DELETE FROM bill_templates WHERE id = ?;", [templateId]);
    });
  },

  // Backup restore (already inside a transaction).
  async createRaw(t: BillTemplate): Promise<void> {
    await executeSql("INSERT OR REPLACE INTO bill_templates (id, name, sortOrder) VALUES (?, ?, ?);", [
      t.id,
      t.name,
      t.sortOrder,
    ]);
  },
  async createItemRaw(i: BillTemplateItem): Promise<void> {
    await executeSql(
      `INSERT OR REPLACE INTO bill_template_items (id, templateId, name, kind, groupLabel, sortOrder) VALUES (?, ?, ?, ?, ?, ?);`,
      [i.id, i.templateId, i.name, i.kind ?? "point", i.groupLabel ?? null, i.sortOrder],
    );
  },

  async clearAll(): Promise<void> {
    await executeSql("DELETE FROM bill_template_items;");
    await executeSql("DELETE FROM bill_templates;");
  },

  seedDefaults: seedBillTemplates,

  // "Save area as template": area lines (extras skipped) become template lines, quantities dropped.
  async saveFromArea(
    areaName: string,
    items: { name: string; kind: "point" | "foot" | "extra"; groupLabel?: string | null }[],
  ): Promise<BillTemplate> {
    const lines = items.filter((i) => i.kind !== "extra") as NewItem[];
    const existing = await executeSql<any>("SELECT COALESCE(MAX(sortOrder), -1) AS m FROM bill_templates;");
    const template: BillTemplate = {
      id: newBillId("bill-tpl"),
      name: areaName.trim() || "Template",
      sortOrder: ((mapRows<{ m: number }>(existing)[0]?.m ?? -1) as number) + 1,
    };
    await BillTemplateRepository.create(template, lines);
    return template;
  },
};
