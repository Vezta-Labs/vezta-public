#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <owner/repo>"
  exit 1
fi

REPO="$1"

gh api --method PUT "repos/${REPO}/branches/main/protection" \
  -f required_pull_request_reviews.dismiss_stale_reviews=true \
  -F required_pull_request_reviews.required_approving_review_count=2 \
  -f enforce_admins=true \
  -f required_linear_history=true \
  -f allow_force_pushes=false \
  -f allow_deletions=false \
  -f restrictions= \
  -f required_status_checks.strict=true \
  -f required_status_checks.contexts[]="Validate Branch Promotion Policy" \
  -f required_status_checks.contexts[]="lint" \
  -f required_status_checks.contexts[]="test" \
  -f required_status_checks.contexts[]="build" \
  -f required_status_checks.contexts[]="CodeQL" \
  -f required_status_checks.contexts[]="Dependency Audit" \
  -f required_status_checks.contexts[]="Secret Scan"

gh api --method PUT "repos/${REPO}/branches/dev/protection" \
  -f required_pull_request_reviews.dismiss_stale_reviews=true \
  -F required_pull_request_reviews.required_approving_review_count=1 \
  -f enforce_admins=true \
  -f required_linear_history=true \
  -f allow_force_pushes=false \
  -f allow_deletions=false \
  -f restrictions= \
  -f required_status_checks.strict=true \
  -f required_status_checks.contexts[]="Validate Branch Promotion Policy" \
  -f required_status_checks.contexts[]="lint" \
  -f required_status_checks.contexts[]="test" \
  -f required_status_checks.contexts[]="build" \
  -f required_status_checks.contexts[]="CodeQL" \
  -f required_status_checks.contexts[]="Dependency Audit" \
  -f required_status_checks.contexts[]="Secret Scan"

echo "Branch protection policies applied to main and dev."
