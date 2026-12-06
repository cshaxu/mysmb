# Project Status

## M3 T47 S8 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T47 S8, implementation closed for DOS presenter pruning. |
| Admission And Approval | Owner delegates S5 remediation. |
| Objective | Prune uncalled DOS presenters after link-map proof. Direct bindings remain a subsequent change. |
| Non-goals | No game or PPU semantics change. |
| Reference Baseline | 4c97a312. |
| Candidate Proposal | [S8 admission](../proposals/m3/nesticle-forensic-performance-audit.md#s8-admission---dos-presenter-reachability-and-ownership). |
| Files And ABI Surface | DOS presenter, device bindings and build lists. |
| Applicable Rules | Execution, architecture and documentation rules. |
| Verification | Both DOS link maps and ISA audit, native presenter tests and six product builds. |
| Expected Markers | Scope and expected additions zero. Historical 1992/1992, retained 1991/1992 nodes and 4260/4261 edges. |
| Asset Needs | Local archived compiler/runtime and previously admitted owner ROM for ignored build outputs. |
| Reporting Requirements | Record reachability, memory delta, test results and six build profiles. |
| Stop Conditions | No unverified removal of a reachable path. |
| Exit Criteria | Map comparison and applicable runtime/build evidence pass. |
| Original Owner Request | Set an implementation goal and apply audit fixes. |
| Similar-Issue Sweep | Find every retained, compact and native presenter path and its callers. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

## S4 Acceptance

Owner accepted the six-product delivery at d41d9148. S4 is closed.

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
