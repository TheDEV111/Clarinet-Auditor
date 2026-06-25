;; Vulnerable contract - Integer Overflow/Underflow
(define-map balances principal uint)

(define-public (mint (amount uint) (recipient principal))
  (begin
    ;; Vulnerability: unprotected admin function (missing caller check)
    ;; Vulnerability: unsigned arithmetic without range check
    (map-set balances recipient (+ (default-to u0 (map-get? balances recipient)) amount))
    (ok true)
  )
)

(define-public (transfer (amount uint) (recipient principal))
  (let
    (
      ;; Vulnerability: improper principal check (using tx-sender instead of contract-caller)
      (sender tx-sender)
      (sender-balance (default-to u0 (map-get? balances sender)))
    )
    ;; Vulnerability: Missing error handling - raw unwrap! without explicit code
    (asserts! (>= sender-balance amount) (err u101))
    (map-set balances sender (- sender-balance amount))
    (map-set balances recipient (+ (default-to u0 (map-get? balances recipient)) amount))
    (ok true)
  )
)
