import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">

      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-white font-bold text-lg text-black">
              C
            </div>
          </Link>
        </div>

        {children}

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-zinc-500">
          {APP_NAME} — Unified Operations Platform
        </p>
      </div>
    </div>
  );
}
