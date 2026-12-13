import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { User, UserInput } from "@/lib/user";

const dataDirectory = path.join(process.cwd(), "data");
const dataPath = path.join(dataDirectory, "users.json");
let writeQueue: Promise<void> = Promise.resolve();

async function readUsers(): Promise<User[]> {
  try {
    return JSON.parse(await readFile(dataPath, "utf8")) as User[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await mkdir(dataDirectory, { recursive: true });
    await writeFile(dataPath, "[]", "utf8");
    return [];
  }
}

async function writeUsers(users: User[]): Promise<void> {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${dataPath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(users, null, 2), "utf8");
  await rename(temporaryPath, dataPath);
}

export async function listUsers(): Promise<User[]> {
  return readUsers();
}

export async function updateUsers<T>(
  update: (users: User[]) => T | Promise<T>,
): Promise<T> {
  const operation = writeQueue.then(async () => {
    const users = await readUsers();
    const result = await update(users);
    await writeUsers(users);
    return result;
  });
  writeQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

export function createUser(input: UserInput): User {
  const timestamp = new Date().toISOString();
  return {
    ...input,
    id: randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
