import { NextRequest } from "next/server";
import { fail, respond } from "@/lib/api-response";
import { listUsers, updateUsers } from "@/lib/user-store";
import { validateUserInput } from "@/lib/user-validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const users = await listUsers();
  const match = users.find((user) => user.id === id);
  if (!match) return fail("NOT_FOUND", "User was not found.", 404);
  return respond(match);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  const { input, fields } = validateUserInput(body);
  if (!input)
    return fail(
      "VALIDATION_ERROR",
      "Check the highlighted fields and try again.",
      422,
      fields,
    );

  const { id } = await context.params;
  const result = await updateUsers((users) => {
    const index = users.findIndex((user) => user.id === id);
    if (index < 0) return { kind: "missing" as const };
    if (users.some((user) => user.id !== id && user.email === input.email))
      return { kind: "conflict" as const };

    const user = {
      ...users[index],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    users[index] = user;
    return { kind: "updated" as const, user };
  });

  if (result.kind === "missing")
    return fail("NOT_FOUND", "User was not found.", 404);
  if (result.kind === "conflict")
    return fail(
      "EMAIL_CONFLICT",
      "A user with this email already exists.",
      409,
      {
        email: "This email address is already in use.",
      },
    );
  return respond(result.user);
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const result = await updateUsers((users) => {
    const index = users.findIndex((user) => user.id === id);
    if (index < 0) return null;
    return users.splice(index, 1)[0];
  });
  if (!result) return fail("NOT_FOUND", "User was not found.", 404);
  return respond(result);
}
