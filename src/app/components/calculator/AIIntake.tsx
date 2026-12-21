import { useState } from "react";
import { Sparkles } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../../../../components/ui/card";
import { Button } from "../../../../components/ui/button";
import { Label } from "../../../../components/ui/label";
import { Textarea } from "../../../../components/ui/textarea";
import {
  intakeResponseSchema,
  MAX_DESCRIPTION_LENGTH,
  type IntakeWorkload,
} from "@/app/types/intake";

export default function AIIntake({
  onExtract,
  disabled,
}: {
  onExtract: (workloads: IntakeWorkload[]) => void;
  disabled: boolean;
}) {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function extractWorkloads() {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: description.trim() }),
        // Allow time for the database protection check as well as the LLM call.
        signal: AbortSignal.timeout(35_000),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(
          typeof data.error === "string"
            ? data.error
            : "Extraction failed. Use the manual form below.",
        );
        return;
      }
      const result = intakeResponseSchema.safeParse(data);
      if (!result.success) {
        setError("Invalid workload data. Use the manual form below.");
        return;
      }
      onExtract(result.data.workloads);
      setSuccess(
        `Added ${result.data.workloads.length} workload(s). Review all fields and edit any inferred values before calculating.`,
      );
    } catch {
      setError(
        "AI extraction failed or timed out. You can still use the manual form below.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-emerald-200 dark:border-emerald-900">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          {" "}
          Describe your workloads
        </CardTitle>
        <CardDescription>
          Use AI to fill the form, or enter your workloads manually below.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Label htmlFor="intake-description">Describe your LLM usage</Label>
        <Textarea
          id="intake-description"
          className="min-h-28"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={MAX_DESCRIPTION_LENGTH}
          disabled={loading || disabled}
          placeholder="We use GPT-OSS 20B on Groq for 10,000 support chats per month. Each prompt is about 400 words and each reply about 100 words."
        />
        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          <span>Do not include secrets or customer data.</span>
          <span>
            {description.length}/{MAX_DESCRIPTION_LENGTH}
          </span>
        </div>
        <Button
          type="button"
          className="w-full sm:w-auto"
          disabled={disabled || loading || !description.trim()}
          onClick={extractWorkloads}
        >
          <Sparkles aria-hidden="true" />{" "}
          {loading ? "Extracting workloads..." : "Extract Workloads"}
        </Button>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {success && (
          <p
            role="status"
            className="text-sm text-emerald-700 dark:text-emerald-400"
          >
            {success}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
