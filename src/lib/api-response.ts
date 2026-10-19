import { NextResponse } from "next/server";
import type { ApiResponse } from "@/lib/inventory";

export function respond<T>(
  data: T,
  init?: ResponseInit,
  meta?: ApiResponse<T>["meta"],
) {
  return NextResponse.json<ApiResponse<T>>(
    { data, error: null, ...(meta ? { meta } : {}) },
    init,
  );
}

export function fail(
  code: string,
  message: string,
  status: number,
  fields?: Record<string, string>,
) {
  return NextResponse.json(
    { data: null, error: { code, message, ...(fields ? { fields } : {}) } },
    { status },
  );
}
