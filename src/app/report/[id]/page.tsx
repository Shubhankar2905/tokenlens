import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { queryDatabase } from "@/app/lib/db";
import type { calculateTotalCost } from "@/app/lib/calculator";
import CalculationResults from "@/app/components/calculator/CalculationResults";

export const metadata = { title: "Saved report | TokenLens", robots: { index: false, follow: false } };

type ReportProps = { params: Promise<{ id: string }> };

async function ReportContent({ params }: ReportProps) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  let row: { result: string } | undefined;
  try {
    // Only the report snapshot is read, never the linked lead's private information.
    [row] = await queryDatabase<{ result: string }>("SELECT result::text FROM reports WHERE id = $1::uuid", [id]);
  } catch {
    return <p role="alert" className="rounded-lg border p-4 text-sm">The report is temporarily unavailable. Please try again later.</p>;
  }
  if (!row) notFound();
  const results = JSON.parse(row.result) as ReturnType<typeof calculateTotalCost>;

  return <CalculationResults results={results} />;
}

export default function ReportPage({ params }: ReportProps) {
  return (
    <main className="min-h-screen bg-muted/40">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">TokenLens</p><h1 className="text-3xl font-semibold tracking-tight">Saved cost report</h1><p className="mt-1 text-sm text-muted-foreground">Estimates from the time the report was saved.</p></div>
          <Link href="/calculator" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">New calculation</Link>
        </header>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading report…</p>}>
          <ReportContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}
