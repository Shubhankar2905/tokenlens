export const providers = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google Gemini" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "mistral", name: "Mistral AI" },
  { id: "groq", name: "Groq" },
] as const;

export const taskTypes = [
  { id: "chat", name: "Chat" },
  { id: "classification", name: "Classification / Extraction" },
  { id: "summarization", name: "Summarization" },
  { id: "code-generation", name: "Code Generation" },
  { id: "rag", name: "RAG / Q&A" },
  { id: "agentic", name: "Agentic / Multi-step" },
] as const;

export const qualityRequirements = [
  { id: "frontier", name: "Must stay frontier" },
  { id: "good-enough", name: "Good enough is fine" },
  { id: "cheapest", name: "Cheapest that works" },
] as const;

