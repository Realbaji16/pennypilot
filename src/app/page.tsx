import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  ShieldCheck,
  Check,
  Receipt,
  PieChart,
  Sparkles,
  Target,
  RefreshCw,
  FileText,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser } from "@/lib/session";

const features = [
  {
    icon: Receipt,
    tint: "sage",
    title: "Expense Tracking",
    desc: "Every transaction quietly sorted. No spreadsheets. No guilt.",
  },
  {
    icon: PieChart,
    tint: "terracotta",
    title: "Budget Planning",
    desc: "Set budgets that bend with real life — not rigid rules.",
  },
  {
    icon: Sparkles,
    tint: "sage",
    title: "AI Financial Insights",
    desc: "Gentle nudges that explain the why behind your money.",
  },
  {
    icon: Target,
    tint: "terracotta",
    title: "Goal Tracking",
    desc: "Save for the trip, the home, the cushion. One step at a time.",
  },
  {
    icon: RefreshCw,
    tint: "terracotta",
    title: "Subscription Tracking",
    desc: "Find the forgotten $9.99s draining your account each month.",
  },
  {
    icon: FileText,
    tint: "sage",
    title: "Financial Reports",
    desc: "Beautiful monthly recaps you'll actually want to read.",
  },
];

const stories = [
  {
    quote: "I finally understand where my money goes. It feels like therapy, but for spending.",
    name: "Maya R.",
    role: "Designer, Brooklyn",
  },
  {
    quote: "PennyPilot helped me save my first $10,000. The little nudges are everything.",
    name: "Daniel K.",
    role: "Teacher, Austin",
  },
  {
    quote: "I dread budgeting apps. This one feels calm — like Headspace for my bank account.",
    name: "Priya S.",
    role: "Engineer, London",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#ai" className="transition-colors hover:text-foreground">AI Coach</a>
            <a href="#dashboard" className="transition-colors hover:text-foreground">Dashboard</a>
            <a href="#stories" className="transition-colors hover:text-foreground">Stories</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/register">
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_15%_0%,hsl(var(--sage)/0.18),transparent_60%),radial-gradient(60%_50%_at_100%_0%,hsl(var(--terracotta)/0.14),transparent_55%)]" />
        <div className="container py-16 md:py-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-sage" />
            New · AI Coach learns your spending rhythm
          </div>
          <h1 className="mt-6 max-w-3xl font-serif text-5xl font-medium leading-[1.05] tracking-tight md:text-7xl">
            Money should feel{" "}
            <span className="italic text-sage">less stressful.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            PennyPilot helps you understand your spending, build healthier financial habits, and
            confidently plan your future — with AI insights that actually sound human.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link href="/register">
                Start free <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#dashboard">
                <Play className="h-4 w-4 fill-current" /> Watch demo
              </Link>
            </Button>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-sage" /> Bank-level encryption
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-sage" /> No credit card needed
            </span>
          </div>

          {/* Hero preview card */}
          <HeroPreview />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container py-20">
        <p className="text-sm font-medium uppercase tracking-widest text-sage">What&apos;s inside</p>
        <h2 className="mt-3 max-w-2xl font-serif text-4xl font-medium tracking-tight md:text-5xl">
          Calm tools for the messy parts of money.
        </h2>
        <p className="mt-3 max-w-xl text-lg text-muted-foreground">
          Designed to fade into your life — and show up exactly when you need them.
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group rounded-3xl border border-border/70 bg-card p-8 shadow-sm shadow-black/[0.03] transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-full ${
                  f.tint === "sage" ? "bg-sage/15 text-sage" : "bg-terracotta/15 text-terracotta"
                }`}
              >
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-serif text-xl font-medium">{f.title}</h3>
              <p className="mt-2 text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* AI Coach */}
      <section id="ai" className="bg-primary py-20 text-primary-foreground">
        <div className="container">
          <p className="text-sm font-medium uppercase tracking-widest text-primary-foreground/60">
            AI Coach
          </p>
          <h2 className="mt-3 max-w-2xl font-serif text-4xl font-medium tracking-tight md:text-5xl">
            A thoughtful second opinion, anytime.
          </h2>
          <p className="mt-3 max-w-xl text-lg text-primary-foreground/70">
            Ask anything — from &quot;can I afford this?&quot; to &quot;where did my paycheck go?&quot;
            PennyPilot answers in plain language, with specific numbers from your real life.
          </p>

          <div className="mt-10 rounded-3xl bg-background p-5 text-foreground shadow-xl md:p-8">
            <div className="flex justify-end">
              <div className="rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                Why did I spend so much this month?
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage/15 text-sage">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm">
                Your <strong>restaurant spending</strong> increased <strong>32%</strong> vs last
                month — mostly weeknight takeout. Reducing it by two meals a week would save about{" "}
                <span className="font-medium text-terracotta">$180/month</span>.
                <div className="mt-3 flex items-end gap-1.5">
                  {[40, 55, 45, 70, 65, 85, 75].map((h, i) => (
                    <div
                      key={i}
                      className="w-9 rounded-md bg-sage/70"
                      style={{ height: `${h}px` }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <div className="rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                Set a $300 weekly food budget?
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage/15 text-sage">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm">
                Done. I&apos;ll nudge you on Sundays so it stays gentle, not guilt-trippy. 🌿
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dashboard teaser */}
      <section id="dashboard" className="container py-20">
        <p className="text-sm font-medium uppercase tracking-widest text-sage">Your dashboard</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="mt-3 max-w-2xl font-serif text-4xl font-medium tracking-tight md:text-5xl">
              Everything that matters — at a glance.
            </h2>
            <p className="mt-3 max-w-xl text-lg text-muted-foreground">
              No clutter. No charts you&apos;ll never read. Just the few numbers that move your life
              forward.
            </p>
          </div>
          <Button size="lg" asChild>
            <Link href="/register">
              Open dashboard <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Net worth", value: "$84,210", sub: "+$3,420 (4.2%)" },
            { label: "Saved this month", value: "$1,240", sub: "+6 pts health" },
            { label: "Spent", value: "$2,815", sub: "Across 6 categories" },
            { label: "Goal progress", value: "76%", sub: "Kyoto in spring" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm shadow-black/[0.03]">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className="mt-2 font-serif text-3xl font-medium tracking-tight">{s.value}</p>
              <p className="mt-1 text-xs text-sage">{s.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Stories */}
      <section id="stories" className="container py-20">
        <h2 className="max-w-2xl font-serif text-4xl font-medium tracking-tight md:text-5xl">
          Money clarity, in their own words.
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {stories.map((s) => (
            <figure key={s.name} className="rounded-3xl border border-border/70 bg-card p-8 shadow-sm shadow-black/[0.03]">
              <blockquote className="font-serif text-xl leading-relaxed">
                &ldquo;{s.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage/15 font-medium text-sage">
                  {s.name[0]}
                </div>
                <div>
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.role}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container pb-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-primary px-8 py-16 text-center text-primary-foreground">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,hsl(var(--sage)/0.25),transparent)]" />
          <h2 className="relative font-serif text-4xl font-medium tracking-tight md:text-5xl">
            Begin a calmer relationship with your money.
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-primary-foreground/70">
            Free to start. No credit card. Cancel whenever — though most people don&apos;t.
          </p>
          <div className="relative mt-8 flex justify-center">
            <Button size="lg" variant="secondary" asChild>
              <Link href="/register">
                Start free <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-10">
        <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p>A calmer way to think about money. Built for real people, not spreadsheets.</p>
          <p>© {new Date().getFullYear()} PennyPilot.</p>
        </div>
      </footer>
    </div>
  );
}

function HeroPreview() {
  return (
    <div className="mt-14 rounded-3xl border border-border/70 bg-card p-6 shadow-xl shadow-black/[0.06] md:p-8">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Financial Health</p>
          <p className="mt-1 font-serif text-5xl font-medium tracking-tight">
            82<span className="text-2xl text-muted-foreground">/100</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">This month</p>
          <p className="mt-1 flex items-center gap-1 font-medium text-sage">
            <ArrowUpRight className="h-4 w-4" /> +6 pts
          </p>
        </div>
      </div>

      {/* mini area chart */}
      <svg viewBox="0 0 600 120" className="mt-6 h-28 w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--sage))" stopOpacity="0.35" />
            <stop offset="100%" stopColor="hsl(var(--sage))" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 90 C 80 80, 140 50, 220 55 S 360 30, 440 45 S 540 20, 600 25 L 600 120 L 0 120 Z"
          fill="url(#heroFill)"
        />
        <path
          d="M0 90 C 80 80, 140 50, 220 55 S 360 30, 440 45 S 540 20, 600 25"
          fill="none"
          stroke="hsl(var(--sage))"
          strokeWidth="2.5"
        />
      </svg>

      <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border/70 pt-6 sm:grid-cols-4">
        {[
          { label: "Saved", value: "$1,240" },
          { label: "Spent", value: "$2,815" },
          { label: "Goal", value: "76%" },
          { label: "Coffee budget", value: "$38 left" },
        ].map((s) => (
          <div key={s.label}>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{s.label}</p>
            <p className="mt-1 font-serif text-xl font-medium">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
