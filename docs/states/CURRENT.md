# Project Status

## M3 T47 S22 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T47 S22, implementation closed. |
| Admission And Approval | Owner delegates S5 remediation. |
| Objective | Move Mario Win32 presenter ownership and device transitions out of the game loop. |
| Non-goals | Preserve input semantics, timing and device transition order. |
| Reference Baseline | e25d4159. |
| Candidate Proposal | [S22 admission](../proposals/m3/nesticle-forensic-performance-audit.md#s22-admission---win32-presenter-ownership). |
| Files And ABI Surface | Mario Win32 presenter module, entry point and integration check bindings. |
| Applicable Rules | Execution, architecture, coding and documentation rules. |
| Verification | Native suites, real Win32 host paths both widths and six local products. |
| Expected Markers | Zero ROM scope and additions. Retained 1991/1992 nodes and 4260/4261 edges. |
| Asset Needs | Previously admitted local build inputs and archive tools. |
| Reporting Requirements | Report ownership and regressions. |
| Stop Conditions | Lost visibility, input, borrowed console identity or exit cleanup. |
| Exit Criteria | Both widths and local products pass their applicable checks. |
| Original Owner Request | Set an implementation goal and apply audit fixes. |
| Similar-Issue Sweep | Startup, Tab, fallback and teardown in the Mario Win32 root. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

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

## S20 Closure

Win32 uses one indexed attribute lookup per palette. Both native suites
and private-desktop joins passed. Six Mario profiles and Mine32/64 were
refreshed locally.

## S21 Closure

DOS products use their palette-row graphics path exclusively. Both native
suites and focused snapshot joins passed. Six profiles were refreshed.

## S22 Closure

Mario Win32 presenter transitions have a dedicated owner. Both native
suites and both private-desktop joins passed. Six profiles were packaged
locally.
