import { useId, useState } from "react";
import { ArrowUpRight, Bell, CheckCircle2 } from "lucide-react";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { getSavingsOpportunity, type calculateTotalCost } from "@/app/lib/calculator";
import { spendBands } from "@/app/types/lead";
import type { Workload } from "@/app/types/workload";

export default function ResultsSignup({ results, workloads }: { results: ReturnType<typeof calculateTotalCost>; workloads: Workload[] }) {
  const opportunity = getSavingsOpportunity(results.totalSavings);
  const highSavings = opportunity === "meterline";
  const id = useId();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState<{ reportUrl: string; emailSent: boolean } | null>(null);
  const [error, setError] = useState("");

  async function saveInterest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, company, role, monthlySpendBand, workloads, includeCommitment: results.includeCommitment }),
        signal: AbortSignal.timeout(40_000),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Could not save your report."); return; }
      setSaved({ reportUrl: data.reportUrl, emailSent: data.emailSent });
    } catch {
      setError("Could not save your report. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={`rounded-2xl border p-5 sm:p-7 ${highSavings ? "border-emerald-900 bg-emerald-950 text-white" : "bg-card text-card-foreground"}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          {highSavings ? <ArrowUpRight className="size-6 text-emerald-300" aria-hidden="true" /> : <Bell className="size-6 text-emerald-600" aria-hidden="true" />}
          <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {highSavings ? "Capture more of your savings with Meterline" : opportunity === "price-drop" ? "Limited savings for your current stack" : "Take your savings report with you"}
          </h3>
          <p className={`text-sm leading-relaxed ${highSavings ? "text-emerald-100" : "text-muted-foreground"}`}>
            {highSavings
              ? "Your estimated savings exceed $1,000 per month. Explore how Meterline could help implement model routing and manage eligible discounts; actual savings depend on your traffic and quality checks."
              : opportunity === "price-drop" ? "We estimate less than $50 per month in savings under the stated assumptions. Your setup may already be efficient; there is no need to switch just to chase small savings." : "Save a copy of your cost breakdown and recommendations and receive the link by email."}
          </p>
          {highSavings && <p className="text-xs text-emerald-200">Meterline is a fictional service for this assignment.</p>}
        </div>
        {!open && <Button type="button" className={highSavings ? "bg-white text-emerald-950 hover:bg-emerald-100" : "w-full sm:w-auto"} onClick={() => setOpen(true)}>
          {highSavings ? "Explore Meterline" : opportunity === "price-drop" ? "Tell me when prices drop for my stack" : "Email my report"}
          {highSavings && <ArrowUpRight aria-hidden="true" />}
        </Button>}
      </div>
      {open && <div className="mt-5 rounded-xl border border-border bg-background p-4 text-foreground sm:p-5">
        {saved ? <div className="space-y-3" role="status"><p className="flex items-start gap-2 text-sm"><CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-hidden="true" /> {saved.emailSent ? "Report saved and email accepted for delivery." : "Report saved, but email delivery could not be started. Open the report using the link below."}</p><a href={saved.reportUrl} className="break-all text-sm font-medium text-emerald-700 underline dark:text-emerald-400">View your saved report</a></div> : (
          <form onSubmit={saveInterest} className="space-y-3">
            <Label htmlFor={id}>Email address</Label>
            <Input id={id} type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor={`${id}-company`}>Company (optional)</Label><Input id={`${id}-company`} autoComplete="organization" maxLength={100} value={company} onChange={(event) => setCompany(event.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor={`${id}-role`}>Role (optional)</Label><Input id={`${id}-role`} autoComplete="organization-title" maxLength={100} value={role} onChange={(event) => setRole(event.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label htmlFor={`${id}-spend`}>Monthly LLM spend (optional)</Label><select id={`${id}-spend`} className="w-full rounded-md border bg-background px-3 py-2 text-sm" value={monthlySpendBand} onChange={(event) => setMonthlySpendBand(event.target.value)}><option value="">Select a range</option>{spendBands.map((band) => <option key={band} value={band}>{band}</option>)}</select></div>
            </div>
            <p className="text-xs text-muted-foreground">We store your contact details and cost report to send you the report link{opportunity === "price-drop" ? " and record your interest in future pricing updates" : highSavings ? " and record your Meterline interest" : ""}. Anyone with the report link can view its cost estimates, but not your contact details.</p>
            <Button type="submit" disabled={loading} className="w-full sm:w-auto">{loading ? "Saving report…" : "Save and email report"}</Button>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
        )}
      </div>}
    </section>
  );
}
