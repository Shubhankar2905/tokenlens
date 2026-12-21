"use client";

import { ArrowDownRight, ArrowRight, Percent } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../components/ui/card";
import { providers } from "@/app/constants/workform";
import { COMMITTED_CAPACITY_DISCOUNT, type calculateTotalCost, type calculateBaselineCost } from "@/app/lib/calculator";
import ResultsSignup from "./ResultsSignup";
import ShareReport from "./ShareReport";
import type { Workload } from "@/app/types/workload";

type CalculationResultsData = ReturnType<typeof calculateTotalCost>;
type WorkloadResult = CalculationResultsData["workloads"][number];

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const formatCost = (value: number) => currencyFormatter.format(value);
const providerName = (id: string) => providers.find((provider) => provider.id === id)?.name ?? id;
const percent = (value: number) => `${Number(value.toFixed(2))}%`;

function SavingsBar({ label, amount, maximum, accent = false, color }: { label: string; amount: number; maximum: number; accent?: boolean; color?: string }) {
  const width = maximum > 0 ? Math.max(0, Math.min(100, amount / maximum * 100)) : 0;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">{formatCost(amount)}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className={`h-full rounded-full ${color ?? (accent ? "bg-emerald-600" : "bg-muted-foreground/60")}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function Metric({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border p-4 sm:p-5 ${highlight ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30" : "bg-card"}`}>
      <p className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
      <p className={`mt-2 break-words text-xl font-semibold tracking-tight tabular-nums sm:text-2xl ${highlight ? "text-emerald-800 dark:text-emerald-300" : ""}`}>{value}</p>
    </div>
  );
}

export function BaselineResults({ results }: { results: ReturnType<typeof calculateBaselineCost> }) {
  return (
    <section className="space-y-4" aria-labelledby="baseline-results-title" aria-live="polite">
      <div>
        <h2 id="baseline-results-title" className="text-2xl font-semibold tracking-tight">Current cost results</h2>
        <p className="text-sm text-muted-foreground">Estimated spending at current model list prices, without any optimizations or discounts.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Monthly cost" value={formatCost(results.totalBaselineCost)} />
        <Metric label="Input token cost" value={formatCost(results.totalInputCost)} />
        <Metric label="Output token cost" value={formatCost(results.totalOutputCost)} />
      </div>
      <Card>
        <CardHeader><CardTitle>Workload cost breakdown</CardTitle><CardDescription>Monthly cost by current model.</CardDescription></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {results.workloads.map((workload, index) => (
            <article key={workload.workloadId} className="min-w-0 space-y-3 rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">Workload {index + 1} / {providerName(workload.provider)}</p>
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{workload.modelName}</h3><p className="font-semibold tabular-nums">{formatCost(workload.baselineCost)}/mo</p></div>
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-3 text-sm">
                <div><p className="text-xs text-muted-foreground">Input cost</p><p className="font-medium">{formatCost(workload.inputCost)}</p><p className="text-xs text-muted-foreground">{workload.monthlyInputTokens.toLocaleString()} tokens</p></div>
                <div><p className="text-xs text-muted-foreground">Output cost</p><p className="font-medium">{formatCost(workload.outputCost)}</p><p className="text-xs text-muted-foreground">{workload.monthlyOutputTokens.toLocaleString()} tokens</p></div>
              </div>
            </article>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}

function WorkloadCard({ workload, index }: { workload: WorkloadResult; index: number }) {
  const levers = [
    { label: "Downgrade", value: workload.downgradeSavings },
    { label: "Routing", value: workload.routingSavings },
    { label: "Batch", value: workload.batchSavings },
    { label: "Caching", value: workload.cachingSavings },
    { label: "Commitment", value: workload.committedCapacitySavings },
  ];
  return (
    <article className="min-w-0 space-y-4 rounded-xl border bg-background p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Workload {index + 1} · {providerName(workload.provider)}</p>
          <h3 className="mt-1 break-words text-lg font-semibold">{workload.modelName}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{workload.monthlyRequests.toLocaleString()} requests/mo · {workload.monthlyInputTokens.toLocaleString()} input tokens · {workload.monthlyOutputTokens.toLocaleString()} output tokens</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">Save {percent(workload.savingsPercentage)}</span>
      </div>
      <div className="grid gap-3 rounded-xl bg-muted/50 p-4 sm:grid-cols-[1fr_auto_1fr_1fr] sm:items-center">
        <div className="min-w-0"><p className="text-xs text-muted-foreground">Current model</p><p className="break-words text-sm font-medium">{workload.modelName}</p><p className="break-words text-lg font-semibold tabular-nums">{formatCost(workload.baselineCost)}<span className="text-xs font-normal text-muted-foreground"> /mo</span></p></div>
        <ArrowRight className="hidden size-4 text-muted-foreground sm:block" aria-hidden="true" />
        <div className="min-w-0"><p className="text-xs text-muted-foreground">Recommended change</p><p className="break-words text-sm font-medium">{workload.strategy === "downgrade" ? `Switch to ${workload.traffic[0].modelName}` : workload.strategy === "routing" ? "Route simpler requests" : "Keep current model"}</p><p className="break-words text-lg font-semibold tabular-nums">{formatCost(workload.optimizedCost)}<span className="text-xs font-normal text-muted-foreground"> /mo</span></p></div>
        <div className="min-w-0 rounded-lg bg-emerald-100/80 p-3 dark:bg-emerald-950/60"><p className="text-xs text-emerald-800 dark:text-emerald-300">Monthly savings</p><p className="break-words text-lg font-semibold tabular-nums text-emerald-800 dark:text-emerald-300">{formatCost(workload.totalSavings)}</p></div>
      </div>
      <p className="rounded-lg border-l-2 border-emerald-600 bg-emerald-50/60 px-4 py-3 text-sm leading-relaxed dark:bg-emerald-950/20">{workload.recommendationReason}</p>
      <div className="space-y-2">
        <h4 className="text-sm font-semibold">Recommended traffic</h4>
        <ul className="space-y-2">
          {workload.traffic.map((segment) => (
            <li key={`${segment.provider}-${segment.modelId}`} className="flex min-w-0 items-start justify-between gap-3 rounded-lg border px-3 py-2 text-sm">
              <div className="min-w-0"><p className="break-words font-medium">{segment.modelName}</p><p className="text-xs text-muted-foreground">{providerName(segment.provider)} · {segment.tier}</p></div>
              <span className="shrink-0 font-semibold tabular-nums">{percent(segment.percentage)}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">Minimum full-replacement tier: {workload.minimumTier}.</p>
        {!workload.currentMeetsQuality && <p className="text-xs text-muted-foreground">Current model is below the selected quality tier; no downgrade or routing suggested.</p>}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t pt-3 sm:grid-cols-3">
        {levers.map((lever) => <div key={lever.label} className="min-w-0"><dt className="text-xs text-muted-foreground">{lever.label}</dt><dd className="break-words text-sm font-medium tabular-nums">{formatCost(lever.value)}</dd></div>)}
      </dl>
      <div className="space-y-3 border-t pt-4">
        <div>
          <h4 className="font-semibold">Top {workload.modelOptions.length} model options</h4>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Lowest estimated standalone monthly prices among models meeting your selected quality tier, after eligible batch and caching discounts, before commitment; not additional savings.</p>
        </div>
        {workload.modelOptions.length === 0 && <p className="text-sm text-muted-foreground">No catalogue models meet the selected quality tier.</p>}
        <div className="grid min-w-0 gap-3 md:grid-cols-3">
          {workload.modelOptions.map((option, rank) => (
            <div key={`${option.provider}-${option.modelId}`} className={`min-w-0 space-y-3 rounded-xl border p-4 ${rank === 0 ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20" : "bg-card"}`}>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border bg-background px-2 py-0.5 capitalize">{option.tier}</span>
                {rank === 0 && <span className="font-medium text-emerald-700 dark:text-emerald-400">Lowest cost</span>}
                {option.isCurrent && <span className="text-muted-foreground">Current model</span>}
              </div>
              <div><p className="break-words font-semibold">{option.modelName}</p><p className="text-xs text-muted-foreground">{providerName(option.provider)}</p></div>
              <div><p className="break-words text-xl font-semibold tracking-tight tabular-nums">{formatCost(option.monthlyCost)}<span className="text-xs font-normal text-muted-foreground"> /mo</span></p><p className="text-xs text-muted-foreground">{formatCost(option.listCost)} at list price</p></div>
              <dl className="grid grid-cols-2 gap-2 border-y py-2 text-xs"><div><dt className="text-muted-foreground">Input / 1M</dt><dd className="font-medium">{formatCost(option.inputPrice)}</dd></div><div><dt className="text-muted-foreground">Output / 1M</dt><dd className="font-medium">{formatCost(option.outputPrice)}</dd></div></dl>
              <p className="text-xs leading-relaxed text-muted-foreground">{option.tradeOff}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Tier is a planning assumption, not measured accuracy. The selected optimization still uses the existing downgrade and routing rules; comparisons do not change the result.</p>
      </div>
      <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">Compare alternative plans</summary>
        <div className="mt-3 space-y-3 text-muted-foreground">
          <p><strong className="text-foreground">Keep current model:</strong> {formatCost(workload.keepCost)}/month after batch and cache, before commitment.</p>
          <p><strong className="text-foreground">Full downgrade:</strong> {workload.downgradeRecommendation ? `${workload.downgradeRecommendation.traffic[0].modelName} (${providerName(workload.downgradeRecommendation.traffic[0].provider)}, ${workload.downgradeRecommendation.traffic[0].tier}) — ${formatCost(workload.downgradeRecommendation.cost)}/month before commitment.` : "No cheaper eligible lower-tier model."}</p>
          <p><strong className="text-foreground">Routing:</strong> {workload.routingRecommendation ? `${workload.routingRecommendation.traffic.map((segment) => `${percent(segment.percentage)} ${segment.modelName} (${providerName(segment.provider)})`).join(" + ")} — ${formatCost(workload.routingRecommendation.cost)}/month before commitment. ${workload.routingReason}` : "No eligible cheaper small-model split."}</p>
          <p className="text-xs">Only the cheapest eligible plan is applied. Tier and traffic assumptions require validation on your real requests.</p>
        </div>
      </details>
    </article>
  );
}

export default function CalculationResults({ results, workloads, reportUrl }: { results: CalculationResultsData; workloads?: Workload[]; reportUrl?: string }) {
  const regularCost = results.workloads.reduce((sum, workload) => sum + workload.costBeforeCommitment, 0);
  const potentialDiscount = regularCost * COMMITTED_CAPACITY_DISCOUNT;
  const committedCost = regularCost - potentialDiscount;
  const discountPercentage = COMMITTED_CAPACITY_DISCOUNT * 100;
  const levers = [
    { label: "Model downgrade", value: results.totalDowngradeSavings, color: "bg-emerald-600" },
    { label: "Routing", value: results.totalRoutingSavings, color: "bg-sky-600" },
    { label: "Batch processing", value: results.totalBatchSavings, color: "bg-violet-500" },
    { label: "Prefix caching", value: results.totalCachingSavings, color: "bg-amber-500" },
    { label: "Committed capacity", value: results.totalCommittedCapacitySavings, color: "bg-slate-500" },
  ];

  return (
    <section className="min-w-0 space-y-6" aria-labelledby="calculation-results-title" aria-live="polite">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="calculation-results-title" className="text-2xl font-semibold tracking-tight">Savings results</h2>
          <p className="mt-1 text-sm text-muted-foreground">Estimated monthly costs in USD.</p>
        </div>
        <span className="rounded-full border bg-card px-3 py-1.5 text-xs font-medium">{results.includeCommitment ? "20% commitment applied" : "Standard calculation"}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Metric label="Current monthly spend" value={formatCost(results.totalBaselineCost)} />
        <Metric label="Optimized monthly spend" value={formatCost(results.totalOptimizedCost)} />
        <div className="min-w-0 rounded-xl border border-emerald-900 bg-emerald-950 p-5 text-white sm:col-span-2 lg:col-span-1">
          <p className="text-sm font-medium text-emerald-200">Estimated annual savings</p>
          <p className="mt-2 break-words text-3xl font-semibold tracking-tight tabular-nums">{formatCost(results.totalSavings * 12)}</p>
          <p className="mt-2 text-sm text-emerald-100">{formatCost(results.totalSavings)}/mo · {percent(results.savingsPercentage)} savings</p>
        </div>
      </div>

      {(workloads || reportUrl) && <ShareReport workloads={workloads} includeCommitment={results.includeCommitment} initialUrl={reportUrl} />}
      {workloads && <ResultsSignup results={results} workloads={workloads} />}

      <Card className="border border-emerald-200 bg-emerald-50/70 shadow-sm ring-0 dark:border-emerald-900 dark:bg-emerald-950/20">
        <CardHeader>
          <div className="flex items-center gap-2"><Percent className="size-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" /><CardTitle>Committed capacity discount</CardTitle><span className="rounded-full bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white">−{discountPercentage}%</span></div>
          <CardDescription>Hypothetical Meterline discount on the remaining optimized monthly cost, assuming all spend qualifies.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Without commitment" value={formatCost(regularCost)} />
            <Metric label="Extra discount / month" value={`−${formatCost(potentialDiscount)}`} highlight />
            <Metric label="With commitment" value={formatCost(committedCost)} highlight />
          </div>
          <p className="mt-3 flex items-start gap-2 text-sm text-emerald-800 dark:text-emerald-300"><ArrowDownRight className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {results.includeCommitment ? "The discount is included in your result." : "The discount is shown for comparison only and is not included in the standard result."}</p>
        </CardContent>
      </Card>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Card className="min-w-0 shadow-sm">
          <CardHeader><CardTitle>Monthly cost comparison</CardTitle><CardDescription>Current spending compared with the two optimized scenarios.</CardDescription></CardHeader>
          <CardContent className="space-y-5">
            <SavingsBar label="Current cost" amount={results.totalBaselineCost} maximum={results.totalBaselineCost} />
            <SavingsBar label="Standard optimization" amount={regularCost} maximum={results.totalBaselineCost} accent />
            <SavingsBar label="With 20% commitment" amount={committedCost} maximum={results.totalBaselineCost} accent />
            <p className="text-xs leading-relaxed text-muted-foreground">Annual savings assume the current monthly workload, prices and discounts stay constant for 12 months.</p>
          </CardContent>
        </Card>
        <Card className="min-w-0 shadow-sm">
          <CardHeader><CardTitle>Savings by optimization</CardTitle><CardDescription>Replacement or routing, then batch, caching, and optional commitment. Discounts are not counted twice.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            {levers.map((lever) => <SavingsBar key={lever.label} label={lever.label} amount={lever.value} maximum={results.totalSavings} color={lever.color} />)}
          </CardContent>
        </Card>
      </div>
      <Card className="min-w-0 shadow-sm">
        <CardHeader><CardTitle>Workload breakdown &amp; recommendations</CardTitle><CardDescription>Estimated monthly prices and model choices for each workload.</CardDescription></CardHeader>
        <CardContent className="grid min-w-0 items-start gap-4">
          {results.workloads.map((workload, index) => <WorkloadCard key={workload.workloadId} workload={workload} index={index} />)}
        </CardContent>
      </Card>
    </section>
  );
}
