import type {
  ApiResponse,
  InventoryInput,
  InventoryItem,
} from "@/lib/inventory";

export type InventorySummary = {
  itemCount: number;
  totalUnits: number;
  stockValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  categories: { name: string; count: number }[];
};

export class ApiError extends Error {
  code: string;
  fields?: Record<string, string>;

  constructor(message: string, code: string, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.fields = fields;
  }
}

async function request<T>(
  url: string,
  init?: RequestInit,
): Promise<ApiResponse<T>> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError(
      "Could not connect to InventoryHub. Check that the server is running.",
      "NETWORK_ERROR",
    );
  }
  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || payload.error) {
    throw new ApiError(
      payload.error?.message ?? "The request could not be completed.",
      payload.error?.code ?? "REQUEST_FAILED",
      payload.error?.fields,
    );
  }
  return payload;
}

export async function fetchInventory(params: URLSearchParams) {
  return request<InventoryItem[]>(`/api/inventory?${params.toString()}`);
}

export async function fetchSummary() {
  return request<InventorySummary>("/api/dashboard");
}

export async function saveInventory(input: InventoryInput, id?: string) {
  return request<InventoryItem>(
    id ? `/api/inventory/${id}` : "/api/inventory",
    {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function removeInventory(id: string) {
  return request<InventoryItem>(`/api/inventory/${id}`, { method: "DELETE" });
}
