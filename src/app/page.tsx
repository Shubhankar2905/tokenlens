import Link from "next/link";
import Image from "next/image";
import {
  ArrowDownRight, ArrowRight, BarChart3, Check, ChevronDown, GitBranch,
  Layers3, ListChecks, MessageSquareText, Share2, Sparkles, Zap,
} from "lucide-react";
import { calculateTotalCost } from "@/app/lib/calculator";
import { models } from "@/app/data/models";
import { providers } from "@/app/constants/workform";
import { workloadSchema } from "@/app/types/workload";

const steps = [
  {
    icon: MessageSquareText,
    title: "Describe your workload",
    text: "Enter your model, traffic and token counts manually, or tell AI how you use your LLMs in plain English.",
  },
  {
    icon: ListChecks,
    title: "Review and compare",
    text: "Check the extracted fields, choose your quality requirements and compare the available savings strategies.",
  },
  {
    icon: Share2,
    title: "Share your results",
    text: "See your monthly costs, annual savings and recommended changes. Share a report with your team, without an email address.",
  },
];

const levers = [
  { icon: Layers3, title: "Model downgrade", text: "Find lower-cost models that meet your selected quality tier." },
  { icon: Zap, title: "Prompt caching", text: "Estimate savings from reusing repeated input and system prompts." },
  { icon: ListChecks, title: "Batch processing", text: "Use discounted batch pricing for work that can wait up to 24 hours." },
  { icon: GitBranch, title: "Model routing", text: "Send simpler requests to a smaller model and keep harder tasks on your current model." },
];

const faqs = [
  { question: "Is my data stored?", answer: "Manual drafts are saved in your browser. AI intake sends your description to Groq. If you save a report, its model, volume and cost figures are stored in Neon. Email and company details are kept separate from public reports. Anyone with the public link can view the report, so avoid including confidential data." },
  { question: "How accurate is this?", answer: "Costs are calculated from a dated catalogue of published prices, using the workload you provide. Actual savings depend on cache hits, usage, model quality and commercial terms. Treat recommendations as estimates and validate them before changing production models." },
  { question: "Do I need an account or API key?", answer: "No. The calculator works without registration or a personal API key. Optional AI intake uses TokenLens's server-side key and may be temporarily unavailable or rate-limited." },
  { question: "Does TokenLens change my production models?", answer: "No. It shows potential cost reductions and explains the assumptions. You decide whether to test or implement the recommended changes." },
  { question: "What if my stack is already efficient?", answer: "TokenLens shows the estimated savings honestly, even when they are small or zero. For opportunities below $50 per month, you can register interest in future price-drop updates. Automatic price monitoring is not yet available." },
];

const formatMoney = (amount: number) => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
}).format(amount);

// A real calculation from the existing engine, not a customer result or a promise.
const exampleWorkload = workloadSchema.parse({
  id: "landing-example",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  monthlyRequests: 100_000,
  inputTokens: 2_000,
  outputTokens: 200,
  taskType: "chat",
  qualityRequirement: "frontier",
  repeatedPrefixPercentage: 50,
  batchEligiblePercentage: 25,
});
const example = calculateTotalCost([exampleWorkload], false);

function ExampleReport() {
  return (
    <div className="relative rounded-3xl border bg-card p-3 shadow-2xl shadow-blue-950/10 sm:p-5 dark:shadow-black/30">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-2 pb-4 sm:px-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300"><BarChart3 className="size-5" aria-hidden="true" /></span>
          <div>
            <p className="text-sm font-semibold">Savings report</p>
            <p className="text-xs text-muted-foreground">Example workload</p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">{example.savingsPercentage.toFixed(1)}% less spend</span>
      </div>
      <div className="px-2 py-5 sm:px-3 sm:py-6">
        <p className="text-sm font-medium text-muted-foreground">Estimated annual savings</p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-4xl font-semibold tracking-[-0.055em] tabular-nums text-emerald-700 sm:text-5xl dark:text-emerald-400">{formatMoney(example.totalSavings * 12)}</p>
          <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"><ArrowDownRight className="size-4" aria-hidden="true" /> {formatMoney(example.totalSavings)}/mo</span>
        </div>
        <div className="mt-6 space-y-4">
          <div>
            <div className="mb-2 flex justify-between gap-3 text-sm"><span className="text-muted-foreground">Current monthly cost</span><span className="font-semibold tabular-nums">{formatMoney(example.totalBaselineCost)}</span></div>
            <div className="h-3 overflow-hidden rounded-sm bg-muted"><div className="h-full w-full rounded-sm bg-slate-400 dark:bg-slate-500" /></div>
          </div>
          <div>
            <div className="mb-2 flex justify-between gap-3 text-sm"><span className="text-muted-foreground">Optimized monthly cost</span><span className="font-semibold tabular-nums">{formatMoney(example.totalOptimizedCost)}</span></div>
            <div className="h-3 overflow-hidden rounded-sm bg-muted"><div className="h-full rounded-sm bg-[#0C5DFF]" style={{ width: `${example.totalOptimizedCost / example.totalBaselineCost * 100}%` }} /></div>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:gap-3">
          <div className="rounded-xl border bg-muted/30 p-3"><p className="text-xs text-muted-foreground">Caching savings</p><p className="mt-1 text-lg font-semibold tabular-nums">{formatMoney(example.totalCachingSavings)}<span className="text-xs font-normal text-muted-foreground">/mo</span></p></div>
          <div className="rounded-xl border bg-muted/30 p-3"><p className="text-xs text-muted-foreground">Batch savings</p><p className="mt-1 text-lg font-semibold tabular-nums">{formatMoney(example.totalBatchSavings)}<span className="text-xs font-normal text-muted-foreground">/mo</span></p></div>
        </div>
      </div>
      <div className="rounded-xl border bg-muted/30 px-3 py-3 text-xs leading-relaxed text-muted-foreground sm:px-4">
        100k monthly requests on GPT-6.3 Astra; 2,000 input and 200 output tokens per request. Assumes 50% repeated prefix, 25% batch traffic, no model switch or commitment discount.
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex-1 bg-background">
      <section className="relative isolate overflow-hidden border-b">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_35%,#0c5dff12,transparent_58%)] dark:bg-[radial-gradient(ellipse_at_85%_35%,#0c5dff24,transparent_58%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:px-8 lg:py-24">
          <div className="max-w-xl">
            <h1 className="text-5xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-6xl lg:text-7xl">Make every AI <span className="text-[#0C5DFF] dark:text-blue-400">token count.</span></h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">Compare model prices, caching, batching and routing across six providers. Get an editable, shareable estimate of your monthly and annual savings.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/calculator" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0C5DFF] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">Calculate my LLM costs <ArrowRight className="size-4" aria-hidden="true" /></Link>
              <Link href="/calculator#intake-description" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border bg-background px-5 py-3 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"><Sparkles className="size-4 text-blue-600 dark:text-blue-400" aria-hidden="true" /> Describe my workload</Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground sm:text-sm">
              <span className="flex items-center gap-1.5"><Check className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> No account required</span>
              <span className="flex items-center gap-1.5"><Check className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> Manual or AI input</span>
            </div>
          </div>
          <ExampleReport />
        </div>
      </section>

      <section aria-label="Supported providers" className="border-b bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
          <p className="text-center text-sm font-medium text-muted-foreground">Compare {models.length} models across {providers.length} providers</p>
          <div className="mt-5 grid grid-cols-2 items-center gap-x-4 gap-y-4 text-center sm:grid-cols-3 lg:grid-cols-6">
            {providers.map((provider) => <span key={provider.id} className="text-base font-semibold tracking-tight text-foreground/75 sm:text-lg">{provider.name}</span>)}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-8 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-xl"><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">From workload to savings report.</h2><p className="mt-3 text-muted-foreground">Understand your spend and decide what to change, in three steps.</p></div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-2xl border bg-card p-6">
              <div className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300"><Icon className="size-5" aria-hidden="true" /></div>
              <h3 className="mt-5 text-lg font-semibold tracking-tight">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="optimizations" className="scroll-mt-8 border-y bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:px-8">
          <div><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Find savings without guessing.</h2><p className="mt-3 max-w-sm leading-relaxed text-muted-foreground">TokenLens compares four optimization strategies using published token prices. Overlapping discounts are not counted twice.</p><p className="mt-5 max-w-sm border-l-2 border-blue-500 pl-4 text-sm leading-relaxed text-muted-foreground">Explore an optional hypothetical 20% committed-capacity discount on top of your optimized spend.</p></div>
          <div className="grid gap-3 sm:grid-cols-2">
            {levers.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-2xl border bg-card p-5"><Icon className="size-5 text-blue-600 dark:text-blue-400" aria-hidden="true" /><h3 className="mt-4 font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto grid max-w-6xl scroll-mt-8 gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:px-8">
        <div><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Frequently asked questions.</h2><p className="mt-3 text-muted-foreground">What to know before you calculate.</p></div>
        <div className="divide-y rounded-2xl border bg-card px-5">
          {faqs.map(({ question, answer }) => <details key={question} className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">{question}<ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" /></summary><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{answer}</p></details>)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#0b275b] px-6 py-9 text-white sm:px-10 sm:py-12 md:flex-row md:items-center"><div><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Know what your AI really costs.</h2><p className="mt-2 text-sm text-blue-100 sm:text-base">Run your own workload before your next budget review.</p></div><Link href="/calculator" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0b275b] transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Calculate my LLM costs <ArrowRight className="size-4" aria-hidden="true" /></Link></div>
      </section>

      <footer className="border-t"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-4 py-6 sm:px-6 lg:px-8"><Link href="/" className="flex items-center gap-2 font-semibold"><Image src="/tokenlens-logo.svg" width={24} height={24} alt="" /> TokenLens</Link><p className="text-xs text-muted-foreground">Cost estimates, not guaranteed savings.</p><Link href="/calculator" className="text-sm font-medium hover:underline">Calculator</Link></div></footer>
    </main>
  );
}
