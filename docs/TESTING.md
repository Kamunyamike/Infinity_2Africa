# CloudDesk — Testing Results

Run on 4 December 2026 against the `hackathon-edition` branch (Node 22, Chrome headless).

| Check | Result |
|---|---|
| Strict type-check (`vue-tsc --noEmit`) | ✅ Pass |
| Production build (`npm run build`) | ✅ Pass |
| Unit tests (`npm test`) | ✅ 42 / 42 passed |
| End-to-end walkthrough (`scripts/e2e-walkthrough.mjs`) | ✅ 34 / 34 checks passed, 0 console errors |

## Unit tests

```
 ✓ tests/stores.spec.ts > workspace lifecycle > goes stopped → provisioning → running → stopping → stopped and bills
 ✓ tests/stores.spec.ts > workspace lifecycle > auto-stops when demo credit runs out and never goes negative
 ✓ tests/stores.spec.ts > workspace lifecycle > enforces the session spending limit
 ✓ tests/stores.spec.ts > workspace lifecycle > refuses to launch with an empty wallet
 ✓ tests/stores.spec.ts > workspace lifecycle > rejects launch on capacity fault without charging
 ✓ tests/stores.spec.ts > workspace lifecycle > keeps running through a simulated disconnect and reconnects
 ✓ tests/stores.spec.ts > workspace lifecycle > resumes a running session after a page reload
 ✓ tests/stores.spec.ts > files persist independently of compute > seeds files and persists writes across reloads
 ✓ tests/stores.spec.ts > auth (prototype) > registers, rejects wrong password and logs in
 ✓ tests/terminal.spec.ts > simulated terminal > tokenizes quotes and redirects
 ✓ tests/terminal.spec.ts > simulated terminal > supports all required commands
 ✓ tests/terminal.spec.ts > simulated terminal > writes and appends with echo, then reads with cat
 ✓ tests/terminal.spec.ts > simulated terminal > navigates with cd
 ✓ tests/terminal.spec.ts > simulated terminal > rejects unknown and privileged commands without touching the host
 ✓ tests/terminal.spec.ts > simulated terminal > reports errors clearly
 ✓ tests/terminal.spec.ts > simulated terminal > escapes HTML when echoing into documents
 ✓ tests/validation.spec.ts > validation > validates emails and passwords
 ✓ tests/validation.spec.ts > validation > validates file names
 ✓ tests/validation.spec.ts > validation > sanitizes document HTML
 ✓ tests/validation.spec.ts > validation > converts HTML to text
 ✓ tests/vfs.spec.ts > virtual filesystem > creates a home folder with default directories
 ✓ tests/vfs.spec.ts > virtual filesystem > resolves relative, absolute, ~ and .. paths
 ✓ tests/vfs.spec.ts > virtual filesystem > creates, writes, renames and deletes files
 ✓ tests/vfs.spec.ts > virtual filesystem > deletes folders recursively
 ✓ tests/vfs.spec.ts > virtual filesystem > rejects duplicates, invalid names and oversize files
 ✓ tests/vfs.spec.ts > virtual filesystem > protects system folders
 ✓ tests/vfs.spec.ts > virtual filesystem > generates unique names
 ✓ tests/vfs.spec.ts > virtual filesystem > detects file kinds
 ✓ tests/spreadsheet.spec.ts > spreadsheet engine > names columns and parses refs
 ✓ tests/spreadsheet.spec.ts > spreadsheet engine > evaluates arithmetic with precedence and references
 ✓ tests/spreadsheet.spec.ts > spreadsheet engine > supports functions and ranges
 ✓ tests/spreadsheet.spec.ts > spreadsheet engine > reports errors instead of crashing
 ✓ tests/spreadsheet.spec.ts > spreadsheet engine > never evaluates JavaScript
 ✓ tests/spreadsheet.spec.ts > spreadsheet engine > round-trips files and exports CSV
 ✓ tests/billing.spec.ts > billing engine > charges proportionally to simulated time
 ✓ tests/billing.spec.ts > billing engine > applies the demo time multiplier
 ✓ tests/billing.spec.ts > billing engine > computes remaining runtime
 ✓ tests/billing.spec.ts > billing engine > classifies balance levels
 ✓ tests/billing.spec.ts > billing engine > never charges more than the balance and requests a stop
 ✓ tests/billing.spec.ts > billing engine > enforces the session spending limit
 ✓ tests/billing.spec.ts > billing engine > charges normally when within limits
 ✓ tests/billing.spec.ts > billing engine > formats durations and resolves plans
 Test Files  6 passed (6)
      Tests  42 passed (42)
```

## End-to-end walkthrough

Desktop (1366×860) and phone (390×844, touch) viewports, against the production build.

```
PASS  landing headline 
PASS  try demo → dashboard 
PASS  welcome message 
PASS  demo guide visible 
PASS  desktop running 
PASS  file manager opens 
PASS  document saved 
PASS  terminal pwd 
PASS  terminal cat 
PASS  terminal unknown cmd 
PASS  spreadsheet formula 
PASS  minimise hides window 
PASS  dock restores window 
PASS  close removes window 
PASS  browser honest offline 
PASS  session charges accrue (0.3 cr)
PASS  disconnect overlay 
PASS  reconnected, windows kept 
PASS  returns to dashboard after stop 
PASS  retrieve saved document after shutdown 
PASS  guided demo complete Guided demo 14/14
PASS  usage history recorded 
PASS  sim launch → running 
PASS  component detail panel 
PASS  sim capacity → rejected 
PASS  sim save completes 
PASS  sim disconnect completes 
PASS  sim stop completes 
PASS  sim wallet completes 
PASS  real launch capacity error 
PASS  auto-shutdown when credit runs out 
PASS  mobile guide starts collapsed 
PASS  mobile window fills width {"x":0,"y":44,"width":390,"height":716}
PASS  mobile no horizontal page overflow scrollWidth=390
Console errors: none
```

Coverage of the brief's testing checklist: landing page, navigation, demo access, workspace launch, desktop interaction, window management (open / focus / minimise / restore / close), file creation and persistence, document editing and saving, spreadsheet editing and formulas, terminal commands, wallet calculations and live charges, workspace shutdown, return to dashboard, retrieval of saved files after shutdown, all six architecture simulations, capacity fault injection, automatic shutdown at zero credit, and mobile layout (full-width windows, no horizontal overflow).

## Known limitations

- The rich-text editor uses `document.execCommand`, which is deprecated but supported by all current browsers; a production editor would use a library such as TipTap.
- Data is stored per browser; clearing site data or switching devices starts fresh (by design for a backend-free prototype).
- If the tab is closed while the computer is running, the simulated idle policy stops it after about two real minutes and bills only up to that point.
