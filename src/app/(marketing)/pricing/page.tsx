import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/stripe";

export default function PricingPage() {
  const plans = [
    { key: "free" as const, popular: false },
    { key: "team" as const, popular: true },
    { key: "company" as const, popular: false },
  ];

  return (
    <div className="pt-32 pb-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-20">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Pricing
          </p>
          <h1 className="text-4xl lg:text-5xl font-bold leading-tight">
            Simple. Transparent.
            <br />
            <span className="text-[#34d399]">No surprises.</span>
          </h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-0 border border-[#1e1e3a]">
          {plans.map(({ key, popular }, i) => {
            const plan = PLANS[key];
            return (
              <div
                key={key}
                className={`relative p-10 ${
                  i < 2 ? "border-r border-[#1e1e3a]" : ""
                } ${popular ? "bg-[#0f0f22]" : ""}`}
              >
                {popular && (
                  <div
                    className="absolute -top-px left-0 right-0 h-[2px] bg-[#34d399]"
                  />
                )}

                <div className="mb-8">
                  <h3
                    className="text-xs tracking-widest uppercase text-[#6a6a8a] mb-4"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline gap-1">
                    <span
                      className="text-5xl font-bold"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      ${plan.price}
                    </span>
                    {plan.price > 0 && (
                      <span className="text-[#5a5a72] text-sm">/seat/mo</span>
                    )}
                  </div>
                </div>

                <div
                  className="text-[#1e1e3a] text-[10px] select-none mb-8"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {"═".repeat(40)}
                </div>

                <ul className="space-y-3 mb-10">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-3 text-sm text-[#8a8aa0]"
                    >
                      <span
                        className="text-[#34d399] text-xs mt-0.5"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        +
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link href="/login" className="block">
                  <Button
                    className={`w-full rounded-none h-11 text-sm font-semibold ${
                      popular
                        ? "bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18]"
                        : "bg-transparent border border-[#1e1e3a] text-[#e8e8f0] hover:border-[#34d399] hover:text-[#34d399]"
                    }`}
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {plan.price === 0 ? "START FREE" : "START TRIAL"}
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
