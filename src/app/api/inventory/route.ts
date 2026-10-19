import { NextRequest } from "next/server";
import { fail, respond } from "@/lib/api-response";
import { getInventoryStatus, type InventoryInput } from "@/lib/inventory";
import { validateInventoryInput } from "@/lib/inventory-validation";
import {
  createInventoryItem,
  listInventory,
  updateInventory,
} from "@/lib/inventory-store";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = params.get("q")?.trim().toLocaleLowerCase() ?? "";
  const category = params.get("category") ?? "all";
  const status = params.get("status") ?? "all";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, Number.parseInt(params.get("pageSize") ?? "10", 10) || 10),
  );
  const items = await listInventory();
  const filtered = items.filter((item) => {
    const matchesQuery =
      !query ||
      [item.name, item.sku, item.category, item.supplier].some((value) =>
        value.toLocaleLowerCase().includes(query),
      );
    const matchesCategory = category === "all" || item.category === category;
    const matchesStatus =
      status === "all" || getInventoryStatus(item) === status;
    return matchesQuery && matchesCategory && matchesStatus;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  return respond(visible, undefined, {
    page,
    pageSize,
    total: filtered.length,
    totalPages,
  });
}

function validateInput(body: unknown): {
  input?: InventoryInput;
  fields?: Record<string, string>;
} {
  return validateInventoryInput(body);
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("INVALID_JSON", "Request body must be valid JSON.", 400);
  }
  const { input, fields } = validateInput(body);
  if (!input)
    return fail(
      "VALIDATION_ERROR",
      "Check the highlighted fields and try again.",
      422,
      fields,
    );

  const result = await updateInventory((items) => {
    if (
      items.some(
        (item) =>
          item.sku.toLocaleLowerCase() === input.sku.toLocaleLowerCase(),
      )
    )
      return null;
    const item = createInventoryItem(input);
    items.unshift(item);
    return item;
  });
  if (!result)
    return fail("SKU_CONFLICT", "An item with this SKU already exists.", 409, {
      sku: "This SKU is already in use.",
    });
  return respond(result, { status: 201 });
}
