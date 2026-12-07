# Project Status

## M3 T47 S27 Packet

| Field | Required record |
| --- | --- |
| Identifier Mode | Continuation M3 T47 S27, implementation closed. |
| Admission And Approval | Owner delegates S5 remediation. |
| Objective | Review Q08 audio ownership and preserve strict Win32 PCM playback order. |
| Non-goals | Preserve device queues, game APU batches, and platform-specific synthesis. |
| Reference Baseline | 5c8831b5. |
| Candidate Proposal | [S27 admission](../proposals/m3/nesticle-forensic-performance-audit.md#s27-admission---pcm-queue-ordering). |
| Files And ABI Surface | Win32 PCM session and its owner-local test. No public ABI change. |
| Applicable Rules | Execution, architecture, coding and documentation rules. |
| Verification | PCM queue saturation, ordering, reset and release. Native suites and six Mario profiles. |
| Expected Markers | Zero ROM scope and additions. Retained 1991/1992 nodes and 4260/4261 edges. |
| Asset Needs | Existing local build inputs only. |
| Reporting Requirements | Report source delta, queue semantics, test scope and product receipts. |
| Stop Conditions | Lost PCM generation fence, driver-owned slot reuse or unresolved build failure. |
| Exit Criteria | Ordered next-block submission and post-reset playback pass on both widths. |
| Original Owner Request | Set an implementation goal and apply audit fixes. |
| Similar-Issue Sweep | Compare synchronous APU delivery and Win32, Win16 and DOS16 PCM owners. |

## Current Technical Baseline

Six formal local products are published:8086 DOS86c and Win16-hybrid86w,
accelerated DOS16c and Win16-hybrid16w,32 and64. One shared core/PPU; ISA
alternatives stay in DOS adapters. Win16 now publishes after a slow tick batch
instead of waiting indefinitely for debt to vanish. Research stays unadmitted.
Historical1992/1992;retained local1991/1992nodes and4260/4261feasible controls
unchanged,not an end-to-end certificate.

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

## S27 Closure

The Win32 PCM worker submits blocks in publication order and resumes
after the reset fence. Both native suites and all six local product
checks passed. Q02 host capability remains open.
