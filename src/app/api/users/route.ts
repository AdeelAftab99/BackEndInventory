import { NextRequest } from "next/server";
import { fail, respond } from "@/lib/api-response";
import { createUser, listUsers, updateUsers } from "@/lib/user-store";
import { validateUserInput } from "@/lib/user-validation";

export async function GET() {
  return respond(await listUsers());
}

export async function POST(request: NextRequest) {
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

  const result = await updateUsers((users) => {
    if (users.some((user) => user.email === input.email)) return null;
    const user = createUser(input);
    users.unshift(user);
    return user;
  });

  if (!result)
    return fail(
      "EMAIL_CONFLICT",
      "A user with this email already exists.",
      409,
      {
        email: "This email address is already in use.",
      },
    );
  return respond(result, { status: 201 });
}
