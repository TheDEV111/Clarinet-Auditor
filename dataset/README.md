# Clarity Vulnerability Dataset (Milestone 1)

This folder contains the curated dataset of Clarity smart contract vulnerability snippets and standard SIP non-compliance patterns. It is organized to fulfill **Milestone 1** of the Stacks Q2 2026 grant deliverables.

---

## 1. Directory Structure

- `snippets/`: Folder containing annotated JSON files representing vulnerable smart contract examples.
- `scripts/`: Data pipeline and checking scripts.
  - [dataset_tool.py](file:///home/henry/projects/Clarinet-Auditor/dataset/scripts/dataset_tool.py): Standard validation tool to verify snippet schemas and output statistical breakdowns.

---

## 2. Annotation Schema

Every annotated snippet must be structured as a JSON object within an array, following this format:

```json
{
  "id": "CLAR-VULN-XXX",
  "category": "Integer overflow / underflow" | "SIP compliance gaps" | "Improper principal checks" | "Missing error handling" | "Unprotected admin functions" | "Post-conditions absence",
  "contract_name": "Identifier of the contract snippet",
  "code": "The raw Clarity source code snippet containing the vulnerability",
  "vulnerability_line": 12, // 1-indexed line location in the source
  "severity": "critical" | "high" | "medium" | "low" | "informational",
  "description": "Detailed explanation of the security risk",
  "recommendation": "Suggested code changes or patterns to mitigate the risk"
}
```

---

## 3. How to Validate & Run Checks

To check that all dataset files are correctly annotated and meet the schema criteria:

```bash
# Run the validation tool
python3 dataset/scripts/dataset_tool.py
```

To run with full `pandas` support for advanced data engineering:
```bash
# Install dependencies
pip install -r dataset/requirements.txt

# Run the validation tool
python3 dataset/scripts/dataset_tool.py
```
