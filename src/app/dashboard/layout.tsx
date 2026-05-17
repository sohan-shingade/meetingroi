import { auth } from "@/lib/auth";
import Link from "next/link";
import {
  LayoutDashboard,
  Calendar,
  BarChart3,
  Settings,
  LogOut,
  TrendingUp,
  AlertTriangle,
  ListChecks,
  Zap,
  Users,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { HelpButton } from "@/components/help-button";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/meetings", label: "Meetings", icon: Calendar },
  { href: "/dashboard/report", label: "Reports", icon: BarChart3 },
  { href: "/dashboard/scorecard", label: "Scorecard", icon: ListChecks },
  { href: "/dashboard/analytics", label: "Analytics", icon: TrendingUp },
  { href: "/dashboard/audit", label: "Audit", icon: AlertTriangle },
  { href: "/dashboard/recommendations", label: "Actions", icon: Zap },
  { href: "/dashboard/manager", label: "Manager", icon: Users },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/dashboard/guide", label: "Guide", icon: BookOpen },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) return null;

  return (
    <div className="flex min-h-screen bg-[#0a0a18]">
      <aside className="hidden md:flex w-60 flex-col border-r border-[#1e1e3a] bg-[#0c0c1e]">
        <div className="p-6">
          <Link
            href="/dashboard"
            className="text-sm font-semibold tracking-wider"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            M/ROI
          </Link>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 text-sm text-[#6a6a8a] hover:text-[#e8e8f0] hover:bg-[#161630] transition-colors"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-[#1e1e3a]">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-none bg-[#161630] flex items-center justify-center text-xs font-semibold text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>
              {session.user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm truncate">{session.user.name}</p>
              <p className="text-xs text-[#5a5a72] truncate">
                {session.user.email}
              </p>
            </div>
            <a href="/api/auth/signout">
              <Button variant="ghost" size="icon" type="button" className="h-8 w-8 text-[#5a5a72] hover:text-[#e8e8f0]">
                <LogOut className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex flex-1 flex-col">
        <header className="md:hidden flex items-center justify-between border-b border-[#1e1e3a] px-4 h-14 bg-[#0c0c1e]">
          <Link href="/dashboard" className="text-sm font-semibold tracking-wider" style={{ fontFamily: "var(--font-mono)" }}>
            M/ROI
          </Link>
          <nav className="flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="p-2 text-[#6a6a8a] hover:text-[#e8e8f0]"
              >
                <item.icon className="h-5 w-5" />
              </Link>
            ))}
          </nav>
        </header>

        <main className="flex-1 p-6 lg:p-8 overflow-auto">{children}</main>
        <HelpButton />
      </div>
    </div>
  );
}
