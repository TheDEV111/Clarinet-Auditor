import { Command } from "commander";
import * as fs from "fs";
import * as path from "path";
import { queryLLM, ScanOptions, AuditReport, Finding } from "@clarity-audit/analyzer";

const program = new Command();

// Simple ANSI color helpers to make terminal output look premium
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  orange: "\x1b[38;5;208m",
  bgRed: "\x1b[41m",
  bgGreen: "\x1b[42m"
};

program
  .name("clarity-audit")
  .description("AI-powered security auditor and vulnerability scanner for Clarity 5 smart contracts")
  .version("1.0.0")
  .argument("<file>", "Path to the Clarity (.clar) contract file")
  .option("-p, --provider <provider>", "LLM Provider (gemini | venice | openai | anthropic)")
  .option("-m, --model <model>", "LLM Model override")
  .option("-k, --api-key <key>", "API key override")
  .option("-o, --output <path>", "Output report JSON to a file instead of stdout")
  .option("--pretty", "Pretty print the report in the terminal instead of raw JSON")
  .action(async (filePath, options) => {
    try {
      const absolutePath = path.resolve(filePath);
      if (!fs.existsSync(absolutePath)) {
        console.error(`${colors.red}Error: File not found at ${absolutePath}${colors.reset}`);
        process.exit(1);
      }

      const fileExtension = path.extname(absolutePath);
      if (fileExtension !== ".clar") {
        console.warn(`${colors.yellow}Warning: File does not have a .clar extension. Scanning anyway...${colors.reset}\n`);
      }

      const contractCode = fs.readFileSync(absolutePath, "utf-8");
      
      if (options.pretty) {
        console.log(`${colors.bright}${colors.cyan}====================================================`);
        console.log(`🔍 Clarity AI Auditor: Scanning ${path.basename(filePath)}`);
        console.log(`====================================================${colors.reset}\n`);
      }

      const scanOptions: ScanOptions = {
        apiKey: options.apiKey,
        provider: options.provider,
        model: options.model
      };

      const report: AuditReport = await queryLLM(contractCode, scanOptions);
      report.contract_name = path.basename(filePath, ".clar");

      if (options.output) {
        const outputPath = path.resolve(options.output);
        fs.writeFileSync(outputPath, JSON.stringify(report, null, 2), "utf-8");
        if (options.pretty) {
          console.log(`${colors.green}✓ Report successfully written to ${outputPath}${colors.reset}`);
        } else {
          console.log(JSON.stringify({ success: true, path: outputPath }));
        }
        return;
      }

      if (options.pretty) {
        printPrettyReport(report);
      } else {
        console.log(JSON.stringify(report, null, 2));
      }
      
      // If critical or high vulnerabilities are found, exit with non-zero code to support CI/CD pipeline blocking
      const blockableFindings = report.findings.filter(f => f.severity === "critical" || f.severity === "high");
      if (blockableFindings.length > 0) {
        if (options.pretty) {
          console.log(`\n${colors.red}${colors.bright}❌ Audit Failed: ${blockableFindings.length} high-severity vulnerability/vulnerabilities found.${colors.reset}`);
        }
        process.exit(1);
      } else {
        if (options.pretty) {
          console.log(`\n${colors.green}${colors.bright}✓ Audit Passed: No critical or high-severity vulnerabilities detected.${colors.reset}`);
        }
        process.exit(0);
      }

    } catch (error: any) {
      console.error(`${colors.red}${colors.bright}Error during scanning: ${error.message}${colors.reset}`);
      process.exit(1);
    }
  });

function printPrettyReport(report: AuditReport) {
  console.log(`${colors.bright}Report Summary:${colors.reset}`);
  console.log(`  Timestamp: ${report.timestamp}`);
  console.log(`  Contract Name: ${report.contract_name || "Unknown"}`);
  console.log(`  Vulnerabilities Found:`);
  console.log(`    - Critical:     ${report.summary.criticalCount > 0 ? colors.red : ""}${report.summary.criticalCount}${colors.reset}`);
  console.log(`    - High:         ${report.summary.highCount > 0 ? colors.orange : ""}${report.summary.highCount}${colors.reset}`);
  console.log(`    - Medium:       ${report.summary.mediumCount > 0 ? colors.yellow : ""}${report.summary.mediumCount}${colors.reset}`);
  console.log(`    - Low:          ${report.summary.lowCount > 0 ? colors.blue : ""}${report.summary.lowCount}${colors.reset}`);
  console.log(`    - Info:         ${report.summary.infoCount}${colors.reset}\n`);

  if (report.findings.length === 0) {
    console.log(`${colors.green}${colors.bright}🎉 No vulnerabilities detected! The contract is clean.${colors.reset}`);
    return;
  }

  console.log(`${colors.bright}Detailed Findings:${colors.reset}`);
  report.findings.forEach((finding: Finding, index: number) => {
    let severityBadge = "";
    switch (finding.severity) {
      case "critical":
        severityBadge = `${colors.bgRed}${colors.white}${colors.bright} CRITICAL ${colors.reset}`;
        break;
      case "high":
        severityBadge = `${colors.orange}${colors.bright}[HIGH]${colors.reset}`;
        break;
      case "medium":
        severityBadge = `${colors.yellow}${colors.bright}[MEDIUM]${colors.reset}`;
        break;
      case "low":
        severityBadge = `${colors.blue}${colors.bright}[LOW]${colors.reset}`;
        break;
      case "informational":
        severityBadge = `${colors.green}[INFO]${colors.reset}`;
        break;
    }

    console.log(`\n----------------------------------------------------`);
    console.log(`${colors.bright}Finding #${index + 1}: ${severityBadge} ${colors.cyan}${finding.category}${colors.reset}`);
    console.log(`${colors.bright}Line ${finding.line_number}${colors.reset}`);
    console.log(`\n${colors.bright}Description:${colors.reset}\n  ${finding.description}`);
    console.log(`\n${colors.bright}Recommendation:${colors.reset}\n  ${finding.recommendation}`);
    console.log(`\n${colors.bright}Confidence:${colors.reset} ${finding.confidence}`);
  });
}

program.parse(process.argv);
