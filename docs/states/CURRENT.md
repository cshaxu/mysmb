# Project Status

## M3 T47 S15 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T47 S15, implementation closed. |
| Admission And Approval | Owner delegates S5 remediation. |
| Objective | Share OpenNT 16-bit build environment and compiler argument handling. |
| Non-goals | Preserve CPU profiles, compile/link inputs and six-product publication. |
| Reference Baseline | b29d8489. |
| Candidate Proposal | [S15 admission](../proposals/m3/nesticle-forensic-performance-audit.md#s15-admission---shared-legacy-build-driver). |
| Files And ABI Surface | DOS and Win16 build drivers, shared tooling and the isolated 8086 benchmark generator. |
| Applicable Rules | Execution, architecture, coding and documentation rules. |
| Verification | Argument, error and environment checks plus four legacy builds and product comparison. |
| Expected Markers | Zero ROM scope and additions. Retained 1991/1992 nodes and 4260/4261 edges. |
| Asset Needs | Existing legacy toolchain, SDK and previously admitted local build inputs. |
| Reporting Requirements | Record profiles, compile/link receipts and binary comparison. |
| Stop Conditions | Environment leakage, broken benchmark preparation or product differences. |
| Exit Criteria | Both drivers pass both CPU profiles and preserve loaded image semantics. |
| Original Owner Request | Set an implementation goal and apply audit fixes. |
| Similar-Issue Sweep | Legacy build wrappers, generated benchmark builder and existing toolchain probes. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

## S8 Closure

Both DOS profiles require 38,016 fewer resident bytes in the matched link
comparison and pass the synthetic video mode and pixel probe. Six local
products built and passed packaging. Both native suites passed 288/288.
Win16 binding and ISA passed, while the actual Win3.1 probe had no guest
receipt on either candidate or control. Q04 and console remediation remain.

## S9 Closure

Production DOS uses direct gate and save-clock calls. The native test
substitutes remain. Both native suites and local-resource focused joins
passed, and six-profile local packaging and 8086 inventory checks passed.
Console ownership and remaining independent audit remedies are pending.

## S10 Closure

Parent console acquisition has one shared owner. Both native suites,
Mario private-desktop launch and Tab routes, and Mine private-desktop
routes passed. Local six-profile Mario packaging and Mine Windows refresh
completed. VT capability and Mine asynchronous acquisition remain open.

## S11 Closure

Mine pointer routing is application-owned. Both native suites and both
private-desktop suites passed. The Mine hybrid built and passed binding.
All three Mine binaries were refreshed locally.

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
