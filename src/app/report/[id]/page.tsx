import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  formatReportMoney,
  getReportUrl,
  getSavedReport,
} from "@/app/lib/reports";
import CalculationResults from "@/app/components/calculator/CalculationResults";

type ReportProps = { params: Promise<{ id: string }> };

export async function generateMetadata({
  params,
}: ReportProps): Promise<Metadata> {
  const fallback: Metadata = {
    title: "Saved report | TokenLens",
    robots: { index: false, follow: false },
  };
  const { id } = await params;
  try {
    const results = await getSavedReport(id);
    if (!results) return fallback;
    const reportUrl = getReportUrl(id);
    const imageUrl = `${reportUrl}/social-image`;
    const title = `${formatReportMoney(results.totalSavings * 12)} estimated annual savings | TokenLens`;
    const description = `Explore this LLM cost report: ${formatReportMoney(results.totalSavings)} estimated monthly savings across ${results.workloads.length} workload(s).`;
    return {
      ...fallback,
      title,
      description,
      openGraph: {
        type: "website",
        siteName: "TokenLens",
        title,
        description,
        url: reportUrl,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: "TokenLens estimated annual and monthly savings",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
    };
  } catch {
    return fallback;
  }
}

async function ReportContent({ params }: ReportProps) {
  const { id } = await params;
  let results;
  try {
    results = await getSavedReport(id);
  } catch {
    return (
      <p role="alert" className="rounded-lg border p-4 text-sm">
        The report is temporarily unavailable. Please try again later.
      </p>
    );
  }
  if (!results) notFound();
  return <CalculationResults results={results} reportUrl={getReportUrl(id)} />;
}

export default function ReportPage({ params }: ReportProps) {
  return (
    <main className="min-h-screen bg-muted/40">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              TokenLens
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              Saved cost report
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Estimates from the time the report was saved.
            </p>
          </div>
          <Link
            href="/calculator"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            New calculation
          </Link>
        </header>
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">Loading report…</p>
          }
        >
          <ReportContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}
