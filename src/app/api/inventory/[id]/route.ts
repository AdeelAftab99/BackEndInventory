import { NextRequest } from "next/server";
import { fail, respond } from "@/lib/api-response";
import { listInventory, updateInventory } from "@/lib/inventory-store";
import { validateInventoryInput } from "@/lib/inventory-validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const items = await listInventory();
  const item = items.find((entry) => entry.id === id);
  if (!item) return fail("NOT_FOUND", "Inventory item was not found.", 404);
  return respond(item);
}

async function replaceInventoryItem(
  request: NextRequest,
  context: RouteContext,
) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("INVALID_JSON", "Request body must be valid JSON.", 400);
  }
  const { input, fields } = validateInventoryInput(body);
  if (!input)
    return fail(
      "VALIDATION_ERROR",
      "Check the highlighted fields and try again.",
      422,
      fields,
    );
  const { id } = await context.params;
  const result = await updateInventory((items) => {
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) return { kind: "missing" as const };
    if (
      items.some(
        (item) =>
          item.id !== id &&
          item.sku.toLocaleLowerCase() === input.sku.toLocaleLowerCase(),
      )
    )
      return { kind: "conflict" as const };
    const item = {
      ...items[index],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    items[index] = item;
    return { kind: "updated" as const, item };
  });
  if (result.kind === "missing")
    return fail("NOT_FOUND", "Inventory item was not found.", 404);
  if (result.kind === "conflict")
    return fail("SKU_CONFLICT", "An item with this SKU already exists.", 409, {
      sku: "This SKU is already in use.",
    });
  return respond(result.item);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return replaceInventoryItem(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return replaceInventoryItem(request, context);
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const result = await updateInventory((items) => {
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) return null;
    return items.splice(index, 1)[0];
  });
  if (!result) return fail("NOT_FOUND", "Inventory item was not found.", 404);
  return respond(result);
}
