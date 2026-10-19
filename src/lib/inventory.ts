export type InventoryItem = {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplier: string;
  quantity: number;
  reorderLevel: number;
  unitCost: number;
  location: string;
  updatedAt: string;
};

export type InventoryInput = Omit<InventoryItem, "id" | "updatedAt">;
export type InventoryStatus = "In stock" | "Low stock" | "Out of stock";

export function getInventoryStatus(item: InventoryItem): InventoryStatus {
  if (item.quantity === 0) return "Out of stock";
  if (item.quantity <= item.reorderLevel) return "Low stock";
  return "In stock";
}

export type ApiResponse<T> = {
  data: T | null;
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  } | null;
  meta?: { page: number; pageSize: number; total: number; totalPages: number };
};

export const categories = [
  "Audio",
  "Components",
  "Displays",
  "Networking",
  "Peripherals",
  "Storage",
];
