"use client";

import { useEffect, useRef, useState } from "react";
import type { ZodType } from "zod";
import { Calculator, Plus, TrendingDown, Trash2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../../components/ui/card";
import { Label } from "../../../../components/ui/label";
import { Input } from "../../../../components/ui/input";
import { Button } from "../../../../components/ui/button";
import { Slider } from "../../../../components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../../components/ui/select";
import { models } from "@/app/data/models";
import {
  providers,
  taskTypes,
  qualityRequirements,
} from "@/app/constants/workform";
import {
  workloadSchema,
  baselineWorkloadSchema,
  workloadStorageSchema,
  type Workload,
  type WorkloadField,
} from "@/app/types/workload";
import { calculateBaselineCost, calculateTotalCost } from "@/app/lib/calculator";
import CalculationResults, { BaselineResults } from "./CalculationResults";
import AIIntake from "./AIIntake";
import type { IntakeWorkload } from "@/app/types/intake";

const STORAGE_KEY = "tokenlens-workloads";
const WORKLOAD_FIELDS: WorkloadField[] = [
  "provider",
  "modelId",
  "monthlyRequests",
  "inputTokens",
  "outputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPercentage",
  "batchEligiblePercentage",
];

type WorkloadErrors = Partial<Record<WorkloadField, string>>;
type WorkloadErrorsById = Record<string, WorkloadErrors>;
// used to create a new workload
function createEmptyWorkload(id: string): Workload {
  return {
    id,
    provider: "",
    modelId: "",
    monthlyRequests: "",
    inputTokens: "",
    outputTokens: "",
    taskType: "",
    qualityRequirement: "",
    repeatedPrefixPercentage: 0,
    batchEligiblePercentage: 0,
  };
}
// used to display error messages for each field in the workload form
function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}

// props for the worlkload fields component
type WorkloadFieldsProps = {
  workload: Workload;
  index: number;
  errors: WorkloadErrors;
  canRemove: boolean;
  onChange: (id: string, updates: Partial<Workload>) => void;
  onRemove: (id: string) => void;
};

function WorkloadFields({
  workload,
  index,
  errors,
  canRemove,
  onChange,
  onRemove,
}: WorkloadFieldsProps) {
  const filteredModels = models.filter(
    (model) => model.provider === workload.provider,
  );
  const fieldId = (field: WorkloadField) => `${workload.id}-${field}`;
  const updateNumber = (
    field: "monthlyRequests" | "inputTokens" | "outputTokens",
    value: string,
  ) => {
    // Text inputs avoid accidental changes from mouse wheels and arrow keys.
    // Accept only whole-number digits, while allowing the field to be cleared.
    if (!/^\d*$/.test(value)) return;
    onChange(workload.id, { [field]: value === "" ? "" : Number(value) });
  };

  function inferredBadge(field: WorkloadField) {
    if (!workload.inferredFields?.includes(field)) return null;
    return <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">AI inferred</span>;
  }

  return (
    <section className="min-w-0 space-y-6 rounded-xl border bg-background p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3 border-b pb-4">
        <h2 id={`workload-heading-${workload.id}`} tabIndex={-1} className="scroll-mt-8 text-base font-semibold">Workload {index + 1}</h2>
        <Button
          type="button"
          variant="outline"
          onClick={() => onRemove(workload.id)}
          disabled={!canRemove}
          aria-label={`Remove workload ${index + 1}`}
        >
          <Trash2 aria-hidden="true" /> Remove
        </Button>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={fieldId("provider")}>Provider {inferredBadge("provider")}</Label>
          <Select
            value={workload.provider || null}
            onValueChange={(value) =>
              onChange(workload.id, {
                provider:
                  providers.find((provider) => provider.id === value)?.id ?? "",
                modelId: "",
              })
            }
          >
            <SelectTrigger
              id={fieldId("provider")}
              className="w-full min-w-0 data-[size=default]:h-10"
              aria-invalid={Boolean(errors.provider)}
            >
              <SelectValue placeholder="Select provider">
                {
                  providers.find(
                    (provider) => provider.id === workload.provider,
                  )?.name
                }
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              {providers.map((provider) => (
                <SelectItem key={provider.id} value={provider.id}>
                  {provider.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.provider} />
        </div>

        <div className="space-y-2">
          <Label htmlFor={fieldId("modelId")}>AI Model {inferredBadge("modelId")}</Label>
          <Select
            value={workload.modelId || null}
            onValueChange={(value) =>
              onChange(workload.id, { modelId: value ?? "" })
            }
            disabled={!workload.provider}
          >
            <SelectTrigger
              id={fieldId("modelId")}
              className="w-full min-w-0 data-[size=default]:h-10"
              aria-invalid={Boolean(errors.modelId)}
            >
              <SelectValue placeholder="Select model">
                {
                  filteredModels.find((model) => model.id === workload.modelId)
                    ?.name
                }
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              {filteredModels.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  {model.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.modelId} />
        </div>
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-3">
        <div className="min-w-0 space-y-2">
          <Label htmlFor={fieldId("monthlyRequests")}>Monthly Requests {inferredBadge("monthlyRequests")}</Label>
          <Input
            className="h-10"
            id={fieldId("monthlyRequests")}
            type="text"
            inputMode="numeric"
            placeholder="e.g. 100000"
            value={workload.monthlyRequests}
            onChange={(event) =>
              updateNumber("monthlyRequests", event.target.value)
            }
            aria-invalid={Boolean(errors.monthlyRequests)}
          />
          <p className="text-sm text-muted-foreground">
            Number of API requests made per month.
          </p>
          <FieldError message={errors.monthlyRequests} />
        </div>

        <div className="space-y-2">
          <Label htmlFor={fieldId("inputTokens")}>Average Input Tokens {inferredBadge("inputTokens")}</Label>
          <Input
            className="h-10"
            id={fieldId("inputTokens")}
            type="text"
            inputMode="numeric"
            placeholder="e.g. 1000"
            value={workload.inputTokens}
            onChange={(event) =>
              updateNumber("inputTokens", event.target.value)
            }
            aria-invalid={Boolean(errors.inputTokens)}
          />
          <p className="text-sm text-muted-foreground">
            Average tokens sent to the AI per request.
          </p>
          <FieldError message={errors.inputTokens} />
        </div>

        <div className="space-y-2">
          <Label htmlFor={fieldId("outputTokens")}>Average Output Tokens {inferredBadge("outputTokens")}</Label>
          <Input
            className="h-10"
            id={fieldId("outputTokens")}
            type="text"
            inputMode="numeric"
            placeholder="e.g. 500"
            value={workload.outputTokens}
            onChange={(event) =>
              updateNumber("outputTokens", event.target.value)
            }
            aria-invalid={Boolean(errors.outputTokens)}
          />
          <p className="text-sm text-muted-foreground">
            Average tokens generated by the AI per request.
          </p>
          <FieldError message={errors.outputTokens} />
        </div>
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Label htmlFor={fieldId("taskType")}>Task Type {inferredBadge("taskType")}</Label>
          <Select
            value={workload.taskType || null}
            onValueChange={(value) =>
              onChange(workload.id, {
                taskType: taskTypes.find((task) => task.id === value)?.id ?? "",
              })
            }
          >
            <SelectTrigger
              id={fieldId("taskType")}
              className="w-full min-w-0 data-[size=default]:h-10"
              aria-invalid={Boolean(errors.taskType)}
            >
              <SelectValue placeholder="Select task type">
                {taskTypes.find((task) => task.id === workload.taskType)?.name}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              {taskTypes.map((task) => (
                <SelectItem key={task.id} value={task.id}>
                  {task.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.taskType} />
        </div>

        <div className="min-w-0 space-y-2">
          <Label htmlFor={fieldId("qualityRequirement")}>
            Quality Requirement {inferredBadge("qualityRequirement")}
          </Label>
          <Select
            value={workload.qualityRequirement || null}
            onValueChange={(value) =>
              onChange(workload.id, {
                qualityRequirement:
                  qualityRequirements.find((quality) => quality.id === value)
                    ?.id ?? "",
              })
            }
          >
            <SelectTrigger
              id={fieldId("qualityRequirement")}
              className="w-full min-w-0 data-[size=default]:h-10"
              aria-invalid={Boolean(errors.qualityRequirement)}
            >
              <SelectValue placeholder="Select quality requirement">
                {
                  qualityRequirements.find(
                    (quality) => quality.id === workload.qualityRequirement,
                  )?.name
                }
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              {qualityRequirements.map((quality) => (
                <SelectItem key={quality.id} value={quality.id}>
                  {quality.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.qualityRequirement} />
        </div>
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-4 rounded-lg bg-muted/50 p-4">
          <div className="flex items-center justify-between">
            <Label id={fieldId("repeatedPrefixPercentage")}>
              Repeated Prompt Prefix {inferredBadge("repeatedPrefixPercentage")}
            </Label>
            <span className="text-sm font-semibold">
              {workload.repeatedPrefixPercentage}%
            </span>
          </div>
          <Slider
            aria-labelledby={fieldId("repeatedPrefixPercentage")}
            min={0}
            max={100}
            step={1}
            value={[workload.repeatedPrefixPercentage]}
            onValueChange={(value) =>
              onChange(workload.id, {
                repeatedPrefixPercentage:
                  typeof value === "number" ? value : (value[0] ?? 0),
              })
            }
          />
          <p className="text-sm text-muted-foreground">
            Percentage of input tokens that remain the same at the beginning of
            every request.
          </p>
          <FieldError message={errors.repeatedPrefixPercentage} />
        </div>

        <div className="min-w-0 space-y-4 rounded-lg bg-muted/50 p-4">
          <div className="flex items-center justify-between">
            <Label id={fieldId("batchEligiblePercentage")}>
              Batch-Eligible Requests {inferredBadge("batchEligiblePercentage")}
            </Label>
            <span className="text-sm font-semibold">
              {workload.batchEligiblePercentage}%
            </span>
          </div>
          <Slider
            aria-labelledby={fieldId("batchEligiblePercentage")}
            min={0}
            max={100}
            step={1}
            value={[workload.batchEligiblePercentage]}
            onValueChange={(value) =>
              onChange(workload.id, {
                batchEligiblePercentage:
                  typeof value === "number" ? value : (value[0] ?? 0),
              })
            }
          />
          <p className="text-sm text-muted-foreground">
            Percentage of requests that can wait up to 24 hours for a response.
          </p>
          <FieldError message={errors.batchEligiblePercentage} />
        </div>
      </div>
    </section>
  );
}

export default function WorkForm() {
  const [workloads, setWorkloads] = useState<Workload[]>([
    createEmptyWorkload("workload-1"),
  ]);
  const [calculation, setCalculation] = useState<ReturnType<
    typeof calculateTotalCost
  > | null>(null);
  const [baseline, setBaseline] = useState<ReturnType<typeof calculateBaselineCost> | null>(null);
  const [includeCommitment, setIncludeCommitment] = useState(false);
  const [errors, setErrors] = useState<WorkloadErrorsById>({});
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [storageError, setStorageError] = useState("");
  const newWorkloadId = useRef<string | null>(null);

  // Wait until React has rendered the newly added workload before scrolling to it.
  useEffect(() => {
    if (!newWorkloadId.current) return;
    const heading = document.getElementById(`workload-heading-${newWorkloadId.current}`);
    if (!heading) return;

    newWorkloadId.current = null;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
  }, [workloads]);

  // Hydrate browser-only data after server rendering to keep the first render deterministic.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    let savedWorkloads: string | null;

    try {
      savedWorkloads = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      setStorageError(
        "Browser storage is unavailable; changes may not persist.",
      );
      setStorageLoaded(true);
      return;
    }

    if (savedWorkloads !== null) {
      let parsed: unknown;

      try {
        parsed = JSON.parse(savedWorkloads);
      } catch {
        setStorageError("Saved workloads could not be read; starting fresh.");
        setStorageLoaded(true);
        return;
      }

      const result = workloadStorageSchema.array().safeParse(parsed);

      if (!result.success) {
        setStorageError("Saved workloads were invalid; starting fresh.");
        setStorageLoaded(true);
        return;
      }

      const seenIds = new Set<string>();
      const uniqueWorkloads = result.data.filter((workload) => {
        if (seenIds.has(workload.id)) {
          return false;
        }

        seenIds.add(workload.id);
        return true;
      });

      if (uniqueWorkloads.length !== result.data.length) {
        setStorageError("Duplicate saved workloads were ignored.");
      }

      if (uniqueWorkloads.length > 0) {
        setWorkloads(uniqueWorkloads);
      }
    }

    setStorageLoaded(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Persist the latest workload state and report storage write failures in the UI.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!storageLoaded) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    } catch {
      setStorageError("Workloads could not be saved to browser storage.");
    }
  }, [storageLoaded, workloads]);
  /* eslint-enable react-hooks/set-state-in-effect */

  function updateWorkload(id: string, updates: Partial<Workload>) {
    setCalculation(null);
    setBaseline(null);
    // Editing a field removes its AI-inferred label.
    const editedFields = "provider" in updates ? ["provider", "modelId"] : Object.keys(updates);
    setWorkloads((current) =>
      current.map((workload) => workload.id === id ? {
        ...workload,
        ...updates,
        inferredFields: workload.inferredFields?.filter((field) => !editedFields.includes(field)),
      } : workload),
    );

    setErrors((current) => {
      const next = { ...current };
      const workloadErrors = { ...next[id] };
      const fieldsToClear =
        "provider" in updates ? ["provider", "modelId"] : Object.keys(updates);

      for (const field of WORKLOAD_FIELDS) {
        if (fieldsToClear.includes(field)) {
          delete workloadErrors[field];
        }
      }

      if (Object.keys(workloadErrors).length > 0) {
        next[id] = workloadErrors;
      } else {
        delete next[id];
      }

      return next;
    });
  }

  function addExtractedWorkloads(extracted: IntakeWorkload[]) {
    const newWorkloads = extracted.map((workload) => ({ ...workload, id: crypto.randomUUID() }));
    setCalculation(null);
    setBaseline(null);
    setErrors({});
    setWorkloads((current) => {
      // Replace only an untouched empty form; preserve manually entered workloads.
      const empty = createEmptyWorkload("empty");
      if (current.length === 1 && WORKLOAD_FIELDS.every((field) => current[0][field] === empty[field])) {
        return newWorkloads;
      }
      return [...current, ...newWorkloads];
    });
  }

  function addWorkload() {
    setCalculation(null);
    setBaseline(null);
    const existingIds = new Set(workloads.map((workload) => workload.id));
    let id = crypto.randomUUID();

    while (existingIds.has(id)) {
      id = crypto.randomUUID();
    }

    newWorkloadId.current = id;
    setWorkloads((current) => [...current, createEmptyWorkload(id)]);
  }

  function removeWorkload(id: string) {
    setCalculation(null);
    setBaseline(null);
    setWorkloads((current) =>
      current.length > 1
        ? current.filter((workload) => workload.id !== id)
        : current,
    );
    setErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function validateWorkloads<T>(schema: ZodType<T>) {
    const nextErrors: WorkloadErrorsById = {};
    const validWorkloads: T[] = [];
    for (const workload of workloads) {
      const result = schema.safeParse(workload);

      if (!result.success) {
        const workloadErrors: WorkloadErrors = {};

        for (const issue of result.error.issues) {
          const field = WORKLOAD_FIELDS.find(
            (candidate) => candidate === issue.path[0],
          );
          if (field && !workloadErrors[field]) {
            workloadErrors[field] = issue.message;
          }
        }

        nextErrors[workload.id] = workloadErrors;
      } else {
        validWorkloads.push(result.data);
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return null;
    return validWorkloads;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const calculateSavings = submitter instanceof HTMLButtonElement && submitter.value === "savings";
    if (calculateSavings) {
      const validWorkloads = validateWorkloads(workloadSchema);
      if (!validWorkloads) return;
      setCalculation(calculateTotalCost(validWorkloads, includeCommitment));
      setBaseline(null);
    } else {
      const validWorkloads = validateWorkloads(baselineWorkloadSchema);
      if (!validWorkloads) return;
      setBaseline(calculateBaselineCost(validWorkloads));
      setCalculation(null);
    }
  }

  return (
    <div className="min-w-0 space-y-8">
      <AIIntake onExtract={addExtractedWorkloads} disabled={!storageLoaded} />
      <Card className="shadow-sm [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle className="text-lg">Configure your workloads</CardTitle>
          <CardDescription>
            Enter your current AI usage to discover potential savings.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {storageError && (
            <p className="mb-4 text-sm text-destructive" role="alert">
              {storageError}
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="space-y-6">
              {workloads.map((workload, index) => (
                <WorkloadFields
                  key={workload.id}
                  workload={workload}
                  index={index}
                  errors={errors[workload.id] ?? {}}
                  canRemove={workloads.length > 1}
                  onChange={updateWorkload}
                  onRemove={removeWorkload}
                />
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              className="h-10 w-full border-dashed"
              onClick={addWorkload}
            >
              <Plus aria-hidden="true" /> Add Workload
            </Button>

            <div className="space-y-4 rounded-xl border bg-muted/30 p-4">
              <h3 className="text-sm font-semibold">Savings settings</h3>
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" className="mt-1 size-4 shrink-0 accent-emerald-700" checked={includeCommitment} onChange={(event) => {
                  setIncludeCommitment(event.target.checked);
                  setCalculation(null);
                }} />
                <span><span className="block font-medium">Include 20% committed capacity discount</span><span className="text-xs text-muted-foreground">Optional hypothetical discount, applied after model optimization, batching and caching.</span></span>
              </label>
              <p className="text-xs text-muted-foreground">Model downgrade, routing, batch processing and prefix caching are evaluated automatically when you calculate savings.</p>
            </div>

            <div className="grid gap-3 border-t pt-5 sm:grid-cols-2">
              <div className="space-y-2">
                <button
                  type="submit"
                  value="cost"
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Calculator className="size-4" aria-hidden="true" /> Calculate Cost
                </button>
                <p className="text-center text-xs text-muted-foreground">
                  Current monthly cost without any optimizations.
                </p>
              </div>
              <div className="space-y-2">
                <button
                  type="submit"
                  value="savings"
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  <TrendingDown className="size-4" aria-hidden="true" /> Calculate Savings
                </button>
                <p className="text-center text-xs text-muted-foreground">
                  Compare all optimization strategies and estimate savings.
                </p>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {baseline && <BaselineResults results={baseline} />}
      {calculation && <CalculationResults results={calculation} workloads={workloads} />}
    </div>
  );
}
