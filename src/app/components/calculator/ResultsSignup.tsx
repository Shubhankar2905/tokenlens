import { useId, useState } from "react";
import { ArrowUpRight, Bell, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { getSavingsOpportunity, type calculateTotalCost } from "@/app/lib/calculator";

export default function ResultsSignup({ results }: { results: ReturnType<typeof calculateTotalCost> }) {
  const opportunity = getSavingsOpportunity(results.totalSavings);
  const highSavings = opportunity === "meterline";
  const id = useId();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  if (opportunity === "standard") return null;

  function saveInterest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validEmail = z.email().safeParse(email.trim());
    if (!validEmail.success) {
      setError("Enter a valid email address.");
      return;
    }
    try {
      // MVP 4 only: keep an explicit local draft until the MVP 5 lead backend exists.
      localStorage.setItem(`tokenlens-interest-${opportunity}`, JSON.stringify({
        email: validEmail.data,
        interest: opportunity,
        models: results.workloads.map((workload) => ({ modelId: workload.modelId, provider: workload.provider })),
      }));
      setError("");
      setSaved(true);
    } catch {
      setError("Could not save your signup on this device. Please try again.");
    }
  }

  return (
    <section className={`rounded-2xl border p-5 sm:p-7 ${highSavings ? "border-emerald-900 bg-emerald-950 text-white" : "bg-card text-card-foreground"}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          {highSavings ? <ArrowUpRight className="size-6 text-emerald-300" aria-hidden="true" /> : <Bell className="size-6 text-emerald-600" aria-hidden="true" />}
          <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {highSavings ? "Capture more of your savings with Meterline" : "Limited savings for your current stack"}
          </h3>
          <p className={`text-sm leading-relaxed ${highSavings ? "text-emerald-100" : "text-muted-foreground"}`}>
            {highSavings
              ? "Your estimated savings exceed $1,000 per month. Explore how Meterline could help implement model routing and manage eligible discounts; actual savings depend on your traffic and quality checks."
              : "We estimate less than $50 per month in savings under the stated assumptions. Your setup may already be efficient; there is no need to switch just to chase small savings."}
          </p>
          {highSavings && <p className="text-xs text-emerald-200">Meterline is a fictional service for this assignment.</p>}
        </div>
        {!open && <Button type="button" className={highSavings ? "bg-white text-emerald-950 hover:bg-emerald-100" : "w-full sm:w-auto"} onClick={() => setOpen(true)}>
          {highSavings ? "Explore Meterline" : "Tell me when prices drop for my stack"}
          {highSavings && <ArrowUpRight aria-hidden="true" />}
        </Button>}
      </div>
      {open && <div className="mt-5 rounded-xl border border-border bg-background p-4 text-foreground sm:p-5">
        {saved ? <p className="flex items-start gap-2 text-sm" role="status"><CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-hidden="true" /> Interest saved on this device. Email delivery is not connected yet.</p> : (
          <form onSubmit={saveInterest} className="space-y-3">
            <Label htmlFor={id}>Email address</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input id={id} type="email" autoComplete="email" required value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} placeholder="you@example.com" className="min-w-0 flex-1" />
              <Button type="submit">{highSavings ? "Save Meterline interest" : "Save price-drop signup"}</Button>
            </div>
            <p className="text-xs text-muted-foreground">Your email and selected models are saved only in this browser. Notifications and report emails will be connected in the lead-capture MVP.</p>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
        )}
      </div>}
    </section>
  );
}
