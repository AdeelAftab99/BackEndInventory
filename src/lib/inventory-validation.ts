import { categories, type InventoryInput } from "@/lib/inventory";

const textLimits = {
  sku: 40,
  name: 100,
  category: 40,
  supplier: 100,
  location: 24,
} as const;

export function validateInventoryInput(body: unknown): {
  input?: InventoryInput;
  fields?: Record<string, string>;
} {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return { fields: { form: "Send a JSON object." } };
  const record = body as Record<string, unknown>;
  const fields: Record<string, string> = {};

  for (const [field, maxLength] of Object.entries(textLimits) as [
    keyof typeof textLimits,
    number,
  ][]) {
    const value = record[field];
    if (typeof value !== "string" || !value.trim())
      fields[field] = "This field is required.";
    else if (value.trim().length > maxLength)
      fields[field] = `Use ${maxLength} characters or fewer.`;
  }
  if (
    typeof record.category === "string" &&
    !categories.includes(record.category.trim())
  ) {
    fields.category = "Choose a supported category.";
  }
  for (const field of ["quantity", "reorderLevel"] as const) {
    if (!Number.isSafeInteger(record[field]) || Number(record[field]) < 0)
      fields[field] = "Enter a whole number of 0 or more.";
  }
  if (
    typeof record.unitCost !== "number" ||
    !Number.isFinite(record.unitCost) ||
    record.unitCost < 0 ||
    record.unitCost > 1_000_000_000
  ) {
    fields.unitCost = "Enter a valid cost between $0 and $1,000,000,000.";
  }
  if (Object.keys(fields).length) return { fields };

  return {
    input: {
      sku: String(record.sku).trim().toUpperCase(),
      name: String(record.name).trim(),
      category: String(record.category).trim(),
      supplier: String(record.supplier).trim(),
      quantity: Number(record.quantity),
      reorderLevel: Number(record.reorderLevel),
      unitCost: Number(record.unitCost),
      location: String(record.location).trim().toUpperCase(),
    },
  };
}
