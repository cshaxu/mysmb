# Project Status

## M3 T48 S62 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T48 S62, implementation closed. |
| Admission And Approval | Owner reopens T48 and approves three consecutive S tasks. |
| Objective | Move native probes to their test owner and migrate the common controlled-record group to an independent JavaScript command. |
| Non-goals | Preserve product code and existing ROM certification scope. |
| Reference Baseline | f9c1f05c. |
| Candidate Proposal | [S62 admission](../history/M3-T48-script-toolchain-migration.md#s62-admission). |
| Files And ABI Surface | Reference recorder sources, CMake project, reference usage records. |
| Applicable Rules | Execution, architecture, coding, documentation and source policy. |
| Verification | Build the full optional roster and compare unchanged default records and migrated binary records against the local reference baseline. |
| Expected Markers | No new game logic or ROM conformance credit. |
| Asset Needs | Read-only sibling NXVM/MyNES MIT-licensed source at e8106c056, exported below ignored build for fixture comparison. Owner-supplied Nintendo ROM is nonredistributable and may be used locally below build for focused recorder parity only. No upstream code or protected data enters Git. |
| Reporting Requirements | Give each probe an explicit disposition and give test scope and remaining count. |
| Stop Conditions | Evidence lineage, observable behavior or native-reference ABI is lost. |
| Exit Criteria | Tools has no C sources; every independently auditable route remains invocable and the migrated formats have byte parity. |
| Original Owner Request | Follow win16style and move C tooling to CMD, CMake or JavaScript where equivalent. |
| Similar-Issue Sweep | All 46 tools C sources, project and optional entry points, documented and recorded evidence. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

## S22 Closure

Mario Win32 presenter transitions have a dedicated owner. Both native
suites and both private-desktop joins passed. Six profiles were packaged
locally.

## S23 Closure

PPU cache preparation has a separate source owner. Native suites and both
synthetic DOS video probes passed. Six products were packaged locally.

## S24 Closure

Area palette, HUD and message commands have a separate source owner.
Both native suites, focused area output and the six local products passed.

## S25 Closure

Area object dispatch has a source owner separate from parser scheduling
and output. Both native suites and six local profiles passed.

## S26 Closure

Music streams and APU register writes have separate source owners.
Both native suites and six local products passed. Synthetic ordered
write traces matched the baseline on both widths.

## S27 Closure

The Win32 PCM worker submits blocks in publication order and resumes
after the reset fence. Both native suites and all six local product
checks passed. Q02 host capability remains open.

## S28 Closure

Classic and pseudoconsole probes agreed on VT enablement and legacy
cell projection. Only the observed pseudoconsole stream retained both
RGB values. Q02 keeps its compatibility rule pending an explicit
downstream capability. No source or product change.

## T47 Closure

The quality audit and admitted repairs are complete. Both native suites,
both private-desktop product joins on both widths, and the six Mario
product checks passed. The remaining console color capability has an
external host prerequisite. [T47 history](../history/M3-T47-nesticle-forensic-performance-audit.md#s29-p1-and-t47-closure).

## T48 Closure

All 150 baseline scripts have explicit dispositions. Both native suites
and the named Windows Console routes passed within the recorded scope.
[T48 history and inventory](../history/M3-T48-script-toolchain-migration.md#baseline-script-dispositions).
