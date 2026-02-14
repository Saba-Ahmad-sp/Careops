import { APP_NAME } from "@/lib/constants";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">

      <div className="relative z-10 w-full max-w-lg">
        {children}

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-zinc-500">
          {APP_NAME} — Unified Operations Platform
        </p>
      </div>
    </div>
  );
}
