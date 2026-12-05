---
name: security-audit
description: >-
  Structured security review, threat modeling, malware/obfuscation triage, and
  hardening workflow for WebGuard and target modules. Use when the user asks for
  a security audit, penetration/hacker-mindset review, vulnerability hunt,
  reverse-engineering inspection of suspicious payloads/scripts, or hardening
  endpoints and scanners.
---

# WebGuard Security Audit & Threat-Modeling Runbook

Follow this 5-step defensive AppSec workflow whenever conducting a security review or hardening a module. Stay strictly within defensive engineering, safe synthetic validation, and authorized audit scope.

## Steps

1. **Map the Attack Surface & Trust Boundaries**
   - Identify every entry point in scope (API routes in `backend/app/api/routes.py`, HTTP/Playwright scanners, proxy endpoints, client rendering in `frontend/app/`).
   - Trace untrusted inputs from source to sink (network calls, subprocesses, regexes, HTML/iframe rendering, filesystem paths, serialization).

2. **Adversarial Threat Model (Attacker Mindset)**
   - Enumerate realistic abuse scenarios across key classes:
     - **SSRF / Redirects / DNS Rebinding:** Check URL sanitization and outbound `httpx`/Playwright navigation paths.
     - **Injection & XSS:** Check escaping, proxy HTML rewriting, `dangerouslySetInnerHTML`, template strings, and SQL/command boundaries.
     - **Secret / Stack-Trace / URI Leakage:** Check error handlers, logs, and API responses.
     - **DoS / Resource Exhaustion:** Check timeouts, bounded loops/slices, payload size caps, concurrency semaphores, and ReDoS-prone regexes.
     - **Supply-Chain & Script Abuse (Static RE Triage):** Inspect suspicious scripts/assets for obfuscation (`eval`, `Function`, encoded droppers), unauthorized beacon endpoints, or missing SRI/CSP guards.

3. **Verify Root Cause in Existing Code**
   - Read only the relevant files and call sites directly before classifying an issue as exploitable or mitigated. Distinguish **confirmed vulnerabilities** from **defense-in-depth improvements**.

4. **Implement Minimal, Hardened Fixes**
   - Apply the simplest secure-by-design fix at the trust boundary (strict allowlists, bounded timeouts, content-type/magic-byte checks, CSP/header hardening) without duplicating logic or introducing Tailwind CSS in frontend files.

5. **Prove with Security Regression Tests & Build Checks**
   - Add or run offline-safe `pytest` regression tests simulating benign attack inputs via mock transports (`test_scanners_security.py`, `test_ssrf_and_security.py`, `test_api_endpoints.py`, etc.).
   - Run frontend verification (`npx tsc --noEmit`, `npx eslint`, and `npm run build --prefix frontend`) if TypeScript/UI files were touched.
