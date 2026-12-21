import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
  return (
    <header className="border-b border-border bg-background">
      <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-sm font-semibold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <Image src="/tokenlens-logo.svg" alt="" width={32} height={32} className="size-8 shrink-0" />
          <span className="text-lg">TokenLens</span>
        </Link>
        <div className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
          <Link href="/#how-it-works" className="hover:text-foreground">How it works</Link>
          <Link href="/#optimizations" className="hover:text-foreground">Optimizations</Link>
          <Link href="/#faq" className="hover:text-foreground">FAQ</Link>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <Link href="/calculator" className="inline-flex min-h-9 items-center rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-4 sm:text-sm">Calculator</Link>
        </div>
      </nav>
    </header>
  );
}
