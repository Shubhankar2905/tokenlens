"use client";

import { useState } from "react";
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

export default function WorkForm() {
  const [provider, setProvider] = useState("");
  const [modelId, setModelId] = useState("");
  const [monthlyRequests, setMonthlyRequests] = useState("");
  const [inputTokens, setInputTokens] = useState("");
  const [outputTokens, setOutputTokens] = useState("");
  const [taskType, setTaskType] = useState("");
  const [qualityRequirement, setQualityRequirement] = useState("");
  const [repeatedPrefixPercentage, setRepeatedPrefixPercentage] = useState(0);
  const [batchEligiblePercentage, setBatchEligiblePercentage] = useState(0);

  const filteredModels = models.filter((model) => model.provider === provider);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!provider || !modelId || !taskType || !qualityRequirement) {
      return;
    }
    //for testing purpose remove this later
    const workload = {
      id: crypto.randomUUID(),
      provider,
      modelId,
      monthlyRequests: Number(monthlyRequests),
      inputTokens: Number(inputTokens),
      outputTokens: Number(outputTokens),
      taskType,
      qualityRequirement,
      repeatedPrefixPercentage,
      batchEligiblePercentage,
    };

    console.log(workload);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Configure your workload</CardTitle>
        <CardDescription>
          Enter your current AI usage to discover potential savings.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="provider">Provider</Label>

              <Select
                required
                value={provider || null}
                onValueChange={(value) => {
                  setProvider(value ?? "");
                  setModelId("");
                }}
              >
                <SelectTrigger id="provider" className="w-full">
                  <SelectValue placeholder="Select provider">
                    {providers.find((p) => p.id === provider)?.name}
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="model">AI Model</Label>

              <Select
                required
                value={modelId || null}
                onValueChange={(value) => setModelId(value ?? "")}
                disabled={!provider}
              >
                <SelectTrigger id="model" className="w-full">
                  <SelectValue placeholder="Select model">
                    {filteredModels.find((m) => m.id === modelId)?.name}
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
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="monthlyRequests">Monthly Requests</Label>

            <Input
              id="monthlyRequests"
              type="number"
              min={1}
              step={1}
              required
              placeholder="e.g. 100000"
              value={monthlyRequests}
              onChange={(e) => setMonthlyRequests(e.target.value)}
            />

            <p className="text-sm text-muted-foreground">
              Number of API requests made per month.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="inputTokens">Average Input Tokens</Label>

              <Input
                id="inputTokens"
                type="number"
                min={1}
                step={1}
                required
                placeholder="e.g. 1000"
                value={inputTokens}
                onChange={(e) => setInputTokens(e.target.value)}
              />

              <p className="text-sm text-muted-foreground">
                Average tokens sent to the AI per request.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="outputTokens">Average Output Tokens</Label>

              <Input
                id="outputTokens"
                type="number"
                min={0}
                step={1}
                required
                placeholder="e.g. 500"
                value={outputTokens}
                onChange={(e) => setOutputTokens(e.target.value)}
              />

              <p className="text-sm text-muted-foreground">
                Average tokens generated by the AI per request.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="taskType">Task Type</Label>

            <Select
              required
              value={taskType || null}
              onValueChange={(value) => setTaskType(value ?? "")}
            >
              <SelectTrigger id="taskType" className="w-full">
                <SelectValue placeholder="Select task type">
                  {taskTypes.find((task) => task.id === taskType)?.name}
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
          </div>

          <div className="space-y-2">
            <Label htmlFor="qualityRequirement">Quality Requirement</Label>

            <Select
              required
              value={qualityRequirement || null}
              onValueChange={(value) => setQualityRequirement(value ?? "")}
            >
              <SelectTrigger id="qualityRequirement" className="w-full">
                <SelectValue placeholder="Select quality requirement">
                  {
                    qualityRequirements.find(
                      (quality) => quality.id === qualityRequirement,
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
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label id="prefix-label">Repeated Prompt Prefix</Label>

              <span className="text-sm font-semibold">
                {repeatedPrefixPercentage}%
              </span>
            </div>

            <Slider
              aria-labelledby="prefix-label"
              min={0}
              max={100}
              step={1}
              value={[repeatedPrefixPercentage]}
              onValueChange={(value) =>
                setRepeatedPrefixPercentage(
                  typeof value === "number" ? value : value[0],
                )
              }
            />

            <p className="text-sm text-muted-foreground">
              Percentage of input tokens that remain the same at the beginning
              of every request.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label id="batch-label">Batch-Eligible Requests</Label>

              <span className="text-sm font-semibold">
                {batchEligiblePercentage}%
              </span>
            </div>

            <Slider
              aria-labelledby="batch-label"
              min={0}
              max={100}
              step={1}
              value={[batchEligiblePercentage]}
              onValueChange={(value) =>
                setBatchEligiblePercentage(
                  typeof value === "number" ? value : value[0],
                )
              }
            />

            <p className="text-sm text-muted-foreground">
              Percentage of requests that can wait up to 24 hours for a
              response.
            </p>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={!provider || !modelId || !taskType || !qualityRequirement}
          >
            Calculate Savings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
