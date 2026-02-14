import Link from "next/link";
import {
  CalendarDays,
  MessageSquare,
  LayoutDashboard,
  ArrowRight,
  FileText,
  Package,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/constants";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-black/60 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
              C
            </div>
            <span className="text-lg font-semibold">{APP_NAME}</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 py-20 md:py-32">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 inline-flex items-center rounded-full border px-3 py-1 text-sm text-muted-foreground">
              Built for service businesses
            </div>
            <h1 className="max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
              One platform to run your{" "}
              <span className="text-primary">entire business</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              Stop juggling disconnected tools. Manage leads, bookings,
              communication, forms, and inventory from a single dashboard.
            </p>
            <div className="mt-8 flex gap-4">
              <Link href="/signup">
                <Button size="lg" className="gap-2">
                  Get Started Free
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="border-t border-white/[0.08] bg-black/30 backdrop-blur-sm">
          <div className="mx-auto max-w-5xl px-4 py-20">
            <h2 className="mb-12 text-center text-3xl font-bold">
              Everything you need in one place
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col items-center rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-6 text-center">
                <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-primary/10">
                  <CalendarDays className="size-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">
                  Smart Bookings
                </h3>
                <p className="text-sm text-muted-foreground">
                  Public booking pages, availability management, automated
                  confirmations and email reminders.
                </p>
              </div>
              <div className="flex flex-col items-center rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-6 text-center">
                <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-primary/10">
                  <MessageSquare className="size-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">
                  Unified Inbox
                </h3>
                <p className="text-sm text-muted-foreground">
                  All customer communication in one place. Email replies
                  sent directly from the inbox to clients.
                </p>
              </div>
              <div className="flex flex-col items-center rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-6 text-center">
                <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-primary/10">
                  <FileText className="size-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">
                  Intake Forms
                </h3>
                <p className="text-sm text-muted-foreground">
                  Auto-send intake forms after bookings. Clients fill them
                  online before their appointment.
                </p>
              </div>
              <div className="flex flex-col items-center rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-6 text-center">
                <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-primary/10">
                  <Users className="size-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">
                  Lead Management
                </h3>
                <p className="text-sm text-muted-foreground">
                  Track every contact from first inquiry to loyal client.
                  Public contact forms capture leads automatically.
                </p>
              </div>
              <div className="flex flex-col items-center rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-6 text-center">
                <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-primary/10">
                  <Package className="size-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">
                  Inventory Tracking
                </h3>
                <p className="text-sm text-muted-foreground">
                  Monitor supplies and equipment. Get alerts when stock
                  runs low so you never run out.
                </p>
              </div>
              <div className="flex flex-col items-center rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-6 text-center">
                <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-primary/10">
                  <LayoutDashboard className="size-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">
                  Live Dashboard
                </h3>
                <p className="text-sm text-muted-foreground">
                  Real-time overview of bookings, leads, forms, and alerts.
                  Everything updates instantly.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] py-6">
        <div className="mx-auto max-w-5xl px-4 text-center text-sm text-muted-foreground">
          {APP_NAME} — Unified Operations Platform for Service Businesses
        </div>
      </footer>
    </div>
  );
}
