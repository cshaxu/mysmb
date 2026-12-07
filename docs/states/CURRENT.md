# Project Status

## M3 T47 S23 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T47 S23, implementation closed. |
| Admission And Approval | Owner delegates S5 remediation. |
| Objective | Separate PPU cache preparation from composition. |
| Non-goals | Preserve frame pixels, cache dependencies, public ABI and cache lifetimes. |
| Reference Baseline | 1e655b27. |
| Candidate Proposal | [S23 admission](../proposals/m3/nesticle-forensic-performance-audit.md#s23-admission---ppu-cache-ownership). |
| Files And ABI Surface | Mario PPU cache/frame sources and compiler source lists. |
| Applicable Rules | Execution, architecture, coding and documentation rules. |
| Verification | Pixel and damage fixtures, native suites, legacy builds and six local products. |
| Expected Markers | Zero ROM scope and additions. Retained 1991/1992 nodes and 4260/4261 edges. |
| Asset Needs | Previously admitted local build inputs and archive tools. |
| Reporting Requirements | Report moved owners and parity evidence. |
| Stop Conditions | Correctness drift, new render-loop dispatch or a legacy product failure. |
| Exit Criteria | Pixel and damage checks pass and all six products validate. |
| Original Owner Request | Set an implementation goal and apply audit fixes. |
| Similar-Issue Sweep | All cache bind and prepare calls, source lists and DOS optimization settings. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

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

## S23 Closure

PPU cache preparation has a separate source owner. Native suites and both
synthetic DOS video probes passed. Six products were packaged locally.
