# Clarity 5 AI Auditor & Vulnerability Scanner

An AI-powered smart contract security companion focused entirely on the unique, decidable nature of the Clarity smart contract language. This tool parses Clarity 5 contract code to flag edge cases, integer overflow patterns, improper principal checks, SIP compliance gaps, missing error handling, and post-conditions absence — all before the contract reaches mainnet.

---

## 1. Monorepo Structure

This project is configured as a `pnpm` workspace monorepo:

| Package / Folder | Purpose |
| :--- | :--- |
| [`packages/analyzer/`](file:///home/henry/projects/Clarinet-Auditor/packages/analyzer) | Shared core library containing LLM system prompts, types, and provider client wraps. |
| [`packages/cli/`](file:///home/henry/projects/Clarinet-Auditor/packages/cli) | Node.js command-line interface accepting `.clar` files and outputting structured JSON reports. |
| [`packages/web/`](file:///home/henry/projects/Clarinet-Auditor/packages/web) | Next.js 14 Web Playground with Monaco editor and finding details viewer. |
| [`dataset/`](file:///home/henry/projects/Clarinet-Auditor/dataset) | Dataset curation framework containing vulnerability snippets and schemas. |

---

## 2. Setup & Installation

Ensure you have [pnpm](https://pnpm.io/) and Node.js v18+ installed.

### 1. Install Workspace Dependencies
From the root of the project, run:
```bash
pnpm install
```

### 2. Build the Packages
Compile the TypeScript code:
```bash
pnpm run build
```

---

## 3. Configuration & API Keys

The AI Auditor supports Venice AI (compatible with your $25 voucher), OpenAI, and Anthropic APIs. You can set the following environment variables:

- `VENICE_API_KEY`: Your Venice AI API key (uses `llama-3.3-70b-instruct` by default).
- `OPENAI_API_KEY`: Your OpenAI API key (uses `gpt-4o-mini` by default).
- `ANTHROPIC_API_KEY`: Your Anthropic API key (uses `claude-3-haiku` by default).

To configure environment variables for local testing, create a `.env` file in the root or set them in your terminal session:
```bash
export VENICE_API_KEY="your-venice-api-key-here"
```

---

## 4. Usage Guides

### Command-Line Interface (CLI)

You can run the CLI directly from the root workspace using:
```bash
pnpm cli <path-to-contract.clar> [options]
```

Or run the compiled binary:
```bash
node packages/cli/bin/audit.js <path-to-contract.clar> [options]
```

#### CLI Options:
* `-p, --provider <name>`: Define LLM provider (`venice` | `openai` | `anthropic`). Defaults to Venice if `VENICE_API_KEY` is present.
* `-m, --model <name>`: Override default model.
* `-k, --api-key <key>`: Pass key directly.
* `-o, --output <path>`: Write JSON report to a file instead of stdout.
* `--pretty`: Format report outputs in the terminal using ANSI colors.

#### Example Run (Pretty Mode):
```bash
node packages/cli/bin/audit.js test-contract.clar --pretty
```

### Web Playground

Start the Next.js development server:
```bash
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

The playground features:
- Tabs for loading **vulnerable smart contract examples** instantly (e.g. Integer Overflow, Improper Principal checks).
- A Monaco editor with syntax-colored brackets.
- A settings modal to switch providers (Venice, OpenAI, Anthropic), adjust model overrides, and input API keys securely.
- An interactive, color-coded Findings panel highlighting severity counts and providing code recommendations.

---

## 5. Integrating with Workflows (Hooks)

### Local Git Pre-Commit Hook
You can automatically run security checks on staged contracts and prevent vulnerabilities from being committed to repository history:
1. Create or edit `.git/hooks/pre-commit` in your repository:
   ```bash
   #!/bin/sh
   # Scan modified Clarity contracts before commit
   STAGED_CONTRACTS=$(git diff --cached --name-only --diff-filter=ACM | grep '\.clar$')
   if [ -n "$STAGED_CONTRACTS" ]; then
     echo "🔍 Running pre-commit Clarity AI Auditor checks..."
     for contract in $STAGED_CONTRACTS; do
       node packages/cli/bin/audit.js "$contract" --pretty
       if [ $? -ne 0 ]; then
         echo "❌ Commit blocked: Security vulnerabilities found in $contract."
         exit 1
       fi
     done
     echo "✓ Security checks passed."
   fi
   ```
2. Make the script hook file executable:
   ```bash
   chmod +x .git/hooks/pre-commit
   ```

### Clarinet Integration Hook
To configure the auditor to trigger as a pre-check inside your `Clarinet` testing pipelines, add a pre-check definition block in your `Clarinet.toml` configuration:
```toml
[hooks]
pre-check = "node packages/cli/bin/audit.js contracts/my-contract.clar --pretty"
```
