// Email delivery is server-side; text format avoids HTML injection.
export async function sendReportEmail(email: string, reportUrl: string, reportId: string, monthlySavings: number) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.REPORT_FROM_EMAIL;
  if (!apiKey || !from) return false;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `tokenlens-report-${reportId}`,
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: "Your TokenLens savings report",
        text: `Your estimated monthly savings: $${monthlySavings.toFixed(2)}.\n\nView your report: ${reportUrl}\n\nThanks,\nTokenLens`,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
