import type { UserInput } from "@/lib/user";

export function validateUserInput(body: unknown): {
  input?: UserInput;
  fields?: Record<string, string>;
} {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return { fields: { form: "Send a JSON object." } };

  const record = body as Record<string, unknown>;
  const fields: Record<string, string> = {};
  const name = typeof record.name === "string" ? record.name.trim() : "";
  const email = typeof record.email === "string" ? record.email.trim() : "";

  if (!name) fields.name = "This field is required.";
  else if (name.length > 100)
    fields.name = "Use 100 characters or fewer.";

  if (!email) fields.email = "This field is required.";
  else if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  )
    fields.email = "Enter a valid email address.";

  if (Object.keys(fields).length) return { fields };

  return { input: { name, email: email.toLocaleLowerCase() } };
}
