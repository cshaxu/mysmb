# Project Status

## M3 T47 S26 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T47 S26, implementation closed. |
| Admission And Approval | Owner delegates S5 remediation. |
| Objective | Separate music streaming, audio register writes, and SFX/frame dispatch. |
| Non-goals | Preserve counters, direct call order, and public audio ABI. |
| Reference Baseline | 15b0bb95. |
| Candidate Proposal | [S26 admission](../proposals/m3/nesticle-forensic-performance-audit.md#s26-admission---audio-source-ownership). |
| Files And ABI Surface | Shared Mario audio units and native and legacy build lists. |
| Applicable Rules | Execution, architecture, coding and documentation rules. |
| Verification | Moved body equality, both native suites, focused audio tests and six products. |
| Expected Markers | Zero ROM scope and additions. Retained 1991/1992 nodes and 4260/4261 edges. |
| Asset Needs | Previously admitted local build inputs and archive tools. |
| Reporting Requirements | Report source owners, write ordering evidence and legacy output. |
| Stop Conditions | Changed APU order, counter semantics, or unresolved build failure. |
| Exit Criteria | Focused audio and applicable product checks pass on both widths. |
| Original Owner Request | Set an implementation goal and apply audit fixes. |
| Similar-Issue Sweep | SoundEngine entry, register helpers, music stream and build lists. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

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
