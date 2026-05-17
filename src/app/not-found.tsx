import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a18]">
      <div className="text-center">
        <p
          className="text-8xl font-bold text-[#161630]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          404
        </p>
        <h1 className="mt-4 text-xl font-bold">Page not found</h1>
        <p className="mt-2 text-sm text-[#5a5a72]">
          The page you&apos;re looking for doesn&apos;t exist.
        </p>
        <Link href="/" className="inline-block mt-6">
          <Button className="bg-transparent border border-[#1e1e3a] text-[#6a6a8a] hover:border-[#34d399] hover:text-[#34d399] rounded-none">
            Go home
          </Button>
        </Link>
      </div>
    </div>
  );
}
