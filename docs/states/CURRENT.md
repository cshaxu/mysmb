# Project Status

## M3 T47 S19 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T47 S19, audit closed. |
| Admission And Approval | Owner delegates S5 remediation. |
| Objective | Evaluate indexed encoding reuse and PPU mutation-based short circuits. |
| Non-goals | Preserve native host writes and exact PPU cache invalidation. |
| Reference Baseline | 954980e4. |
| Candidate Proposal | [S19 admission](../proposals/m3/nesticle-forensic-performance-audit.md#s19-admission---indexed-and-ppu-cache-evaluation). |
| Files And ABI Surface | Win32 indexed encoding, PPU cache inputs and their mutation/restore callers. |
| Applicable Rules | Execution, architecture, coding and documentation rules. |
| Verification | Synthetic equivalence and timings plus static writer and restore sweep. |
| Expected Markers | Zero ROM scope and additions. Retained 1991/1992 nodes and 4260/4261 edges. |
| Asset Needs | No external assets. |
| Reporting Requirements | Report hit and miss cost, fixed footprint, and PPU ownership limits. |
| Stop Conditions | A candidate reuses output after an observable dependency changes. |
| Exit Criteria | Measured indexed variants and an evidence-backed PPU recommendation. |
| Original Owner Request | Set an implementation goal and apply audit fixes. |
| Similar-Issue Sweep | Shared indexed presenter, PPU slot prepare, state writes, load and direct views. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

## S12 Closure

Stable Win16 menu state now makes no USER state calls or redraws. The
lifecycle test covers changed flags, retry, hide/show and destruction.
Both Win16 Mario hybrids and Mine16 rebuilt. Six Mario profiles were
packaged locally. No fresh Win16 interactive evidence was collected.

## S13 Closure

Both Win32 roots consume each console record through an ordered event sink.
Native suites passed 288/288 per width. Mario, Mine and shared-library
private-desktop routes passed on x86 and x64. All six Mario profiles were
built and packaged locally. Mine32 and Mine64 were refreshed.

## S14 Closure

Mario and Mine share asynchronous Win32 console acquisition. Both native
suites passed 289/289. Both app and shared device host suites passed on
both widths. All six Mario profiles and Mine32/64 were refreshed locally.

## S15 Closure

DOS and Win16 Mario builders share the OpenNT environment and path handling.
All four legacy products rebuilt byte-for-byte. The generated 8086 benchmark
builder compiled successfully. No game sources changed.

## S16 Closure

The Mario packager owns the six profile definitions. The packaging contract
passed on x86 and x64, and six real staged outputs matched installed hashes.

## S17 Closure

Packaging, core tooling and Win32 platform tests have owner-local CMake
files. Four native manifests and product command lists matched before and
after. Both resource-free suites passed 289/289.

## S18 Closure

Win32 retains the last VT encoding while its visible inputs match and
still writes every frame. Both native and real-host suites passed on both
widths. Six Mario profiles and Mine32/64 were refreshed locally.

## S19 Closure

Indexed encoding candidates matched synthetic output on both native widths.
A 512-byte attribute lookup earned implementation follow-up. PPU background
comparison remains necessary under the current mutable state contract.
