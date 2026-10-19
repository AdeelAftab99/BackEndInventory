import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { InventoryInput, InventoryItem } from "@/lib/inventory";

const dataDirectory = path.join(process.cwd(), "data");
const dataPath = path.join(dataDirectory, "inventory.json");
let writeQueue: Promise<void> = Promise.resolve();

const starterItems: InventoryItem[] = [
  {
    id: "inv-001",
    sku: "AUD-2048",
    name: "Studio headphones",
    category: "Audio",
    supplier: "Northstar Supply",
    quantity: 38,
    reorderLevel: 12,
    unitCost: 84.5,
    location: "A-01-04",
    updatedAt: "2026-10-16T14:24:00.000Z",
  },
  {
    id: "inv-002",
    sku: "DSP-4410",
    name: "27-inch 4K display",
    category: "Displays",
    supplier: "Pixel Partners",
    quantity: 9,
    reorderLevel: 10,
    unitCost: 319,
    location: "B-03-02",
    updatedAt: "2026-10-16T12:08:00.000Z",
  },
  {
    id: "inv-003",
    sku: "NET-1182",
    name: "Wi-Fi 6 access point",
    category: "Networking",
    supplier: "Northstar Supply",
    quantity: 24,
    reorderLevel: 8,
    unitCost: 129.99,
    location: "C-02-01",
    updatedAt: "2026-10-15T16:42:00.000Z",
  },
  {
    id: "inv-004",
    sku: "PER-3306",
    name: "Mechanical keyboard",
    category: "Peripherals",
    supplier: "Keyline Goods",
    quantity: 4,
    reorderLevel: 8,
    unitCost: 72,
    location: "A-02-03",
    updatedAt: "2026-10-16T09:15:00.000Z",
  },
  {
    id: "inv-005",
    sku: "STO-9021",
    name: "2TB NVMe drive",
    category: "Storage",
    supplier: "Circuit House",
    quantity: 0,
    reorderLevel: 6,
    unitCost: 144.25,
    location: "D-01-02",
    updatedAt: "2026-10-14T11:30:00.000Z",
  },
  {
    id: "inv-006",
    sku: "CMP-7724",
    name: "USB-C docking station",
    category: "Components",
    supplier: "Keyline Goods",
    quantity: 16,
    reorderLevel: 5,
    unitCost: 186.75,
    location: "B-01-06",
    updatedAt: "2026-10-16T08:03:00.000Z",
  },
  {
    id: "inv-007",
    sku: "AUD-2064",
    name: "USB condenser microphone",
    category: "Audio",
    supplier: "Pixel Partners",
    quantity: 11,
    reorderLevel: 7,
    unitCost: 109,
    location: "A-01-05",
    updatedAt: "2026-10-13T15:51:00.000Z",
  },
  {
    id: "inv-008",
    sku: "NET-1260",
    name: "24-port managed switch",
    category: "Networking",
    supplier: "Circuit House",
    quantity: 7,
    reorderLevel: 7,
    unitCost: 249.5,
    location: "C-03-01",
    updatedAt: "2026-10-16T13:17:00.000Z",
  },
];

async function readItems(): Promise<InventoryItem[]> {
  try {
    return JSON.parse(await readFile(dataPath, "utf8")) as InventoryItem[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await mkdir(dataDirectory, { recursive: true });
    await writeFile(dataPath, JSON.stringify(starterItems, null, 2), "utf8");
    return starterItems;
  }
}

async function writeItems(items: InventoryItem[]): Promise<void> {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${dataPath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(items, null, 2), "utf8");
  await rename(temporaryPath, dataPath);
}

export async function listInventory(): Promise<InventoryItem[]> {
  return readItems();
}

export async function updateInventory<T>(
  update: (items: InventoryItem[]) => T | Promise<T>,
): Promise<T> {
  const operation = writeQueue.then(async () => {
    const items = await readItems();
    const result = await update(items);
    await writeItems(items);
    return result;
  });
  writeQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

export function createInventoryItem(input: InventoryInput): InventoryItem {
  return { ...input, id: randomUUID(), updatedAt: new Date().toISOString() };
}
