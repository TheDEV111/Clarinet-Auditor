import os
import json
try:
    import pandas as pd
    HAS_PANDAS = True
except ImportError:
    HAS_PANDAS = False
import sys

def load_dataset(directory):
    all_snippets = []
    if not os.path.exists(directory):
        print(f"Directory not found: {directory}")
        return None
        
    for root, _, files in os.walk(directory):
        for file in files:
            if file.endswith(".json"):
                file_path = os.path.join(root, file)
                try:
                    with open(file_path, "r", encoding="utf-8") as f:
                        data = json.load(f)
                        if isinstance(data, list):
                            all_snippets.extend(data)
                        elif isinstance(data, dict):
                            all_snippets.append(data)
                except Exception as e:
                    print(f"Error reading {file}: {e}")
                    
    return all_snippets

def check_schema(snippets):
    required_fields = ["id", "category", "code", "vulnerability_line", "severity", "description", "recommendation"]
    errors = 0
    for idx, snippet in enumerate(snippets):
        for field in required_fields:
            if field not in snippet:
                print(f"Error: Snippet at index {idx} (ID: {snippet.get('id', 'unknown')}) is missing required field '{field}'")
                errors += 1
    return errors

def print_stats(snippets):
    if not snippets:
        print("No snippets loaded.")
        return
        
    if HAS_PANDAS:
        df = pd.DataFrame(snippets)
        print("=== Dataset Summary Statistics ===")
        print(f"Total Annotated Snippets: {len(df)}")
        
        if "severity" in df.columns:
            print("\nBreakdown by Severity:")
            print(df["severity"].value_counts().to_string())
            
        if "category" in df.columns:
            print("\nBreakdown by Vulnerability Category:")
            print(df["category"].value_counts().to_string())
    else:
        print("=== Dataset Summary Statistics (Pure Python Fallback) ===")
        print(f"Total Annotated Snippets: {len(snippets)}")
        
        severities = {}
        categories = {}
        for s in snippets:
            sev = s.get("severity", "unknown")
            cat = s.get("category", "unknown")
            severities[sev] = severities.get(sev, 0) + 1
            categories[cat] = categories.get(cat, 0) + 1
            
        print("\nBreakdown by Severity:")
        for k, v in severities.items():
            print(f"  {k}: {v}")
            
        print("\nBreakdown by Vulnerability Category:")
        for k, v in categories.items():
            print(f"  {k}: {v}")

if __name__ == "__main__":
    # Locate snippets folder relative to this script
    script_dir = os.path.dirname(os.path.abspath(__file__))
    snippet_dir = os.path.join(os.path.dirname(script_dir), "snippets")
    
    snippets = load_dataset(snippet_dir)
    if snippets:
        errors = check_schema(snippets)
        if errors == 0:
            print("✓ All snippets passed schema validation.\n")
        else:
            print(f"✗ Found {errors} schema errors in dataset.\n")
        print_stats(snippets)
    else:
        print("No snippets found.")
