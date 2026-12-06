# Project Status

## M3 T47 S20 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T47 S20, implementation closed. |
| Admission And Approval | Owner delegates S5 remediation. |
| Objective | Use a palette-dependent lookup for Win32 indexed attributes. |
| Non-goals | Preserve VT, clipping, device writes and non-Win32 behavior. |
| Reference Baseline | d892d7e5. |
| Candidate Proposal | [S20 admission](../proposals/m3/nesticle-forensic-performance-audit.md#s20-admission---win32-indexed-attribute-lookup). |
| Files And ABI Surface | Shared Win32 console state, presentation and tests. |
| Applicable Rules | Execution, architecture, coding and documentation rules. |
| Verification | All attributes and palette transitions, native suites, real Win32 host routes and local packaging. |
| Expected Markers | Zero ROM scope and additions. Retained 1991/1992 nodes and 4260/4261 edges. |
| Asset Needs | Previously admitted local build inputs and archive tools. |
| Reporting Requirements | Report output parity, build coverage, and footprint. |
| Stop Conditions | Changed color mapping, stale palette, or host write regression. |
| Exit Criteria | Owner and host tests pass, and six Mario profiles are available locally. |
| Original Owner Request | Set an implementation goal and apply audit fixes. |
| Similar-Issue Sweep | Indexed table initialization, rebuild, close/reopen, and both applications. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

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

## S20 Closure

Win32 uses one indexed attribute lookup per palette. Both native suites
and private-desktop joins passed. Six Mario profiles and Mine32/64 were
refreshed locally.
