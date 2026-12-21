"use client";

import { useRef, useState } from "react";
import { Copy, ExternalLink, Share2 } from "lucide-react";
import { Button } from "../../../../components/ui/button";
import type { Workload } from "@/app/types/workload";

type ShareReportProps = {
  workloads?: Workload[];
  includeCommitment: boolean;
  initialUrl?: string;
};

export default function ShareReport({ workloads, includeCommitment, initialUrl }: ShareReportProps) {
  const [reportUrl, setReportUrl] = useState(initialUrl ?? "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const linkInput = useRef<HTMLInputElement>(null);

  async function createReport() {
    if (loading || !workloads) return;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workloads, includeCommitment }),
        signal: AbortSignal.timeout(25_000),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not create the report.");
        return;
      }
      if (typeof data.reportUrl !== "string") throw new Error("Missing report URL");
      setReportUrl(data.reportUrl);
      setMessage("Your report is ready to share.");
    } catch {
      setError("Could not create a shareable report. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyLink() {
    setError("");
    setMessage("");
    try {
      await navigator.clipboard.writeText(reportUrl);
      setMessage("Link copied to clipboard.");
    } catch {
      linkInput.current?.focus();
      linkInput.current?.select();
      setMessage("Select and copy the report link manually.");
    }
  }

  async function shareLink() {
    if (!reportUrl) {
      await createReport();
      return;
    }
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title: "TokenLens savings report", url: reportUrl });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) await copyLink();
    }
  }

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5" aria-label="Share report">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h3 className="font-semibold">Share your savings</h3>
          <p className="text-sm text-muted-foreground">Create a public report link with your cost estimates, model names and usage. No email required.</p>
        </div>
        <Button type="button" variant="outline" onClick={shareLink} disabled={loading} className="w-full sm:w-auto">
          <Share2 aria-hidden="true" />{loading ? "Creating report..." : "Share Report"}
        </Button>
      </div>
      {reportUrl && <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input ref={linkInput} readOnly value={reportUrl} aria-label="Public report link" className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2 text-sm" />
          <Button type="button" onClick={copyLink}><Copy aria-hidden="true" />Copy Link</Button>
        </div>
        <a href={reportUrl} className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">View public report <ExternalLink className="size-3.5" aria-hidden="true" /></a>
        <p className="text-xs text-muted-foreground">Anyone with the link can view this report. Contact details are not included.</p>
      </div>}
      {message && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{message}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
