import { db } from "@/lib/db";
import { webhooks } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";

export async function dispatchWebhook(
  userId: string,
  event: string,
  payload: Record<string, unknown>
) {
  const userWebhooks = await db
    .select()
    .from(webhooks)
    .where(and(eq(webhooks.userId, userId), eq(webhooks.active, true)));

  for (const hook of userWebhooks) {
    if (!hook.events.includes(event)) continue;
    const body = JSON.stringify({
      event,
      timestamp: new Date().toISOString(),
      data: payload,
    });
    const signature = crypto
      .createHmac("sha256", hook.secret)
      .update(body)
      .digest("hex");

    fetch(hook.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Signature": signature,
      },
      body,
    }).catch((err) =>
      console.error(`Webhook delivery failed for ${hook.url}:`, err)
    );
  }
}
