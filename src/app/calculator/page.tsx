import WorkForm from "../components/calculator/WorkForm";

export default function Calculator() {
  return (
    <main className="min-h-screen bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <header className="mb-8 space-y-2">
          <p className="text-sm font-semibold tracking-tight text-emerald-700 dark:text-emerald-400">TokenLens</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">LLM cost calculator</h1>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">Compare your current AI spend with optimized model pricing and see what you could save each month.</p>
        </header>
        <WorkForm />
      </div>
    </main>
  );
}
