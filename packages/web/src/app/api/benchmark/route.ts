import { NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";

export async function GET() {
  try {
    // Resolve the benchmark results path relative to packages/web workspace
    const filePath = path.resolve(process.cwd(), "../analyzer/benchmark-result.json");
    
    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        { error: "Benchmark results file not found. Run pnpm run benchmark first." },
        { status: 404 }
      );
    }
    
    const content = fs.readFileSync(filePath, "utf-8");
    const data = JSON.parse(content);
    
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error loading benchmark results:", error);
    const message = error instanceof Error ? error.message : "Failed to load benchmark results.";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
