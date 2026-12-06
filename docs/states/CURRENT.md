# Project Status

## M3 T47 S12 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T47 S12, implementation closed. |
| Admission And Approval | Owner delegates S5 remediation. |
| Objective | Avoid repeated Win16 menu state changes and redraws. |
| Non-goals | Preserve app menu policy and layout. |
| Reference Baseline | 759e69be. |
| Candidate Proposal | [S12 admission](../proposals/m3/nesticle-forensic-performance-audit.md#s12-admission---win16-menu-synchronization). |
| Files And ABI Surface | Shared Win16 host and lifecycle tests. |
| Applicable Rules | Execution, architecture, coding and documentation rules. |
| Verification | Host lifecycle call counts, native suites and local packaging. |
| Expected Markers | Zero ROM scope and additions. Retained 1991/1992 nodes and 4260/4261 edges. |
| Asset Needs | Existing archived legacy compiler, SDK and previously admitted owner-local ROM for product builds. |
| Reporting Requirements | Record call counts, retry behavior and build evidence. |
| Stop Conditions | Menu state, attachment or build regression. |
| Exit Criteria | Both host-state and relevant product checks pass. |
| Original Owner Request | Set an implementation goal and apply audit fixes. |
| Similar-Issue Sweep | All Win16 menu writers, hide/show and destroy paths. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

## S5 Closure

The [quality audit](../proposals/m3/nesticle-forensic-performance-audit.md#s5-p1-findings---code-quality-across-both-apps-and-the-shared-libraries)
records thirteen findings across both apps, all shared libraries and tooling.
S5 closes as static audit. Production changes need their own admission.
Previously planned research remains unadmitted.

## S6 Closure

Publication rollback, locked-target integration and optimized Python checks passed.

## S7 Closure

Mine timer uses a bounded advance. Both native suites passed 29/29. The Mine hybrid compiled, linked and passed binding.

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
