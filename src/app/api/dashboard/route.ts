import { respond } from "@/lib/api-response";
import { getInventoryStatus } from "@/lib/inventory";
import { listInventory } from "@/lib/inventory-store";

export async function GET() {
  const items = await listInventory();
  const categories = new Map<string, number>();
  for (const item of items)
    categories.set(item.category, (categories.get(item.category) ?? 0) + 1);
  return respond({
    itemCount: items.length,
    totalUnits: items.reduce((sum, item) => sum + item.quantity, 0),
    stockValue: items.reduce(
      (sum, item) => sum + item.quantity * item.unitCost,
      0,
    ),
    lowStockCount: items.filter(
      (item) => getInventoryStatus(item) === "Low stock",
    ).length,
    outOfStockCount: items.filter(
      (item) => getInventoryStatus(item) === "Out of stock",
    ).length,
    categories: [...categories.entries()].map(([name, count]) => ({
      name,
      count,
    })),
  });
}
