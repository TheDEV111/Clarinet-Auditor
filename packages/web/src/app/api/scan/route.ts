import { NextRequest, NextResponse } from "next/server";
import { queryLLM, ScanOptions } from "@clarity-audit/analyzer";

export async function POST(req: NextRequest) {
  try {
    const { code, provider, model, apiKey } = await req.json();

    if (!code || typeof code !== "string") {
      return NextResponse.json(
        { error: "Contract code is required and must be a string." },
        { status: 400 }
      );
    }

    // Set options based on payload. If apiKey is not provided, queryLLM will try process.env.
    const scanOptions: ScanOptions = {
      provider: provider || "venice",
      model: model || undefined,
      apiKey: apiKey || undefined
    };

    const report = await queryLLM(code, scanOptions);
    return NextResponse.json(report);

  } catch (error) {
    console.error("Scan error in API route:", error);
    const message = error instanceof Error ? error.message : "An unexpected error occurred during the scan.";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
