import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../../components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../../components/ui/table";
import { providers } from "@/app/constants/workform";
import type { calculateTotalCost } from "@/app/lib/calculator";

type CalculationResultsData = ReturnType<typeof calculateTotalCost>;

type CalculationResultsProps = {
  results: CalculationResultsData;
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCost(value: number) {
  return currencyFormatter.format(value);
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

export default function CalculationResults({
  results,
}: CalculationResultsProps) {
  const optimizedWidth =
    results.totalBaselineCost === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            100,
            (results.totalOptimizedCost / results.totalBaselineCost) * 100,
          ),
        );

  return (
    <section className="space-y-6" aria-labelledby="calculation-results-title">
      <div>
        <h2
          id="calculation-results-title"
          className="text-2xl font-semibold tracking-tight"
        >
          Your savings results
        </h2>
        <p className="text-sm text-muted-foreground">
          Estimated monthly costs based on the workloads you entered.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Baseline monthly cost"
          value={formatCost(results.totalBaselineCost)}
        />
        <SummaryCard
          label="Optimized monthly cost"
          value={formatCost(results.totalOptimizedCost)}
        />
        <SummaryCard
          label="Total monthly savings"
          value={formatCost(results.totalSavings)}
        />
        <SummaryCard
          label="Savings percentage"
          value={`${results.savingsPercentage.toFixed(2)}%`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Monthly cost comparison</CardTitle>
          <CardDescription>
            Optimized cost compared with your current baseline.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            role="img"
            aria-label={`Baseline monthly cost ${formatCost(results.totalBaselineCost)}; optimized monthly cost ${formatCost(results.totalOptimizedCost)}`}
            className="space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span>Baseline</span>
                <span className="font-medium">
                  {formatCost(results.totalBaselineCost)}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-muted-foreground/60"
                  style={{
                    width: results.totalBaselineCost === 0 ? "0%" : "100%",
                  }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span>Optimized</span>
                <span className="font-medium">
                  {formatCost(results.totalOptimizedCost)}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${optimizedWidth}%` }}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Workload breakdown</CardTitle>
          <CardDescription>
            Monthly cost and savings estimates for each workload.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Model</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead className="text-right">Baseline cost</TableHead>
                <TableHead className="text-right">Caching savings</TableHead>
                <TableHead className="text-right">Batch savings</TableHead>
                <TableHead className="text-right">Optimized cost</TableHead>
                <TableHead className="text-right">Total savings</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.workloads.map((workload) => (
                <TableRow key={workload.workloadId}>
                  <TableCell className="font-medium">
                    {workload.modelName}
                  </TableCell>
                  <TableCell>
                    {providers.find(
                      (provider) => provider.id === workload.provider,
                    )?.name ?? workload.provider}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCost(workload.baselineCost)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCost(workload.cachingSavings)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCost(workload.batchSavings)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCost(workload.optimizedCost)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCost(workload.totalSavings)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  );
}
