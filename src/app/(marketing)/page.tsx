import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AsciiHourglass } from "@/components/ascii-hourglass";
import { ParallaxSection } from "@/components/parallax-section";
import { LandingStats } from "./landing-stats";
import { ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <div>
      {/* Hero — full viewport with ASCII hourglass */}
      <section className="relative h-screen flex flex-col justify-end overflow-hidden">
        <AsciiHourglass />

        {/* Hero content overlaid */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 pb-16 lg:pb-24">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
            <div>
              <h1
                className="text-5xl sm:text-7xl lg:text-[5.5rem] font-bold tracking-tight leading-[0.95]"
                style={{ fontFamily: "var(--font-sans)" }}
              >
                YOUR MEETINGS
                <br />
                HAVE A{" "}
                <span className="text-[#34d399]">PRICE TAG.</span>
              </h1>
              <p className="mt-6 text-lg text-[#6a6a8a] max-w-md leading-relaxed">
                Find out which ones are worth it. Track cost per meeting,
                collect ratings, kill the ones that should be emails.
              </p>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-4">
              <Link href="/login">
                <Button className="bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18] font-semibold h-12 px-8 text-base rounded-none">
                  Connect Google Calendar
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <p
                className="text-xs text-[#5a5a72]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                Free tier. No credit card. Read-only access.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom divider */}
        <div
          className="relative z-10 text-[#1e1e3a] text-[10px] leading-none overflow-hidden select-none px-6"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {"\u2550".repeat(200)}
        </div>
      </section>

      {/* How it works — staggered parallax on each feature */}
      <section className="py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-12 gap-16 lg:gap-8">
            {/* Left heading — scrolls slower, stays visible longer */}
            <div className="lg:col-span-4 lg:sticky lg:top-32 lg:self-start">
              <ParallaxSection speed={0.7} fade>
                <p
                  className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  How it works
                </p>
                <h2 className="text-3xl lg:text-4xl font-bold leading-tight">
                  Stop guessing.
                  <br />
                  Start measuring.
                </h2>
              </ParallaxSection>
            </div>

            <div className="lg:col-span-8 lg:col-start-6">
              <div className="space-y-16">
                {[
                  {
                    num: "01",
                    title: "CALCULATE",
                    desc: "Connect your Google Calendar. We calculate the cost of every meeting \u2014 attendees times duration times hourly rate. No guesswork.",
                    stat: "$29K",
                    statLabel: "avg annual meeting cost per employee (industry data)",
                    parallaxSpeed: 0.8,
                  },
                  {
                    num: "02",
                    title: "RATE",
                    desc: "After each meeting, rate it 1\u20135. One click from your email. Flag meetings that could have been an email. Takes two seconds.",
                    stat: "55%",
                    statLabel: "of remote workers say most meetings could be emails (Flowtrace 2025)",
                    parallaxSpeed: 0.75,
                  },
                  {
                    num: "03",
                    title: "REPORT",
                    desc: "Weekly reports land in your inbox every Monday. Cost trends, average ratings, your could-be-email percentage. Share with your team.",
                    stat: "71%",
                    statLabel: "productivity increase when companies cut low-value meetings (MIT Sloan)",
                    parallaxSpeed: 0.7,
                  },
                ].map((item) => (
                  <ParallaxSection key={item.num} speed={item.parallaxSpeed} fade>
                    <div className="group">
                      <div className="flex items-start gap-6">
                        <span
                          className="text-[#34d399] text-sm shrink-0 mt-1"
                          style={{ fontFamily: "var(--font-mono)" }}
                        >
                          {item.num}
                        </span>
                        <div className="flex-1">
                          <h3
                            className="text-xl font-semibold tracking-wide mb-3"
                            style={{ fontFamily: "var(--font-mono)" }}
                          >
                            {item.title}
                          </h3>
                          <p className="text-[#6a6a8a] leading-relaxed max-w-lg">
                            {item.desc}
                          </p>
                          <div className="mt-6 flex items-baseline gap-3">
                            <span
                              className="text-4xl font-bold text-[#34d399]"
                              style={{ fontFamily: "var(--font-mono)" }}
                            >
                              {item.stat}
                            </span>
                            <span className="text-xs text-[#5a5a72]">
                              {item.statLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div
                        className="mt-8 text-[#1e1e3a] text-[10px] select-none"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {"\u2500".repeat(120)}
                      </div>
                    </div>
                  </ParallaxSection>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats row — big monospace numbers */}
      <ParallaxSection speed={0.6} fade className="py-24 px-6 border-t border-[#1e1e3a]">
        <div className="max-w-7xl mx-auto">
          <LandingStats />
        </div>
      </ParallaxSection>

      {/* Testimonial — slower parallax for weight */}
      <ParallaxSection speed={0.55} fade className="py-24 px-6 border-t border-[#1e1e3a]">
        <div className="max-w-4xl mx-auto">
          <blockquote>
            <p className="text-2xl lg:text-3xl font-medium leading-relaxed">
              &ldquo;I had no idea how much my calendar was actually costing me
              until I saw the numbers. MeetingROI showed me I was spending{" "}
              <span
                className="text-[#34d399]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                $5,000+ a year
              </span>{" "}
              on recurring meetings I didn&rsquo;t need to be in. I cut three of
              them in the first week. The &lsquo;could be an email&rsquo; flag
              alone paid for itself.&rdquo;
            </p>
            <footer className="mt-8">
              <p
                className="text-sm text-[#5a5a72]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                &mdash; Sohan, Founder
              </p>
            </footer>
          </blockquote>
        </div>
      </ParallaxSection>

      {/* Final CTA — normal speed so it feels grounded */}
      <section className="py-32 px-6 border-t border-[#1e1e3a]">
        <ParallaxSection speed={0.9}>
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div>
              <h2 className="text-4xl lg:text-5xl font-bold leading-tight">
                Ready to see what your
                <br />
                meetings really cost?
              </h2>
              <p className="mt-4 text-[#6a6a8a]">
                30 seconds to connect. Instant cost analysis.
              </p>
            </div>
            <Link href="/login">
              <Button className="bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18] font-semibold h-14 px-10 text-lg rounded-none">
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </ParallaxSection>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1e1e3a] py-8 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p
            className="text-xs text-[#5a5a72]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            &copy; 2026 MeetingROI
          </p>
          <div
            className="flex gap-8 text-xs text-[#5a5a72]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            <Link href="/pricing" className="hover:text-[#6a6a8a] transition-colors">
              Pricing
            </Link>
            <a href="#" className="hover:text-[#6a6a8a] transition-colors">
              Privacy
            </a>
            <a href="#" className="hover:text-[#6a6a8a] transition-colors">
              Terms
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
