import os
import json

# Define list inputs for procedural combinations to generate unique variations
owner_names = ["contract-owner", "owner", "admin-address", "auth-owner", "pool-manager", "guardian", "vault-admin", "governor", "creator-address", "super-user"]
func_names_principal = ["release-funds", "withdraw-deposit", "execute-unlock", "reclaim-escrow", "transfer-vault", "unlock-tokens", "terminate-pool", "approve-proposal"]
func_names_overflow = ["mint", "mint-tokens", "issue-shares", "generate-supply", "claim-interest", "accrued-payout", "distribute-reward", "add-liquidity"]
func_names_missing_error = ["withdraw", "claim-deposit", "unstake-shares", "redeem-tokens", "refund-stx", "fetch-balance", "get-owner-profile"]
func_names_admin = ["set-fee-rate", "update-price", "pause-contract", "adjust-limits", "update-reward-rate", "set-mint-price", "adjust-tax-rate"]
func_names_post = ["buy-token-mint", "purchase-nft", "deposit-to-vault", "stake-tokens", "transfer-escrow", "send-stx-fee", "swap-tokens-mint"]

rate_vars = ["fee-rate", "tax-multiplier", "reward-index", "interest-rate", "pool-ratio", "swap-multiplier"]
supply_vars = ["total-supply", "supply-counter", "minted-tokens", "total-minted", "shares-outstanding", "issued-amount"]
cap_vars = ["MAX_SUPPLY", "SUPPLY_CAP", "TOKEN_LIMIT", "MAX_CAP", "MINT_LIMIT", "GLOBAL_LIMIT"]
cap_vals = ["u1000000", "u5000000", "u100000000", "u50000", "u250000", "u500000000"]
map_names = ["deposits", "balances", "user-vaults", "staked-amounts", "collateral-map", "user-stakes", "account-ledgers"]
token_paths = [
  "'.token-ft-trait",
  "'.sip-010-token",
  "'SP3FBR2AGK5H9QBDWX5ADEP6A37AZ6XX1Y78GE95A.token-ft",
  "'.wrapped-stx-token",
  "'.community-token-ft"
]

# Baseline templates containing ;; VULN_HERE comment marker to find line index
templates = {
  "Improper principal checks": [
    """{comments}
;; Escrow contract variation {i}
(define-data-var {owner_var} principal tx-sender)

(define-public ({func_name})
  (begin
    ;; VULN_HERE
    (asserts! (is-eq tx-sender (var-get {owner_var})) (err {err_code}))
    (as-contract (stx-transfer? {amount} tx-sender (var-get {owner_var})))
  )
)""",
    """{comments}
;; Governance parameter controller variation {i}
(define-data-var {owner_var} principal tx-sender)
(define-data-var {rate_var} uint u10)

(define-public ({func_name} (new-rate uint))
  (begin
    ;; VULN_HERE
    (asserts! (is-eq tx-sender (var-get {owner_var})) (err {err_code}))
    (ok (var-set {rate_var} new-rate))
  )
)"""
  ],
  
  "Integer overflow / underflow": [
    """{comments}
;; Capped token mint logic variation {i}
(define-data-var {supply_var} uint u0)
(define-constant {cap_var} {cap_val})

(define-public ({func_name} (amount uint))
  (begin
    ;; VULN_HERE
    (var-set {supply_var} (+ (var-get {supply_var}) amount))
    (ok true)
  )
)""",
    """{comments}
;; Reward distribution tracker variation {i}
(define-data-var {reward_var} uint u0)
(define-constant {max_reward} {cap_val})

(define-public ({func_name} (user-reward uint))
  (begin
    ;; VULN_HERE
    (var-set {reward_var} (+ (var-get {reward_var}) user-reward))
    (ok true)
  )
)"""
  ],
  
  "SIP compliance gaps": [
    """{comments}
;; FT Token complying with SIP-010 - variation {i}
(impl-trait 'SP3FBR2AGK5H9QBDWX5ADEP6A37AZ6XX1Y78GE95A.sip-010-trait-ft-standard.sip-010-trait)

;; VULN_HERE
(define-public (transfer (amount uint) (sender principal) (recipient principal))
  (begin
    (ok true)
  )
)""",
    """{comments}
;; NFT Token complying with SIP-009 - variation {i}
(impl-trait 'SP2PABGDNV0AG856G1S8S0PGN45756DP12.nft-trait.nft-trait)

;; VULN_HERE
(define-public (transfer (token-id uint) (sender principal) (recipient principal))
  (begin
    (ok true)
  )
)"""
  ],
  
  "Missing error handling": [
    """{comments}
;; Unsafe Vault map read - variation {i}
(define-map {map_name} principal uint)

(define-public ({func_name})
  (let
    (
      ;; VULN_HERE
      (amount (unwrap-panic (map-get? {map_name} tx-sender)))
    )
    (begin
      (map-delete {map_name} tx-sender)
      (as-contract (stx-transfer? amount tx-sender contract-caller))
    )
  )
)""",
    """{comments}
;; Unsafe Registry lookup - variation {i}
(define-map {map_name} uint principal)

(define-public ({func_name} (id uint))
  (let
    (
      ;; VULN_HERE
      (owner-p (unwrap-panic (map-get? {map_name} id)))
    )
    (begin
      (ok owner-p)
    )
  )
)"""
  ],
  
  "Unprotected admin functions": [
    """{comments}
;; Unprotected contract parameters - variation {i}
(define-data-var {rate_var} uint u10)
(define-data-var {admin_var} principal tx-sender)

(define-public ({func_name} (new-rate uint))
  (begin
    ;; VULN_HERE
    (var-set {rate_var} new-rate)
    (ok true)
  )
)""",
    """{comments}
;; Unprotected administration setter - variation {i}
(define-data-var {admin_var} principal tx-sender)

(define-public ({func_name} (new-admin principal))
  (begin
    ;; VULN_HERE
    (var-set {admin_var} new-admin)
    (ok true)
  )
)"""
  ],
  
  "Post-conditions absence": [
    """{comments}
;; Unchecked stx purchase response flow - variation {i}
(define-public ({func_name} (amount uint))
  (begin
    ;; VULN_HERE
    (stx-transfer? amount tx-sender (as-contract tx-sender))
    (ok true)
  )
)""",
    """{comments}
;; Unchecked token transfer staking flow - variation {i}
(define-public ({func_name} (amount uint))
  (begin
    ;; VULN_HERE
    (contract-call? {token_path} transfer amount tx-sender (as-contract tx-sender))
    (ok true)
  )
)"""
  ]
}

def generate_comments(i):
  num_lines = i % 8
  return "\n".join([f";; Autogenerated safety control line header {j}" for j in range(num_lines)])

def get_vuln_line_and_strip(raw_code):
  lines = raw_code.split("\n")
  vuln_line = -1
  for idx, l in enumerate(lines):
    if ";; VULN_HERE" in l:
      # The vulnerability occurs on the line immediately following the marker
      vuln_line = idx + 1 # 1-based index (which shifts up to idx + 1 when removing the marker)
      break
  if vuln_line != -1:
    lines.pop(vuln_line - 1)
  return vuln_line, "\n".join(lines)

def build_procedural_snippets():
  print("Generating 35 synthetic snippets for each of the 6 categories...")
  
  categories = list(templates.keys())
  overall_counter = 7 # Starting after original 6 snippets (CLAR-VULN-001 to 006)
  
  # Ensure the directory exists
  script_dir = os.path.dirname(os.path.abspath(__file__))
  snippets_dir = os.path.join(os.path.dirname(script_dir), "snippets")
  os.makedirs(snippets_dir, exist_ok=True)
  
  for cat_idx, category in enumerate(categories):
    generated_snippets = []
    
    # Severity mappings based on category standard
    if category in ["Unprotected admin functions", "Post-conditions absence"]:
      severity = "critical"
    elif category in ["Improper principal checks", "SIP compliance gaps"]:
      severity = "high"
    else:
      severity = "medium"
      
    for i in range(35):
      id_str = f"CLAR-VULN-{overall_counter:03d}"
      contract_name = f"synthetic-{category.lower().replace(' ', '-').replace('/', '-')}-{i+1}"
      
      # Select template type
      template_idx = i % len(templates[category])
      raw_tpl = templates[category][template_idx]
      
      # Prepare parameters
      comments = generate_comments(i)
      owner_var = owner_names[i % len(owner_names)]
      admin_var = owner_names[(i + 1) % len(owner_names)]
      rate_var = rate_vars[i % len(rate_vars)]
      supply_var = supply_vars[i % len(supply_vars)]
      reward_var = supply_vars[(i + 1) % len(supply_vars)]
      cap_var = cap_vars[i % len(cap_vars)]
      max_reward = cap_vars[(i + 1) % len(cap_vars)]
      cap_val = cap_vals[i % len(cap_vals)]
      map_name = map_names[i % len(map_names)]
      token_path = token_paths[i % len(token_paths)]
      
      err_code = f"u{100 + i}"
      amount = f"u{(i + 1) * 1000}"
      
      # Select specific function name list
      if category == "Improper principal checks":
        func_name = func_names_principal[i % len(func_names_principal)]
        description = f"Uses phishing-vulnerable 'tx-sender' variable for identity assertions in administrative function '{func_name}'."
        recommendation = f"Replace 'tx-sender' check with 'contract-caller' to safeguard callers against malicious contract call intercepts."
      elif category == "Integer overflow / underflow":
        func_name = func_names_overflow[i % len(func_names_overflow)]
        description = f"Performs arithmetic addition for token allocation in function '{func_name}' without checking limits against supply parameters."
        recommendation = "Assert that supply changes remain strictly within defined boundaries before modifying state values."
      elif category == "SIP compliance gaps":
        func_name = "transfer"
        description = f"Omits mandatory SIP standard requirements inside Fungible or Non-Fungible Token compliance signatures."
        recommendation = "Modify method signature to adhere fully to SIP dynamic standards specifications."
      elif category == "Missing error handling":
        func_name = func_names_missing_error[i % len(func_names_missing_error)]
        description = f"Employs abrupt transactional 'unwrap-panic' on map lookup operations inside administrative endpoint '{func_name}'."
        recommendation = f"Gracefully handle missing map keys by utilizing 'unwrap!' combined with response code bounds (e.g. (err {err_code}))."
      elif category == "Unprotected admin functions":
        func_name = func_names_admin[i % len(func_names_admin)]
        description = f"Exposes administrative state updates inside public function '{func_name}' without any conditional caller ownership validations."
        recommendation = f"Protect function using an authorization guard asserting caller identity: (asserts! (is-eq contract-caller (var-get {admin_var})) (err {err_code}))."
      else: # Post-conditions absence
        func_name = func_names_post[i % len(func_names_post)]
        description = f"Ignores response values returned by internal transfer checks inside transaction call pipeline '{func_name}'."
        recommendation = "Enforce return codes by wrapping transfer statements in dynamic error checks or assertions (e.g. using try!)."
      
      # Populate template placeholders
      code_formatted = raw_tpl.format(
        comments=comments,
        i=i+1,
        owner_var=owner_var,
        admin_var=admin_var,
        func_name=func_name,
        rate_var=rate_var,
        supply_var=supply_var,
        reward_var=reward_var,
        cap_var=cap_var,
        max_reward=max_reward,
        cap_val=cap_val,
        map_name=map_name,
        token_path=token_path,
        err_code=err_code,
        amount=amount
      )
      
      # Calculate vulnerability line and clean placeholder comment
      vulnerability_line, final_code = get_vuln_line_and_strip(code_formatted)
      
      generated_snippets.append({
        "id": id_str,
        "category": category,
        "contract_name": contract_name,
        "code": final_code,
        "vulnerability_line": vulnerability_line,
        "severity": severity,
        "description": description,
        "recommendation": recommendation
      })
      
      overall_counter += 1
      
    # Write to target category file
    category_file_name = f"generated_{category.lower().replace(' ', '_').replace('/', '_')}.json"
    category_file_path = os.path.join(snippets_dir, category_file_name)
    with open(category_file_path, "w", encoding="utf-8") as f:
      json.dump(generated_snippets, f, indent=2)
      
    print(f"✓ Generated {len(generated_snippets)} snippets in {category_file_path}")
    
  print(f"\nAll synthetic snippets generated successfully! Total snippets: {overall_counter - 1}")

if __name__ == "__main__":
  build_procedural_snippets()
