import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2026-02-25.clover",
});

export const PLANS = {
  free: {
    name: "Free",
    price: 0,
    features: [
      "1 calendar connected",
      "7-day meeting history",
      "Basic cost tracking",
      "Weekly email report",
    ],
  },
  team: {
    name: "Team",
    priceId: "price_team",
    price: 5,
    features: [
      "Unlimited calendars",
      "30-day meeting history",
      "Team cost dashboard",
      "Post-meeting ratings",
      "Weekly team reports",
      "Export data",
    ],
  },
  company: {
    name: "Company",
    priceId: "price_company",
    price: 12,
    features: [
      "Everything in Team",
      "Unlimited history",
      "Department analytics",
      "Slack integration",
      "Custom hourly rates",
      "Priority support",
      "API access",
    ],
  },
} as const;

export async function createCheckoutSession(
  userId: string,
  email: string,
  priceId: string,
  seatCount: number = 1
) {
  const session = await stripe.checkout.sessions.create({
    customer_email: email,
    mode: "subscription",
    line_items: [
      {
        price: priceId,
        quantity: seatCount,
      },
    ],
    success_url: `${process.env.NEXTAUTH_URL}/dashboard/settings?success=true`,
    cancel_url: `${process.env.NEXTAUTH_URL}/pricing`,
    metadata: { userId },
  });

  return session;
}

export async function createBillingPortalSession(customerId: string) {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.NEXTAUTH_URL}/dashboard/settings`,
  });
  return session;
}
