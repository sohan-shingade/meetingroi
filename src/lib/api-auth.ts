import { db } from "@/lib/db";
import { apiKeys, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";

export async function authenticateApiKey(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const key = authHeader.slice(7);

  const [apiKey] = await db.select().from(apiKeys).where(eq(apiKeys.key, key));
  if (!apiKey) return null;

  // Update last used
  await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, apiKey.id));

  const [user] = await db.select().from(users).where(eq(users.id, apiKey.userId));
  return user || null;
}
