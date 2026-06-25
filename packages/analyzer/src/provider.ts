import { AuditReport } from "./types";
import { SYSTEM_PROMPT } from "./prompts";

export interface ScanOptions {
  apiKey?: string;
  provider?: "venice" | "openai" | "anthropic" | "gemini";
  model?: string;
}

export async function queryLLM(contractCode: string, options: ScanOptions = {}): Promise<AuditReport> {
  const provider = options.provider || 
                   (process.env.GEMINI_API_KEY ? "gemini" :
                    process.env.VENICE_API_KEY ? "venice" : 
                    process.env.OPENAI_API_KEY ? "openai" : 
                    process.env.ANTHROPIC_API_KEY ? "anthropic" : "gemini");
  
  const apiKey = options.apiKey || 
                 (provider === "gemini" ? process.env.GEMINI_API_KEY :
                  provider === "venice" ? process.env.VENICE_API_KEY :
                  provider === "openai" ? process.env.OPENAI_API_KEY :
                  process.env.ANTHROPIC_API_KEY);
                  
  if (!apiKey) {
    throw new Error(`API Key for provider '${provider}' is not configured. Please set the appropriate environment variable (GEMINI_API_KEY, VENICE_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY).`);
  }

  if (provider === "gemini") {
    const model = options.model || process.env.GEMINI_MODEL || "gemini-1.5-pro";
    return callOpenAICompatible(apiKey, "https://generativelanguage.googleapis.com/v1beta/openai", model, contractCode);
  } else if (provider === "venice") {
    const model = options.model || process.env.VENICE_MODEL || "llama-3.3-70b-instruct";
    return callOpenAICompatible(apiKey, "https://api.venice.ai/api/v1", model, contractCode);
  } else if (provider === "openai") {
    const model = options.model || process.env.OPENAI_MODEL || "gpt-4o-mini";
    return callOpenAICompatible(apiKey, "https://api.openai.com/v1", model, contractCode);
  } else if (provider === "anthropic") {
    const model = options.model || process.env.ANTHROPIC_MODEL || "claude-3-haiku-20240307";
    return callAnthropic(apiKey, model, contractCode);
  } else {
    throw new Error(`Unsupported provider: ${provider}`);
  }
}

async function callOpenAICompatible(apiKey: string, baseUrl: string, model: string, contractCode: string): Promise<AuditReport> {
  const url = `${baseUrl.replace(/\/$/, "")}/chat/completions`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Please scan this Clarity smart contract:\n\n${contractCode}` }
      ],
      response_format: { type: "json_object" }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API call failed with status ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error("Empty response from LLM API");
  }

  return parseAndValidateReport(rawText);
}

async function callAnthropic(apiKey: string, model: string, contractCode: string): Promise<AuditReport> {
  const url = "https://api.anthropic.com/v1/messages";
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        { role: "user", content: `Please scan this Clarity smart contract:\n\n${contractCode}` }
      ]
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Anthropic API call failed with status ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  const rawText = data.content?.[0]?.text;
  if (!rawText) {
    throw new Error("Empty response from Anthropic API");
  }

  return parseAndValidateReport(rawText);
}

function parseAndValidateReport(text: string): AuditReport {
  let cleanedText = text.trim();
  if (cleanedText.startsWith("```json")) {
    cleanedText = cleanedText.substring(7);
  }
  if (cleanedText.startsWith("```")) {
    cleanedText = cleanedText.substring(3);
  }
  if (cleanedText.endsWith("```")) {
    cleanedText = cleanedText.substring(0, cleanedText.length - 3);
  }
  cleanedText = cleanedText.trim();

  try {
    const parsed = JSON.parse(cleanedText) as AuditReport;
    
    if (!parsed.findings || !Array.isArray(parsed.findings)) {
      parsed.findings = [];
    }
    
    const summary = {
      criticalCount: 0,
      highCount: 0,
      mediumCount: 0,
      lowCount: 0,
      infoCount: 0
    };
    
    parsed.findings.forEach((finding: any) => {
      const sev = (finding.severity || "informational").toLowerCase();
      if (sev === "critical") summary.criticalCount++;
      else if (sev === "high") summary.highCount++;
      else if (sev === "medium") summary.mediumCount++;
      else if (sev === "low") summary.lowCount++;
      else summary.infoCount++;
      
      finding.line_number = Number(finding.line_number) || 1;
    });
    
    parsed.summary = summary;
    parsed.timestamp = parsed.timestamp || new Date().toISOString();
    
    return parsed;
  } catch (e: any) {
    throw new Error(`Failed to parse LLM response as JSON: ${e.message}\nRaw response was:\n${text}`);
  }
}
