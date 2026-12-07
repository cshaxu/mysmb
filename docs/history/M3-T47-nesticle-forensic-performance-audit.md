# NESticle forensic DOS-performance audit

## Objective

Establish, from local executable behavior and read-only historical source
inspection, which presentation mechanisms make the owner-supplied NESticle run
materially smoother than MySMB in the same DOSBox environment.  The output is
a bounded, evidence-backed opportunity matrix.  It is not a performance claim
and does not authorize importing, translating, or compiling third-party code
into MySMB.

The prior comparison established that a public historical source line uses
RAM-backed screens, dirty nametable caches, contiguous VGA publication and
32-bit assembly.  It did **not** prove that the owner executable uses the same
backend, mode, vsync policy, frameskip policy, or per-frame work model.  This
audit closes those named gaps before more MySMB micro-optimizations are chosen.

## Provenance and containment

| Input | Status | Purpose | Containment |
| --- | --- | --- | --- |
| Owner-supplied NESticle executable archive | local proprietary/freeware research input; not redistributable | Observe actual display and cadence behavior | ignored `build/` only |
| Public historical NESticle source | third-party research reference; license/distribution status must be recorded at admission | Explain symbols and compare mechanisms | read-only copy below ignored `build/` only |
| Owner-local SMB input | local research input; not redistributable | Drive equivalent game routes | existing local-only runner only |
| MySMB executable and source | project product | Produce matched work census | ordinary project build plus ignored probes |

No archive, source, generated trace, ROM bytes, screenshot containing
recoverable ROM art, binary, disassembly, or derived program data may be
tracked.  Tracked evidence may retain only neutral hashes, facts, measurements,
commands without local paths, and conclusions.

## Scope

- Build and instrument the third-party source only below ignored `build/` when
  its license and build prerequisites permit a local diagnostic build.
- Otherwise instrument the owner executable as a black box with DOS-visible
  counters and timing observations; do not patch, redistribute, or retain an
  altered executable.
- Use matching scripted title, Start transition, steady overworld, dense-sprite,
  water and castle routes when reachable.
- Measure frame production, display publication, video mode/register policy,
  memory transfer work, cache invalidation work, vertical-retrace waits and
  actual frameskip behavior.
- Repeat the same census against MySMB's accepted AB/ABC RAM-band presentation tiers after T46 S5 removes D.

## Non-goals

- Except the owner-approved S2 option/pacing change, no product-code change; no MySMB cache policy change, DOS4GW adoption, emulator
  configuration edit, ROM logic change, shared PPU change, Win32 change, or
  third-party code/data import.
- No inference that a public source revision is byte-identical to the owner
  executable.
- No FPS comparison across unlike routes, CPU-cycle settings, resolutions, or
  presentation modes.

## Planned S tasks

### S1 — artifact and execution-path receipt

Record neutral hashes, version strings, available command-line/configuration
options, DOS memory model, selected video mode and startup route for the owner
executable.  Establish a repeatable local benchmark launch without changing
DOSBox settings.  Record whether a source build is possible only as a local
diagnostic aid; do not treat success as proof of executable identity.

### S2 — owner-requested DOS turbo option

Implement the explicit owner amendment below: normal DOS tick/presentation
synchronization, with legacy skipping/catch-up only under --turbo.

### S3 — NESticle per-frame presentation census

For each reachable matched route, record logical emulation frames, published
frames, skipped frames, completed software-screen bytes, VGA bytes, cache/tile
updates, palette updates, retrace/page-handoff events and elapsed/PIT timing.
Classify frameskip from observed counters and display publication, not from a
README option alone.

### S4 — MySMB matched census

Use the same route entry/exit criteria, DOSBox cycle setting and measurement
window for MySMB.  Separate translated game tick, shared PPU preparation,
background cache work, sprite composition, RAM-band writes, band VGA copies,
waits and skipped publication.  Retain exact PPU-output checks; no source
change is required for an audit-only result.

### S5 — mechanism matrix and next implementation gate

Compare only normalized same-route work.  For every material difference, state
whether it is: already implemented, compatible DOS16 platform work, incompatible
with the DOS16 target, unproven, or blocked by memory.  Select at most one
measurable implementation candidate with a predicted saved work unit and a
byte-exact verification plan.  Reject speculation that lacks an observable
mechanism.

## Acceptance

The audit closes only when it can answer all of the following separately for
the owner executable and MySMB on comparable routes:

1. Which video mode and publication strategy are actually used.
2. Whether and when frames are skipped, versus merely displayed late.
3. How much per-frame work is cache rebuild, sprite composition, software-screen
   writing, VGA transfer, palette update and synchronization.
4. Which differences remain after normalizing routes, cycle budget and output
   dimensions.
5. One bounded successor candidate, or an explicit evidence-based decision that
   none is justified.

The result must explicitly distinguish executable observation from public-source
interpretation, and must not claim NESticle performance parity without a matched
route receipt.

## Preparation after accepted T46

This is the next queue candidate after owner acceptance of T46 on2026-10-16.
It was unnumbered at preparation; owner admission below now allocates M3 T47. T46 removed D; the current product is
AB-required/C-optional RAM-band composition/publication, not the older retained
or full-screen presenter. S1 confirms the exact local input identities and
existing evidence before any new executable/source observation.

Reuse [T46 evidence](M3-T46-dos16-ram-presenter-memory-tiers.md):
seven current allocation/lifetime joins, accepted source-pixel equivalence,
S4 complete historical ranking and S5 removal/space account. Current ABC
finite diagnostic route measured24.285ms calibrated/26.914ms raw rendering;
AB59.026ms. These exclude logical tick/audio/waits and are not product FPS.
ABC cache130KiB, AB70KiB; known conventional-memory arithmetic subtotals are
541.105KiB/481.105KiB plus allocator/environment/rounding overhead. The20ms
objective remains unmet. Do not repeat the cache factorial matrix, reopen
accepted ROM chains or restore D merely to compare a different work model.

| Planned S | Entry and responsibility | Reviewable output |
| --- | --- | --- |
| S1 | Check owner executable/archive and historical-source identities, prior receipts, legal/build boundaries, actual launch/video options | Input/path manifest with executable observations separated from source interpretations; list only the evidence still missing |
| S3 | Observe NESticle under unchanged DOSBox settings on reachable bounded routes | Publication/cadence/retrace/frameskip and memory-transfer census; unknown counters explicitly unknown, no inferred totals |
| S4 | Match current AB/ABC MySMB route and dimensions to S2; reuse applicable T46 proof | Per-stage/tick/publication work and directly comparable costs, with exclusions and any fixture mismatch |
| S5 | Reconcile differences and decide the next implementation | Ranked compatible mechanisms with saved-work units/memory cost; select at most one bounded successor or state no justified candidate |

Start with reproducible title/steady-overworld routes; water/castle/dense
scenes require explicit reachable entry/exit and comparable observations,
not an assumed counterpart. Do not call incomparable routes a matched result.
The admitted packet fixes actual input hashes, fixture boundaries, budgets,
no-progress limit and evidence applicability. A missing instrumentation counter
is a named gap, never an invented measurement. There is no new code/source
import, source compilation or probe execution in this preparation pass.

## M3 T47 S1 admission — 2026-10-16

Owner approves admission and execution of the queue-head mechanism audit.
Coordinator/executor is one agent in two explicitly reviewed roles. T47 is the
next ascending M3 identifier after accepted T46; only S1 is active. S2-S4
retain the responsibilities above and are not concurrent admissions.

S1 scope: identify the supplied archive, executable, extender, historical
source revision, prior source-build receipts, command options and reproducible
launch path. Separate observed executable properties, documented options and
source-only deductions. Do not repeat T46's factorial cache benchmarks.
Expected changes: CURRENT, QUEUE, this proposal and generated task ledger;
approximately100-180 neutral documentation lines, zero product/test/ABI lines.

Local third-party source is conceptual research, with no redistribution license
assumed. It remains unmodified/local-only unless a qualified diagnostic build
is explicitly recorded. Owner executable is freeware with a no-modification
notice; observe it unchanged. Existing owner approval for private historical
source diagnostics does not authorize product import or distribution.
Owner archive and DOS extender are staged from existing local asset copies;
ROM is read only for the existing local research launch, never tracked.
Public reference is the athros/NESticle repository; record commit and actual
notices before interpreting its source. All staged material, output and logs
stay in ignored build/t47-s1. No E-drive writes or emulator setting changes.

Bound:64MiB raw/output budget excluding a single source checkout up to64MiB;
180seconds per launch,30seconds without observable progress, at most two failed
attempts for one unchanged route before reporting the missing capability.
S1 exit is an identity/path manifest and executable/source evidence boundary,
not a claim of frame-cost coverage. Source toolchain recovery is not a new
project; reuse qualified receipts or record the precise missing dependency.

Historical incoming1992/1992; scope=[],expectedMatches=[],actualMatches=[],
maximum1992/1992. Retained local nodes1991/1992, feasible controls4260/4261
(raw4342,infeasible81), no whole-game certificate; no ROM credit requested.
Focused checks: artifact hash/header/option manifest, unchanged DOSBox config
hash, source provenance/receipt binding, node admission and documentation gate.
ROM-route baseline is accepted T37 title/Start/steady-overworld launch; only
routes with observable entry/exit can advance to S2 measurements.

## S1 P1 findings — identities and unequal automatic CPU budgets

This is an interim research P, not S1 or T47 closure. Actual VGA mode and
publication counters remain unproved. No product or test source changed;
all three accepted local Mario products remain byte-identical.

### Input binding

| Input | Measured identity | Disposition |
| --- | --- | --- |
| Owner ZIP |195802bytes;SHA256 `00f5b3fa3a8ba3e23d86d8feae36ec3684b43495aa62b63864e816b022c8fb47` | Two existing local archive copies match; no new E-drive access/write. |
| Owner NESticle EXE |400571bytes;SHA256 `224e348e1fd5c11b16ef096ff5607c7c57c49d65fa7e4dbbc9b2a5c9c53e832b` | Both retained executable copies match. Staged copy unchanged after observation. |
| Supplied DOS4GW |265396bytes;SHA256 `b8265123ac8a189637448618409ef3ecd2e9f3e1a47062c685a02240f688dec1` | Existing co-located owner runtime, not a new replacement. |
| Supplied README |15497bytes;SHA256 `080c9116f0c24871e2217f74ff9845265ad56b32a5645e65c159b0dfbc76f2d6` | Identifies x.xx and freeware/no modification/no ROM distribution conditions; no source redistribution grant assumed. |
| Historical source |athros/NESticle revision `7ede7dab54bc0cef85774b424025a7d6b8133d28` | Same revision as prior T39 research; LICENSE is a copyright notice, no permissive license assumed. Local reference only. |
| Existing DOSBox configuration |SHA256 `0494236f2308e2e615f428d04e6470db4b0d162c95b51f4e276f1b7e73241917` | Unchanged before/after every launch. CPU core and cycles both auto. |

The NESticle MZ points at an LE header at file offset11408. Its executable
object has flags0x2045 and a32-bit default-size flag; the second object has
flags0x2043. These are binary format observations, not a claim that every
instruction is32-bit or that bitness explains a timing ratio.

### Executable options actually read

An unchanged executable help invocation completed and returned to a DOS batch
DONE marker. It lists resolution, VSync, frameskip, virtual FPS, no-sound,
VESA/banked/linear selection and optional RDTSC/FPU-copy controls. The default
resolution printed by this executable is256x224. No RDTSC or FPU-copy option
was enabled. README documents frameskip1-8/AUTO; the presence of a parameter
or requesting1 is not evidence of observed published/skipped-frame counts.

Reproduction inside a private mounted working directory:

```text
NESTICLE.EXE -h > HELP.TXT
NESTICLE.EXE -res 256 240 -nosound -vsync OFF -frameskip 1 -run D:\SMB1.NES
```

D is the read-only-used owner-input directory; executable/save/output working
files are private build outputs. Commands change game options only; no DOSBox
CPU/memory/machine setting is overridden. The second command reached a live
NESTICLE process in the startup observation; this alone does not certify
successful ROM title pixels, selected VGA registers or entry into gameplay.
The no-sound reference differs from MySMB's ordinary audio path, so these
launches are startup observations, not fair whole-product benchmarks.

### New executable observation: automatic budget switching

A process-owned window-title observer sampled at50ms intervals for at most
eight seconds per launch. It sent no keyboard/mouse event. This observer was
outside the guest and installed no resident DOS probe. Both processes were
stopped by their creating observer after the bounded sample; no unrelated
process was killed.

| Executable | Before executable startup | During executable execution | Approximate observed transition |
| --- | --- | --- | --- |
| NESticle plus supplied DOS4GW |3000cycles,Program DOSBOX |max100%cycles,Program NESTICLE |1.874seconds after host process creation |
| Current MySMB DOS product |3000cycles,Program DOSBOX |3000cycles,Program MYSMB |1.884seconds after host process creation |

These timestamps describe host startup observation, not per-frame costs.
The NESticle DOSBox log independently reports the automatic switch to max.
The installed0.74-3 manual, performance section, explains automatic real-mode
and protected-mode budgets; the official [CPU configuration reference](https://www.dosbox.com/wiki/Configuration:CPU)
likewise describes3000real-mode/default versus max protected-mode behavior,
and the automatic normal/dynamic core selection. The title/log prove the
budget switch here; they do not directly observe the selected execution core.

Therefore the current default-config visual comparison is **not an equal
CPU-budget comparison**. A3000cycle label seen before the protected-mode
program starts does not bind its later runtime. This does not quantify how
much of the performance difference is budget versus render architecture,
and does not establish that default switching occurred in every historical
user launch. Prior T46 within-MySMB real-mode/cache comparisons retain their
stated finite rendering-only applicability. Historical explicitly fixed-cycle
receipts are separate and are not rewritten as automatic-mode results.
No emulator setting was changed to improve either result. A subsequent
same-work census can compare work units under this unchanged configuration;
wall-time cross-program ratios cannot be called equal-budget results.

### Historical-source binding and applicability

The [pinned historical source](https://github.com/athros/NESticle/tree/7ede7dab54bc0cef85774b424025a7d6b8133d28)
front end explicitly identifies0.2. Its command parser has a waitvsync switch,
while the actual x.xx executable exposes vsync ON/OFF and additional options.
The nested NESSRC ZIP supplies an older DOS backend; it does not establish
that its body is the backend linked into the owner executable.

Rechecked mechanism facts remain source-only: dirty nametable surfaces,
clipped surface blits, descending64-sprite traversal, and completed RAM-screen
publication. Nested DOS/DOS.CPP:163-185 has separate conventional, banked and
linear publication paths; the conventional branch uses a fixed64000-byte copy.
Its mode fallback at445-469 recognizes320x200 and256x224, not the owner's
requested256x240. These mismatches make a freshly rebuilt0.2 diagnostic an
unsuitable stand-in for the exact x.xx executable without further binding.

The historical project makefile references an absent private make fragment.
No qualified source-built x.xx executable receipt was found in the retained
research record. T39 recorded the same missing build prerequisites and source
identity gap. No speculative toolchain recovery or source compilation was
performed here; existing source mechanism conclusions are reused with their
original version limit, not presented as newly measured x.xx counters.

### Bounded observer attempt and remaining S1 work

A private project-owned5675-byte DOS16 resident observer was compiled/linked
with the established local compiler/CRT. Its timer callback samples BIOS,
sequencer and CRTC state without DOS file calls or framebuffer writes, then
chains the predecessor. It reserves64KiB solely for this diagnostic, so it
could not be used as a product-memory or speed benchmark. Its corresponding
host observer only reads its owned DOSBox process and stops that process.

Two bounded collection attempts returned no valid resident-marker record for
either program. The scans did not prove guest marker placement, timer-hook
execution, selected mode, or register contents. No zero-filled record was
accepted as an observation. The read budget stayed below64MiB per process;
no process-memory dump or ROM-derived trace was saved. This failed technique
is stopped; it is not a reason to rerun the cache matrix or rebuild MySMB.

S1 remains open for a valid execution-path/video-mode receipt or an explicitly
reviewed scope amendment. S2-S4 are still planned, not admitted. Actual guest
resolution/layout, default/manual skip behavior, per-frame RAM/VGA transfers,
retrace/page handoff and matched-route costs remain unverified. The owner
executable's smoothness and a historical source reconstruction do not fill
those missing measurements.

Single-person coordinator review: input/version distinctions and failed
observation limits are explicit; no import, product change, ROM credit,
performance-parity claim or emulator setting drift. Documentation/admission
gates apply; no unit/integration/product rebuild is required for this
research-only P. Scope/expected/actual remain empty, historical1992/1992,
retained1991/1992nodes and4260/4261feasible controls(raw4342,infeasible81).

## S1 P2 — owner-requested original0.2 at fixed3000

Owner explicitly permits this temporary fixed-cycle session after the max
MySMB launch proved unusable in their test and they reported a host restart.
No further max test is authorized by this amendment. Persistent DOSBox config
remains unchanged; only a private secondary configuration sets fixed3000.

Retrieved the historical distribution from [Internet Archive item nestc020](https://archive.org/details/nestc020).
The archive is381553bytes,SHA256
`a3f3f6f87ce44e8ed2029297e71b1a46bcf035fd1916aa4015ea7426e55fa8a2`;
its downloaded SHA1 matches the archive catalog. The original bundled README
identifies Version0.2(4/2/97), with unchanged freeware/no-ROM distribution
terms. Local reference only, no tracked executable, archive, GUI art or palette.
It contains no game ROM. The unmodified DOS executable is342115bytes,SHA256
`c41c36e3bb422ac33f5312a41392282009d61f2ce49f50e621b5eb597af29c98`.
Bundled DOS4GW matches the prior owner runtime. This is the original release,
not a newly compiled source tree or proof of source/binary byte identity.

Launch requests native256x224, no-sound, hidden emulator GUI, ShowFPS and the
existing owner Mario ROM. Default core/video/memory settings are retained;
no frameskip/VSync override unavailable in this version is invented. The
process remains live seven seconds after startup, with DOSBox title showing
3000cycles,Frameskip0,Program NESTICLE. A secondary startup observer confirms
fixed3000 remains selected after protected-mode entry rather than switching
to max. The title's Frameskip0 describes DOSBox, not an independently measured
internal NESticle publication rate. User now has the interactive window.
No input was injected; no subjective gameplay/FPS result is fabricated.

The README's Enter/Tab are Start/Select; Space disables GUI/maximizes the NES
viewport, and Escape toggles emulator menus. Other mappings remain the release
defaults and can be inspected in its Settings/RedefineInput UI.

This establishes a fixed3000 historical release launch, not an equal-output
240-row performance ratio or a25MHz486qualification. S1 remains open for the
remaining actual video/publication receipt. Scope and ROM counts unchanged;
no product build/test change or EXE refresh. All inputs and records are under
the active ignored research workspace, below the16MiB amendment budget.

## S1 P3 — agent-measured original0.2 fixed3000 cadence

Owner corrects P2's handoff: the agent must collect elapsed time/counters and
report milliseconds itself, not ask the owner to read FPS. This P completes
that bounded automated measurement. It does not close the whole mechanism
census or claim MySMB parity. No product/third-party executable was patched,
compiled, rebuilt or imported for this measurement.

### Method and counter binding

Use the qualified original0.2 binary and bundled DOS4GW. The session override
is fixed3000cycles; core stays auto, resolution256x224, no-sound, GUI hidden,
no ShowFPS overlay. The default configuration hash remains the P1 hash.
There is no max launch, resident guest probe or emulator device change.

A host observer reads only its own DOSBox process. It locates exactly one
historical anesprofile layout using the200tick update duration, million-cycle
divisor and neighbouring1/1/10/10/10divisors, then samples named counter values
against host perf_counter monotonic time. The reference owners are PROF.H,
MAIN.CPP updatescreen's frame increment and CPU.CPP tickemu's virtual-frame
increment. These are specific counter-layout bindings, not a claim that the
entire source tree is byte-identical to this executable.

Each run obtains101samples at roughly200ms spacing over20seconds, after warmup.
The observer does not freeze the guest or write its memory. Counters remain
monotonic; every adjacent cycle/virtual-frame delta in all707samples has the
same26500cycles-per-virtual-frame ratio. The signature match is unique in each
process. Where independently collected, exactly one original NES RAM image
matches the emulator reset sentinels. Its game frame byte tracks the virtual
counter with at most one frame of phase uncertainty due to asynchronous
sampling and the NMI boundary. Mode/task reads independently classify the
measured scene. No whole RAM/process image is stored or committed.

Three title runs and three steady-gameplay runs are the qualified scene rows;
one additional Start-transition run is retained separately. The agent sends
Enter make/break messages only to its owned DOSBox window, with no foreground
input injection. The subsequent RAM mode/task change confirms Start worked.
After the life-screen transition, wait twelve seconds before the steady sample.
Every steady sample has mode1/task3; verified title runs have mode0/task3.

### Actual counter deltas and wall-clock intervals

| Scene/run | Host seconds | Display-loop delta | Virtual-frame delta | Display loops/s | Virtual frames/s | Mean display interval ms | Mean virtual interval ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Title1 |20.046060|117|377|5.837|18.807|171.334|53.173|
| Title2 |20.055086|117|377|5.834|18.798|171.411|53.197|
| Title3 |20.054832|118|378|5.884|18.848|169.956|53.055|
| Steady gameplay1 |20.055810|104|389|5.186|19.396|192.844|51.557|
| Steady gameplay2 |20.052229|104|389|5.186|19.399|192.810|51.548|
| Steady gameplay, visible window |20.056507|104|389|5.185|19.395|192.851|51.559|
| Start transition, excluded from steady result |20.053479|108|391|5.386|19.498|185.680|51.288|

Title runs use SDL dummy host video. Steady gameplay1/2 use the Windows SDL
backend with the host window hidden after startup; the last steady run leaves
its actual window visible for all101samples. This final control produces the
same104/389deltas. Its foreground-only intervals cover10.830seconds with55
display loops/211virtual frames; background-only intervals cover9.026seconds
with48/175, excluding the focus-transition interval. No materially different
cadence emerges from that finite visibility/focus check. All process instances
are stopped by their creating observer after collection; none is left running.

The mean interval is1000*host_elapsed/counter_delta. It is end-to-end cadence,
including work between updates, not exclusive drawing-function CPU time.
The display-loop counter is incremented before its publication completes;
endpoint phase can therefore differ from completed VGA publications by at
most one loop under the reference path. Do not call this a hardware scanout
measurement, a measured VSync policy, or an exact internal frameskip setting.
Report rounded practical results, approximately170-171ms/title display loop
and193ms/steady-game display loop, rather than implying microsecond accuracy.

### Why directly reading the on-screen FPS would be wrong here

The profiler's own rate fields eventually report virtual60.0 and display
about15.9-18.6, while host-time counter deltas are approximately19.4virtual
frames/s and5.19steady display loops/s. Historical PROF.CPP computes rates
from the configured200tick duration/TIMERSPEED and uutimer follows game-timer
advancement; it does not use the observer's wall clock. Those internal rate
fields are therefore not accepted as wall-time FPS. This is precisely why
the observer reads cumulative increments and an independent monotonic clock,
instead of asking the owner to convert the displayed number into milliseconds.

### Conclusion and limits

Original0.2 is also slow at fixed3000in this measured route: approximately
5.2steady display updates/s and19.4NES virtual frames/s. There are roughly
3.74virtual frames per display loop; this establishes different work cadence,
not a user-selected skip setting or a reason to suppress core ticks in MySMB.
It does not prove that MySMB is faster, equivalent or qualified: the retained
MySMB24-27ms number is a rendering-kernel receipt, not the same end-to-end
counter/time measurement. Nor does it measure the later x.xx binary at fixed
3000, full-game playability, audio-on behavior, or actual25MHz486hardware.
The finite original0.2 result must not be substituted for any of those claims.

Review/verification: seven bounded runs,707samples, unique profiler signatures,
cycle-delta checks, independent RAM phase/mode checks where collected,
visible-window control and unchanged configuration pass. The transition row
is explicitly excluded from steady results. No unit/integration/product
suite rebuild is applicable to this private research-only observer. Existing
three Mario EXEs are unchanged. Historical1992/1992,retained1991/1992nodes,
4260/4261feasible controls(raw4342,infeasible81) unchanged; no ROM credit.
S1 remains open for actual video-path binding; the automatic fixed3000 timing
question is now measured rather than delegated to owner testing.

## S1 P4 — unchanged MySMB peer result and bounded S1 closure

Owner requests a same-clock comparison and then explicitly requests a DOS
command-line turbo option: normal execution must publish every game tick;
only mysmb16 --turbo may retain catch-up/skipping. Preserve the measured old
product baseline before that change. S1 closes its artifact/path and finite
cadence question here; detailed VGA transfer/retrace costs remain explicitly
assigned to the still-unadmitted mechanism census, not marked verified.

The original DOS compiler supplies metadata-only sizeof/offsetof constants;
no product was patched/rebuilt. A read-only observer finds exactly one live
root through original warm-boot state, matching CHR/workspace pointers/sizes,
initialized flags and compiler-derived offsets, and one pair of pacing clocks
with periods19886/119318PIT ticks. Core frame_number counts game ticks;
publication.last changes when the existing gate admits a presentation. That
is an admitted-start count, not a hardware scanout completion counter. The
root's original CPU frame byte tracks the core counter with one frame of NMI
phase uncertainty. Native output remains256x240, versus NESticle's256x224.

Both runs use fixed3000, default core=auto, Windows SDL host video and visible
windows. The game's BLASTER environment value is unset only in its private DOS
shell, disabling optional physical PCM through its existing capability path,
matching NESticle's no-sound test without changing emulated SB hardware.
Observed audio_available=0; A/B/C all allocated. The default configuration and
accepted EXE SHA256 remain unchanged. No additional cache or resident probe.

The first20second window observed1464ticks/187admitted displays, but is
**excluded from steady comparisons**: publication clock versus tick deadline
showed roughly9.8seconds initial startup debt, reducing to5.4seconds. Its
73.2ticks/s is catch-up, not steady game speed or evidence of a faulty PIT.
Publication clock elapsed tracks wall time within about0.3percent in this
window. Wait for debt to settle and a three-second recent57-63tick/s rate
before starting the qualified20second window.

| Settled run | Seconds | Game ticks | Admitted displays | Tick/s | Display/s | Tick interval ms | Display interval ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| MySMB1 |19.997834|1199|282|59.956|14.102|16.679|70.914|
| MySMB2 |19.999137|1198|282|59.903|14.101|16.694|70.919|

Both complete windows retain mode1/task3. Warmup required about38.3/50.0seconds
beyond the initial startup/Start delay. No owner testing was needed. The first
window has8098polls, maximum10.8ms gap and at most one tick between polls;
its observed publication-stamp increments are66.0-84.0ms. The second tighter
polling window has maximum6.1ms gap and at most one tick between polls.
Publication deltas are observed continuously, not inferred from changing art.
As with NESticle's pre-copy loop counter, an endpoint can differ by one in-flight
publication; use rounded cadence results rather than sub-millisecond claims.

Finite native-mode comparison: MySMB approximately60logic ticks/s and14.1
admitted images/s, NESticle0.2 approximately19.4virtual frames/s and5.19display
loops/s. MySMB updates about2.72times as frequently in this route, while doing
240rather than224output rows. This supports a limited product-cadence advantage,
not a pixel-normalized renderer ratio, x.xx comparison,50/60display FPS,
whole-game/audio-on guarantee or25MHz486qualification. Both still have skipped
intermediate visible states; original per-tick logic proof receives zero credit.

Source audit confirms the UX mechanism: DOS root always ticks then optionally
presents; the wait routine marks lateness and the gate suppresses intermediate
renders. Rendering is synchronous, not a separate producer thread. Owner's
new preference supersedes the old always-skip policy. No implementation in S1.

S1 review: identity/startup/cadence evidence complete within this bounded scope;
actual transfer work/VSync/mode-register binding still missing and retained for
later census. Historical1992/1992,retained1991/1992nodes and4260/4261feasible
controls unchanged. Expected/actual node sets empty, no transfers of ROM nodes.
Three products unchanged. Close S1 and admit the owner-prioritized S2 below;
shift only the unadmitted old S2-S4 census slots to S3-S5.

## S2 admission — DOS normal and --turbo presentation policy

Owner explicitly requires mysmb16 --turbo to enable the previous skip/catch-up
behavior; without the flag, one original tick must complete one presentation,
and slow output must not accumulate hidden catch-up debt. Scope is DOS
application option parsing/assembly and shared pacing arithmetic plus generic
DOS command-tail access. No ROM core/PPU/art/cache change, no new thread or
emulator setting. Win32/Win16 behavior remains unchanged in this DOS CLI S;
all three Mario product artifacts still refresh for the implementation P.

Expected size:8-14production/build files,100-180production lines plus focused
owner tests. Generic command-tail mechanics belong to lib/dos16; --turbo means
something only in app-mario. Shared C90 pacing helper retains/rebases debt
according to its declared caller parameter. Startup command buffer is bounded
and transient; one policy flag, no new resident image cache.

Checks: exact/unknown/empty/whitespace option ownership; bounded DOS tail copies;
normal late/on-time/wrap/reset and turbo legacy pacing; native x86/x64 suites;
original optimized DOS compile/link and preserved native NE payload; automatic
actual-EXE default and --turbo joins, one tick per admitted frame in normal,
legacy suppression/catch-up in turbo, Enter/Tab/exit and cache/audio state;
three current local products. No repeat NESticle or cache factorial matrix.

Incoming historical1992/1992; scope=[],expectedMatches=[],maximum1992/1992.
The S remains implementation-only zero-credit infrastructure. App mode changes
are not an original-ROM equivalence claim. Evidence/output under ignored
build/t47-s2; bounded180seconds/run and16MiB raw counter budget, no max tests.
Implementation outcome and all actual changed branches must be reviewed before
closure. S3 retains original NESticle detailed census, S4 matched work census,
S5 normalized mechanism/next-candidate decision; none is concurrently admitted.


## S2 P1 implementation and closure

Owner syntax is `mysmb16 --turbo`. Default has no option and publishes after
every completed game tick, in DOS graphics and authored text alike. Late
normal frames rebase their next logical deadline instead of accumulating
catch-up debt. On-time frames still wait for the nominal tick deadline.
Turbo opts into the previous logical catch-up and bounded video suppression.
The logical ROM tick itself, original execution order and audio-command
production are unchanged; slow normal mode intentionally slows game time.

Ownership: lib/dos16 copies the current PSP command tail with explicit bounds;
it has no option names. Mario app/runtime_options owns exact-token parsing,
whitespace, idempotent repetition and unknown-argument rejection. The DOS root
selects the policy before opening devices. A transient128-byte startup buffer
expires before the loop. App IO owns the pure C90 finish-frame arithmetic;
DOS clock/sleep binds it and keeps one policy byte. Existing Win32/Win16
pacing functions and their bindings are unchanged. No core/PPU/art/cache diff,
new thread or emulator persistent change.

### Test-owner and similar-issue closure

- lib/dos16 command-line unit owns null output, zero capacity, absent tail,
  empty input, exact capacity, insufficient capacity, maximum126-byte tail
  and malformed length. Physical PSP retrieval is covered by actual DOS
  empty/valid/invalid command joins, not a duplicate host mock.
- Mario options unit owns null/empty/whitespace input, --turbo, repetition,
  unknown tokens/prefixes/case and excessive token length. Unknown arguments
  return DOS code2 and print usage before any graphics/device initialization.
- IO pacing unit owns normal on-time/overdue and turbo debt, period guards,
  32-bit wrap and BIOS reset. Actual product counter joins cover default
  always-publish versus turbo suppression and title-to-game startup debt.
- Search of product-main callers found the cache-allocation diagnostic as
  the sole numeric-tail consumer. It now consumes its own numeric option
  before invoking product main; production does not accept diagnostic digits.
  The original compiler/linker rebuilt this diagnostic and actual DOS mode0
  reports result0, observed1, A/B/C1, live0, errors0. This is an entry/cleanup
  check, not a repeat performance factorial matrix.
- Shared host link consumers were searched; the Mine DOS build adds only
  the neutral tail-copy member needed by host.c. No Mine game/input policy
  changes. Native Mine tests pass in both complete suites.
- Pause/load/resume retain their original clock resets; normal publication
  bypasses the gate regardless of stale present_due, while turbo keeps the
  original clock formula. Text and graphics share the same root gate.

Ninja/ccache Release builds pass both widths. CTest passes318/318 x86 and
318/318 x64. Named private-desktop host integration passes15routes per width,
including delivered game startup, owned/borrowed console lifecycle, Tab,
snapshots, focus and interactive CMD prompt restoration. Initial sandbox
CreateDesktop error5 is resolved by running the same isolated target with the
existing host permission; no user desktop input is injected.

Original optimized DOS build passes in the qualified short build output
path: the old compiler returns4 with a deeply nested CMake temporary path.
The short-path retry uses the same source/flags/runtime/linker and succeeds.
No alternate compiler, emulator settings or product behavior bypass. There
are216segments, largest32768bytes, DGROUP53648bytes including2048stack;
minimum loaded bytes388544, maximum392640 including4096near reserve,
excluding PSP/dynamic allocations. Both loaded bounds grow1600bytes versus
S1; no new persistent cache. The command buffer is startup-stack scratch.

The unchanged accepted Win16 payload is rebound to the new DOS image rather
than falsely claiming a fresh Win16 source build. Eight segment byte ranges
and the full NE tail, after normalization of nine absolute file addresses,
match the accepted payload exactly; there are no resources. Its payload hash
is c29dae2fa85eec9ee8e4321117003fa7cc613e4b43eeb3bd53d7b7aa2c0f462e.
DOS relocations move within existing header padding to leave e_lfanew free;
all2694relocation entries, loaded bytes and CS/IP/SS/SP remain identical to
the freshly linked DOS stub. bind_win16_mz verifies resident bounds and the
new NE offset365568. No new Win3.x runtime qualification is claimed.

### Actual product policy joins

Read-only host polling uses the same compiled root offsets and publication
clock as S1. Each fixed3000 run binds one root/clock signature, verifies the
actual executable hash and no physical audio, and confirms A/B/C enabled.
No max run or third-party rerun. Counters count admissions to the synchronous
presenter, not physical scanout or renderer-only CPU time.

| Route | Window seconds | Logic ticks | Images admitted | Tick/s | Images/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Default steady graphics |19.999119|573|573|28.651|28.651|
| --turbo after startup debt settles |19.998978|1199|280|59.953|14.001|
| Default graphics lifecycle check |1.998632|57|57|28.520|28.520|

Every graphics sample remains mode1/task3; polling observes at most one tick
between samples. Default text additionally advances8ticks and8publication
stamps over a four-second join, then Tab returns to graphics. Both policies
pass Enter start, Tab text/graphics and Esc exit. The first normal run's probe
asserted a key-up against an already exited window; corrected lifecycle
checking accepts successful process exit on Esc key-down and passes. This
was not a product hang or patch. Invalid --turbo=1 exits2; DOSBox exits0.
The initial invalid-option batch lacked its own exit and incorrectly treated
empty redirected files as failed conditions; corrected batch checking passes.
Persistent DOSBox configuration hash stays unchanged throughout.

### Local artifacts and review

All three products are repackaged below assets/mario; local-only and ignored:

| Artifact | Bytes | SHA256 |
| --- | ---: | --- |
| mysmb16.exe |699349|360daa8448394326d5ec5b804678e1d6a407289539ff870a9954149bfaec3891|
| mysmb32.exe |427659|7cbc8b25929dd4cf2a00e420764a4235e66984f5e2891a8a83ba1a95f9e9ff12|
| mysmb64.exe |391275|bad201751b9ca7f2c2a029c7a4b945720a6ddd1a93758edfcb712ecb2d43c8b5|

Actual implementation size:14production/build files,118added/16removed lines;
four owner test files,70added/1removed lines. Five governance/UX records are
updated separately; the ledger adds the explicit empty-scope S2 run.

Single-person executor/coordinator review confirms the owner switch/default,
no core/PPU/platform-Windows source changes, bounded parsing, normal debt
rebase, equivalent turbo branch, test owners, diagnostic-tail ownership,
unchanged native NE payload and fresh three artifacts. The ledger semantic
comparison retains all unrelated nodes/events/runs/tasks. S2 closes for owner
acceptance; T47 remains open. Detailed NESticle transfer/retrace census S3,
matched MySMB work census S4 and mechanism decision S5 remain unadmitted.
Scope/expected/actual[],new0,transfers0. Historical1992/1992; retained exact
1991/1992nodes and4260/4261feasible controls(raw4342,infeasible81), unchanged.
These local counts are not a final whole-game equivalence certificate.


## S2 P2 owner-directed four-product packaging admission

Before owner acceptance, reopen this same S for the requested delivery split:
mysmb16c.exe is the original linked pure DOS MZ, mysmb16w.exe is the accepted
MZ/NE hybrid; mysmb32.exe/mysmb64.exe retain their names. Packaging must take
both16-bit inputs explicitly and reject a hybrid in the pure-DOS slot or a
non-NE Windows16 input; verify their DOS loaded bytes/relocations/entry/loader
bounds match with the existing binder. The old mysmb16.exe delivery alias is
retired after successful packaging. Scope: packaging tool, app-owned packaging
test/registration, current delivery rules and product-path documentation.
No game/host runtime source or third-party input change; reuse qualified S2 P1
builds. Original ROM inputs/products remain local-only under source policy.
Estimated under100tool lines plus contract test; temp artifacts build/t47-s2.
Scope/expected/actual[],historical1992/1992; no changed node/edge credit.
Single-person executor/coordinator accepts this owner-authorized packaging
addendum, not an admission of the reserved S3 performance research.


## S2 P2 four-product packaging closure

Delivery now requires two explicit16-bit inputs. The packager accepts pure DOS
MZ only in Dos16Executable and native NE hybrid only in Win16Executable. It
then invokes the existing binder to verify identical DOS loaded bytes,
relocations, entry/stack and resident bounds. PE widths and owner-local
resource build receipts remain required. Four products are copied only after
validation; successful packaging removes the retired mysmb16.exe alias.
The default output directory is assets/mario. Internal compiler/link output
names remain private build artifacts, not extra published aliases.

Changed owners: tools/Package-MySMB, one Windows-only app product-packaging
CTest registered by the app CMake owner, current delivery rules, source-layout
and UX documentation. No runtime C source changes. The project-owned synthetic
header test covers two successful packages (with/without the retired alias)
and ten rejected joins: NE/PE in pure DOS, MZ in Win16, wrong PE architecture,
missing input, mismatched DOS payload, short MZ/NE headers, missing Ninja
resource binding and missing CMake resource binding. It uses no ROM or copied
program bytes. The existing binder unit owns its arithmetic; this test owns
only packaging joins and output identities. All generated test files stay
below build; package/readme products below assets remain ignored/local.

Ninja/ccache builds pass, with unchanged C objects. Complete native CTest now
passes319/319 per width, including the new package contract. P1's15private-host
joins per width and default/turbo runtime evidence remain applicable because
all runtime inputs are byte-unchanged. The final local package verifies all
2694DOS relocation entries and resident bounds. Four current products:

| Artifact | Kind | Bytes | SHA256 |
| --- | --- | ---: | --- |
| mysmb16c.exe |pure DOS MZ|365339|c806c1b047e00350d702852673edfabe43a7b11f99ed3890e3b4cba8d16b14c3|
| mysmb16w.exe |DOS/Win16 NE hybrid|699349|360daa8448394326d5ec5b804678e1d6a407289539ff870a9954149bfaec3891|
| mysmb32.exe |Win32 x86|427659|7cbc8b25929dd4cf2a00e420764a4235e66984f5e2891a8a83ba1a95f9e9ff12|
| mysmb64.exe |Win32 x64|391275|bad201751b9ca7f2c2a029c7a4b945720a6ddd1a93758edfcb712ecb2d43c8b5|

The16c bytes are exactly the freshly qualified S2 P1 standalone DOS link;16w
is exactly the qualified S2 P1 hybrid. Both PE outputs are also unchanged.
An actual DOS16c launch checks the full8-character executable name and same
root/clock/cache signatures, Enter start, default per-tick publication,
Tab text/graphics and Esc exit. The original ten-second title assumption
observed DOSBox before guest launch; a bounded wait for the owned product
window replaces that harness assumption, not a game-code change.

Single-person executor/coordinator review covers four-file identity, explicit
MZ versus NE validation, no runtime diff, old alias retirement and caller
sweep (no other active Package-MySMB caller). Historical proposals and build
intermediate names are preserved as history, not rewritten into new evidence.
Current rule applies to subsequent Mario implementation deliveries; Mine keeps
its separate product boundary. S2 closes for owner acceptance; T47 remains
open, S3-S5 not admitted. Zero new ROM scope/matches/transfers; historical
1992/1992, retained1991/1992nodes and4260/4261feasible controls remain unchanged.


## S3 admission - isolated 8086 instruction-cost benchmark

Owner asks to compile/run pure8086 instructions and measure the performance
cost. Single-person coordinator admits the bounded comparison before the
unadmitted NESticle census; its old S3-S5 plan slots become S4-S6. No sibling
work or third-party code import. Existing original compiler/runtime/owner ROM
are local-only inputs under the source policy. Copy source and substitute
host accelerators only below ignored build; set /G0 for every copied unit.
No product source changes or refresh/overwrite of delivered four EXEs.

Compare current DOS and8086 candidate on the same DOSBox0.74-3 profile,
fixed3000 CPU budget, optional physical PCM disabled identically. AB/ABC,
scripted title/gameplay, warmed samples and per-stage PIT raw/calibrated cost;
compare RAM, active palette and complete output bytes. Inspect emitted CODE
segments including CRT for newer-ISA obligations, distinguishing actual code
from embedded tables. Runtime in a386-capable emulator alone is not proof of
8086 compatibility, nor a cycle-accurate8088 hardware speed prediction.

Sources/harness/probes/logs/builds below build/t47-s3 and short owned build
paths as necessary; each run capped180seconds and64MiB output. No cycles=max,
no persistent DOSBox changes. Expected production diff0; neutral tooling and
results only. Stop on mismatched output, unexplained later-ISA instructions,
loader/segment violation or two identical failed probes. Current historical
1992/1992;scope/expected/actual[],retained1991/1992nodes and4260/4261feasible
controls unchanged. No new ROM conformance credit.


## S3 P1 closure - isolated 8086 benchmark

### Candidate and instruction evidence

Prepare-Dos16I86Benchmark copies source under ignored build, applies /G0 to
all DOS units/startup and uses the same original large-model compiler/CRT.
Only five copied DOS accelerator owners differ: VGA DWORD-to-word copies,
slot-row word copies with corrected counts/tails, an8086 nibble expander with
zero-span shortcut, word planar gathers and the dormant palette portable
fallback. Shared core/PPU/IO C source is byte-identical; no product source,
cache allocation policy, scheduler or delivered executable is changed.
Only private original compiler argument paths are shortened to avoid its
fixed command buffer; no mapped drive or system setting. The copied memory
validator initially rejected a sibling output path; the prepared builder now
uses the original build-root validator and the linked candidate passes.

Audit-Dos16Isa scans link-map CODE ranges including CRT. Candidate product:
180nonemptyCODE segments,292681bytes,106027decoded instructions; zero
post8086/FPU candidates after excluding12compiler-generated switch tables.
Their range checks, CS displacements, extents and outside-table code targets
are checked rather than deleting suspicious bytes. An initial linear scan's
14hits were all switch-data misdecodes. Current product retains220actual
newer-ISA candidates under the same exclusions. The timed8086 probe also
scans clean:296780CODE bytes,107419instructions,13proven switch tables.
Its one apparent LEAVE was a misaligned decode after a CRT inline dispatch
table; the CRT range-checked dispatch, data extent/targets and preceding
unconditional table-skipping jump are explicitly recognized. Two neutral
owner-local unit tests exercise opcode classification and synthetic table
exclusion, code-boundary resumption and rejection of an invalid table target.
No opcode is waived merely because a test route did not execute it.

This supports the private8086 ISA candidate, not an all-input proof or an
actual8088-machine qualification. DOSBox0.74 remains386-capable; no claim of
8088 bus timings, instruction prefetch or PC/XT peripheral compatibility.
Win16 NE runtime is not rebuilt or benchmarked as an8088 Windows target.

### Matched instrumented game experiment

Same DOSBox0.74-3 configuration/hardware, temporary fixed3000cycles, physical
PCM disabled identically, no max or persistent edit. The common diagnostic
adds PIT stage timers to the existing deterministic title/Start/right+jump
route. AB has70KiB cache payload; ABC130KiB. Each executable submits32full
256x240frames: eight warm-up and eight measured frames per title/game phase.
Three repetitions, alternating variant order: twelve executable runs and
192measured samples total. Clock overhead is calibrated per process; file I/O
and VGA readback are outside all timed kernels. All requested caches allocate.

Each pair compares original2048-byte RAM,32palette entries and61440physical
VGA slot bytes at all16sampled frames. All six pair comparisons and all three
repetitions are byte-identical, including cross-cache output. Every record
stream has1016320bytes and SHA256
b663d0c5d4ef3d656f1ad04fac9069db227af3a4377dfec8ae5f657db4ccd667.
Owner-local frame bytes remain ignored, not committed as fixtures.

| Cache | Phase | Current raw frame median ms |8086 raw frame median ms |Time increase |
| --- | --- | ---: | ---: | ---: |
| AB |title|88.692|131.503|48.27%|
| AB |gameplay|74.909|103.971|38.80%|
| ABC |title|39.494|49.737|25.93%|
| ABC |gameplay|40.030|50.282|25.61%|

These raw whole-frame intervals include diagnostic timer overhead and the
normal work between stages, but exclude output-file writes. They are not
published-product FPS. Measured gameplay ranges: current AB74.582-75.071ms,
8086AB103.931-104.151ms; current ABC39.938-40.178ms,
8086ABC49.954-50.423ms.

| ABC gameplay calibrated stage |Current median ms |8086 median ms |
| --- | ---: | ---: |
| Original game tick |9.051|9.050|
| PPU/cache preparation |0.622|0.622|
| Band composition |17.203|22.329|
| Palette/VGA publication |6.491|11.600|

AB gameplay composition increases52.064to76.026ms; publication6.484to11.600ms.
The game tick stays9.052ms. Thus this candidate's cost is overwhelmingly in
platform expansion/copy work, not translated game logic. A byte background
cache reduces sensitivity to the nibble-expansion fallback. The alternative
8086 routines are reasonable equivalent implementations, not a proof of the
fastest possible hand-tuned8086 implementation.

### Uninstrumented complete-program cross-check

Read-only host polling uses the S1 compiler-derived unchanged large-model
root/clock layout, verifies one initialized root/clock signature, physical
PCM0and ABC present, and counts frame/publication stamps at2ms/1ms sampling.
Both private pure MZ and unchanged product run normal mode, not --turbo.
Automatic native Enter injection did not reliably establish gameplay in the
initial supplementary attempts; those incomplete routes are excluded. The
qualified cross-check observes the ready title phase directly with no key
injection. The common scripted diagnostic above remains the gameplay result.

| Complete ready-title process |Wall seconds |Ticks/images |Images/s |Average interval ms |
| --- | ---: | ---: | ---: | ---: |
| Current |19.998934|564/564|28.202|35.459|
|8086 candidate |19.999121|425/425|21.251|47.057|

All samples remain mode0/task3, at most one tick per polling interval. This
uninstrumented route has32.71%more time per frame, or24.65%less throughput.
It independently supports a roughly one-third cost in this scenario; do not
mix its uninstrumented average with the diagnostic gameplay medians.
It is not a real8088 speed prediction, Win16 result or hardware scanout proof.

### Memory, reproducibility and review

Private pure MZ365339to364891bytes, loaded minimum388544to388096bytes and
maximum392640to392192bytes; saving448bytes. DGROUP53648including2048stack
is unchanged, as are cache sizes and allocation strategy. A local test copy
is build/t47-s3/I86.EXE. All four assets/mario products retain their accepted
P2 hashes; no publication refresh is required for this audit/tool-only P.

Reproduce: run tools/Prepare-Dos16I86Benchmark.py with --output build/t47-s3;
use original Build-OpenNt16Dos for the baseline and its prepared copy for
SourceRoot build/t47-s3/tree/src/app-mario, with the original tools/dos16
compiler/runtime, owner MYSMB_ROM_PATH and short output build/i86. Use the
prepared Build-Probe.ps1 with -Benchmark then -LinkOnly against each product
object directory, outputs build/t47-s3/current and build/t47-s3/i86. Run
`cmake -DDirectory=build/t47-s3 -DRuns=3 -P tools/Run-Dos16IsaBenchmark.cmake`, supplying the
existing --dosbox and --config; run Audit-Dos16Isa.py for product/probe maps.
Run the neutral owner unit at
test/lib/dos16/test_isa_audit.py. No protected source/data is in these tools.

Single-person executor/coordinator reviews copied-owner scope,8086 opcodes,
word/tail byte accounting, /G0 coverage and CRT, same-cache/input/output
identity, PIT overhead, excluded incomplete native-input routes and the
hardware inference boundary. ISA unit and matched integration checks pass;
unchanged published-source hash checks retain prior native/host receipts.
S3 closes for owner acceptance. S4-S6 remain unadmitted NESticle census,
matched work census and mechanism decision. Scope/expected/actual[],new0,
transfers0; historical1992/1992, retained1991/1992nodes and4260/4261feasible
controls(raw4342,infeasible81), unchanged. No final ROM certificate.

## S4 admission - formal 8086 DOS and Win16 products

Owner requests mysmb86c and mysmb86w in addition to the four existing products.
S3 is accepted; retained inputs become S4 dependencies only. Unadmitted census,
matched census and mechanism decision slots shift to S5-S7. S4 alone is active.

Promote the already measured equivalent word-copy/nibble implementations as a
DOS host ISA build profile; compile all DOS units with G0. Recompile the Win16
NE code with G0sw, including a code/runtime ISA inventory. Keep shared core and
PPU semantics, default accelerated products and cache policy unchanged. Add
six-product packaging, explicit ISA receipts and owner-local tests. Expected
change: five DOS accelerator owners, two builders, packaging/audit tools and
focused tests/docs; no game rules or resource changes. Windows runtime/platform
requirements are distinct from the application's instruction set.

Acceptance: both additional local products built and checked; pure MZ and NE
binding valid; no unresolved post8086 executable-code candidates; applicable
unit/integration checks and current four-product regression pass. A discovered
CRT/OS limitation remains explicit and blocks the affected product claim.
No actual8088 hardware-speed or Windows3.1-on8088 claim. Original owner ROM and
existing tool/runtime inputs remain local-only under source policy. All generated
material remains below build or ignored assets/mario. Historical1992/1992;
retained1991/1992 nodes and4260/4261 feasible controls unchanged; scope and
expected matches empty, maximum1992. Original S3 route remains the output oracle
for promoted DOS operations; no new ROM-node credit.

### S4 scope amendment - slow Win16 startup starvation

The actual8086 Win3.1/fixed3000 probe opens a gray window until Tab forces
publication. The first graphics sample has one color; text and return graphics
work. App-owned update gates every publication on scheduler.credit<1000;
sustained tick debt therefore starves presentation indefinitely. This is a host
cadence defect, not a ROM or ISA mismatch. Extend S4 to publish the current
state after each nonempty bounded tick batch, on both Win16 ISA targets. Keep
tick count/order, scheduler debt and shared core unchanged. Add a late-batch
assertion to the existing real-root controlled-host integration test and rerun
the same actual Win3.1 startup/Tab/exit probe. No library policy is introduced.

## S4 P1 implementation and closure

Six local profiles are now mandatory for every version:86c,86w,16c,16w,32,64.
`Build-MarioProducts.ps1` is the complete build/test/publication entry;
`Build-Mario8086.ps1` also builds just the additional ISA pair. The independent
builder parameters preserve the old accelerated DOS/286 Win16 defaults.
Packaging requires all six images and hash-bound zero-candidate ISA receipts;
both NE products must preserve their corresponding DOS program and resident
bounds. Protected products remain ignored/local, never pushed.

### Source and binary review

Only five DOS accelerator owners gain an8086 profile: neutral VGA copying,
Mario slot copying, planar rows, palette expansion and nibble expansion.
Word operations preserve byte counts/tails and packed color ordering. All
other game/PPU source remains shared. CompilerG0/G0sw applies to every unit,
not just hot render files. The repeated historical path-buffer issue is handled
by short build-only TEMP and relative compiler arguments. The benchmark tool
now selects this production profile instead of editing copied source code.

Final pure DOS inventory:180 CODE/CRT ranges,292743bytes,106023 decoded
instructions,zero post8086/FPU candidates. Final native NE inventory:5 CODE
segments,283608bytes,105493 decoded instructions,zero candidates. 12/12
proven switch tables respectively and the symbol-bound two-byte __wflags
runtime variable are data exclusions, not suppressed instruction findings.
The two-byte exclusion is map- and bounds-checked; its neighboring instruction
boundary has a focused negative fixture. ISA scanning is not dynamic all-path
or original PC/XT hardware qualification. The DOS8254 read-back/VGA device
requirements and Windows3.1 OS requirement remain explicit in TODO.

### Verification and test ownership

- Both current Ninja release builds pass their full320/320 CTest suites,
  including the newly registered three-case ISA tool unit suite. Packaging's
  two positive/thirteen negative synthetic joins pass on each width. Assertions
  own MZ/NE/PE shape, exact DOS binding, resource and ISA receipt failure paths.
- Production DOS objects versus accelerated objects run one fixed3000 AB/ABC
  matrix:64 measured title/game samples,32 each variant,full RAM2048bytes,
  palette32bytes and VGA61440bytes per sample. All corresponding records match;
  both route digests remain
  `b663d0c5d4ef3d656f1ad04fac9069db227af3a4377dfec8ae5f657db4ccd667`.
- The real Win16-root controlled-host test first failed the new late-batch
  assertion,then passed the fix on both widths. It owns debt-with-publication;
  the scheduler still owns four-tick bounds/debt and no game rule changed.
- Actual final86w boots in a private Windows3.1 enhanced-mode copy under the
  same fixed3000 budget. Initial graphics6colors,text4,return graphics6,Escape
  exits; no initial gray starvation remains. `Verify-Win16Product.py` and
  `isa_runtime_probe.c` retain this finite capability join,also exposed as
  the optional `mysmb_win16_product_host_integration` CMake target. Real USER,
  GDI,activation,clock and NE loader behavior belongs to this integration
  check;normal CTest uses the existing controlled host. No global configuration
  changes or actual8088 speed claims. Baseline emulator config hash unchanged.
- The default16c binary is byte-identical to accepted formal16c;32/64 likewise
  retain their prior hashes.16w is rebuilt with the common app-owned Win16
  late-publication fix;86w is separately compiled G0sw,not an old NE payload
  renamed. The successful actual86w run joins the same source/ABI as16w;
  default16w has compile/binding and controlled-host regression evidence.

### Local artifact receipt

| Product | Bytes | SHA256 |
| --- | ---: | --- |
| mysmb16c.exe | 365339 | `c806c1b047e00350d702852673edfabe43a7b11f99ed3890e3b4cba8d16b14c3` |
| mysmb16w.exe | 699301 | `dc815e2c105ef57b4f52788638f5fbbefcf1be3bafa008ccefd3d22b4b24be3d` |
| mysmb32.exe | 427659 | `7cbc8b25929dd4cf2a00e420764a4235e66984f5e2891a8a83ba1a95f9e9ff12` |
| mysmb64.exe | 391275 | `bad201751b9ca7f2c2a029c7a4b945720a6ddd1a93758edfcb712ecb2d43c8b5` |
| mysmb86c.exe | 364955 | `8c867363cde5fb9c989835b8ffd374f5d802800742390f41f59b5d7de66cca9d` |
| mysmb86w.exe | 700965 | `f9351fe5875a785cf2109e92c1152b0ed7d26606e2d8b1e5a45fa86f3e7d5f68` |

### Review and limits

Executor/coordinator review confirms no shared core/PPU rule changes, no
resource import or tracked protected artifact, and no unreviewed third-party
source. Original compiler, LLIBCE and LLIBCEW remain the existing local tool
inputs. Win16 SDK staging combines the qualified Windows3.1 headers and
matching16-bit CRT/multimedia declarations below ignored build. The original
SDK/runtime trees are read-only. Default Win16 late publication is the only
additional user-visible change; source scope amendment above owns its cause,
root repair, regression and runtime proof.

S4 closes for owner acceptance; T47 remains open with unadmitted S5 NESticle
census,S6 matched census,S7 mechanism decision. No automatic research admission
in this delivery. Zero ROM labels attempted/completed/deferred/transferred;
historical1992/1992 and retained local1991/1992nodes,4260/4261feasible controls
remain unchanged. These are retained scoped dispositions,not full-game proof.


Actual product-source change is six C owners:five DOS ISA accelerators and
one Win16 presentation gate;core and PPU implementation files are untouched.
The additional build/test/governance surface establishes six-profile delivery.
Accepted S1-S3 generated trees and the isolated pre-release i86 tree are removed;
neutral conclusions remain here. Only current S4 build/qualification outputs
are retained pending owner acceptance,with formal EXEs in ignored assets/mario.

## S5 admission - repository code quality audit

Owner accepted S4 at d41d9148. S5 audits both app trees, all four shared
libraries, and their build, publication and test boundaries. Previously
unadmitted research moves from S5-S7 to S6-S8. Audit findings must identify
caller, callee, current and proposed mechanism, ownership, timing, failure
behavior and a verification route as applicable. Production fixes require a
subsequent admission. No game node or relation changes category in this S.

## S5 P1 findings - code quality across both apps and the shared libraries

Baseline d41d9148. Static inventory covered all production source owners
(226 C files), the platform composition roots, declared build inputs and
affected test owners. The findings below come from specific call sites and
state transitions. This is component-level review, not a line-by-line branch
audit. Timing benefits and link-map savings remain to be measured during
implementation.

| ID | Priority and scope | Evidence and recommended change | Acceptance check |
| --- | --- | --- | --- |
| Q01 | P0, Mario DOS presenter | `devices.c` defines retained-background and compact-page public entry points with no production callers. `main_dos16.c` calls the native palette-band output, yet the DOS builder includes retained and compact owners. The compact fallback comment promises native rows but actually calls the legacy retained renderer. Check both DOS link maps, then move experiments into diagnostics or remove them from the product. Keep native VGA, pacing, text and lifecycle as separate responsibilities. | Confirm source and map reachability, AB/ABC output, memory, Tab, DOS turbo and both ISA inventories. |
| Q02 | P0, Win32 console capability | `text_console_geometry.c:mygames_win32_console_indexed_carrier` treats a hidden 2x4 font as an indexed-only capability. This is a host fingerprint. `launch.c:mygames_win32_parent_console_available` also frees or attaches a console as part of a boolean check, then callers acquire it again. Give console acquisition one owner and a result carrying actual attachment and capabilities. Keep the existing compatibility behavior until a host contract or capability probe distinguishes indexed carriers from real VT output. | Borrowed and owned console joins, hidden carrier, Terminal, classic console, failed attachment, restore and repeated Tab. Test a parent beyond the fixed first 64 console PIDs. |
| Q03 | P0, six-product publication | `Package-MySMB.ps1` validates before six sequential copies. A locked target or copy failure can still expose a mixed set. Stage under the destination volume and define rollback and a commit receipt, with terminating copy errors and addressable recovery. ISA and Win16 runtime verdicts in `Audit-Dos16Isa.py` and `Verify-Win16Product.py` use Python asserts, which optimized Python suppresses. Use explicit runtime failures for acceptance checks. | Inject a failure midway through publication, verify all old hashes or an explicit recoverable state, and run malformed fixture checks with Python optimization enabled. |
| Q04 | P1, Mario DOS direct calls | `main_dos16.c:should_present` ignores context and forwards to the only real device gate. Clock reset has a similar adapter seam. Production can call those fixed synchronous DOS owners directly from the platform composition path. Keep the headless root seam where a test or alternate backend actually substitutes behavior. Consolidate the three mutually selected output constructor/bind paths after confirming production uses only palette rows. | Inspect production and test callers, preserve far-pointer lifetimes, same frame acceptance, reset and input order, and measure the removed hot dispatch separately. |
| Q05 | P1, Mine direct calls and file ownership | `graphics/scene.c:mine_graphics_mouse` mixes drawing and pointer-to-command routing. `text/scene.c:text_mouse` does likewise. Move hit testing and gesture policy into one app-owned pointer module with per-view geometry and direct calls from `session.c`; retain independent renderers. Keep the small `core/mine.c` and app/session modules separate. | Existing Mine core/application/presentation tests plus text vs graphics coordinates, capture loss, off-board and simultaneous buttons. |
| Q06 | P1, Win32 callback instead of local staging | `text_console_input.c` fills pending slots to expand a single INPUT_RECORD into ordered neutral events. Win16 already delivers an equivalent bounded pointer batch inline. Offer a synchronous event sink for each consumed console record to remove cursor-state staging if both Win32 roots can consume it inline. Keep the OS queue and DOS sampled mouse batch. Focus then cancel order, reentry, and borrowed payload lifetime are the design constraints. | Multi-button and focus/cancel ordering, bounded record budget, no event loss across Tab or borrowed console detach. |
| Q07 | P1, Win32 asynchronous console acquisition | Mario's `main_win32.c:mygames_win32_console_job` isolates potentially blocking host acquisition. Mine's Win32 main still opens synchronously. Extract a Win32 console transition owner with one outstanding request and a completion event/result. Both apps own when to change view. Do not add a general FIFO for repeated toggles; cancellation or coalescing needs explicit semantics. | Slow host attach, double Tab, close during attach, stale completion and borrowed vs owned cleanup in both apps. |
| Q08 | P1, audio queues and platform boundary | `win32/pcm_session.c` and the Win16/DOS PCM owners hold buffers until device completion. Preserve bounded buffering, order, generation/reset and shutdown fences. A callback may wake the owning thread, while PCM transport remains queued. Mario core to synchronous APU-frame synthesis is a direct edge. Preserve the ordered APU write batch, including repeated identical values. Keep physical waveOut/DMA mechanics in the respective libraries. | Burst, saturation, buffer reuse, stale completion, repeated trigger and rollback of failed load/reset. |
| Q09 | P1, Win16 menu short circuit | `lib/win16/host.c:sync_menu` sends check/enable operations and redraw on each service cycle for menus. Store applied check/enable state or use a menu revision. Skip when requested and applied menu state plus visibility agree. Invalidate at creation, replacement and reattachment. Keep platform capability ownership in lib and menu meaning in the app. | Same menu state after text/graphics switch, changed menu items appear, no redraw when unchanged. Count calls. |
| Q10 | P1, Mine elapsed time short circuit | `session.c:mine_session_update` may call `mine_second` up to 999 times; the core transition is a saturating increment while started and playing. Add a bulk time advance in the core, keep timestamp/remainder accounting in session. At the 999 cap or after game finish, no clock display work is necessary. | Compare iterative and bulk results for zero, large gaps, wraparound, end-of-game and saturation. |
| Q11 | P2, PPU and console short circuits | `ppu/frame.c:mysmb_ppu_slot_prepare` already skips unchanged 2 KiB nametables, then unchanged rows. Keep that baseline. Evaluate a cheap mutation generation only with all writers, restores and rebinds accounted for; no assumption from level or scene identity. `text_console_presentation.c` already skips equal palette uploads but reencodes cells every call. Reuse completed encoding only when logical cells, palette/map, viewport and backend contract agree; skip host write only with a valid last successful surface and explicit invalidation. | Full pixel/cell equivalence and counters with scrolling, partial writes, palette-only changes, switch, resize and restoration. Measure on each eligible backend. |
| Q12 | P2, Mario large source files | Split `core/area.c` along initialization/parser, command/status output and object handler ownership. Split `core/audio.c` only at score-stream versus SFX and register publication boundaries, preserving shared counters and exact ordering. Split `ppu/frame.c` into cache preparation and composition, keeping the prepared-view lifetime private. Split Win32 main after Q07 into lifecycle/presenter and app frame/input integration. | Compare old/new symbol ownership, shared library direction, address-to-owner ledger, applicable route tests and build lists. No source changes based only on line count. |
| Q13 | P2, merge repeated infrastructure | Share legacy compiler path/TEMP handling between the DOS/Win16 builders. Collect six product schema, receipt and destination mapping under one publication owner. Move app-mario CMake check declarations into focused test ownership as they change. Keep Timer, platform PCM, text/graphics and compile-profile implementations separate where device contracts differ. | Exercise long paths, both CPU profiles, missing toolchain/receipt and test discovery on both native widths. |

### Connection decisions and coverage

- **Direct:** Mario ROM-shaped node calls and synchronous state/output transfer,
  Mine session to rules, and fixed DOS production adapters Q04. Keep core to
  platform dependencies pointing through their existing app-owned assembly.
- **Callback instead of queue:** bounded input-record expansion Q06, or a
  borrowed scanline/band consumed during the producer call. Retain direct
  results where already adequate, such as the neutral KVM pointer batch.
- **Callback instead of direct:** Win16 drives either app through the existing
  lifecycle/update/input/paint contract. DOS region/palette/slot acceleration
  is a legitimate replaceable implementation callback when the PPU owner
  stays platform-neutral. Keep snapshot I/O into the app-owned transaction
  with injectable file services, including platform-specific replacement
  semantics. Keep existing callbacks with multiple real implementations.
- **Queue instead of direct or callback:** device PCM buffers and cross-thread
  ordered work where the receiver can lag. The Win32 completion for a single
  outstanding acquisition only needs an event/result slot. OS input queues
  own external input ordering. A synchronous one-record batch and the APU
  per-tick command list do not require new asynchronous queues.

| Owner group | Disposition |
| --- | --- |
| Mario core boot, frame, players, enemies, collision, OAM, blocks and fireballs | Preserve direct deterministic edges and original state/phase branches. Source regrouping candidates are area/audio Q12. |
| Mario app, I/O, files and snapshots | Keep synchronous command/application flow and transactional file-service callbacks. PCM yield and restore barriers Q08. |
| Mario PPU and text | Prepared-view/encoding Q11, cache/composition split Q12. Keep element catalog/scene state separation and original text styles. |
| Mario DOS16 | Delete unreachable presenter surfaces only after link evidence Q01, simplify fixed root calls Q04. |
| Mario Win16 and Win32 | Keep cooperative Win16 host contract. Review Win32 presenter acquisition and lifecycle Q07/Q12. |
| Mine core, app, graphics, text and I/O | Direct rules, shared hit testing ownership Q05 and bulk clock Q10. |
| Mine DOS16, Win16 and Win32 | DOS sampled mouse and text-only capability remain explicit. Win16 menu sync Q09. Win32 responsive acquisition Q07. |
| Shared DOS16 | Keep IRQ and device boundaries and sampled mouse batches. Test physical requirements separately from ISA. |
| Shared Win16 | Keep lifecycle callbacks and physical audio ownership Q08; avoid repeated menu updates Q09. |
| Shared Win32 | Console capability/acquisition Q02, record expansion Q06, PCM Q08 and encoding Q11. |
| Shared neutral KVM | Keep computation direct, status and bounded typed results. Retain distinct palette, key, pointer, glyph and video owners. |
| Build, packaging and tests | Publication safety Q03, common driver protocol Q13, retain distinct unit and real-host integration evidence. |

Q02 is a demonstrated special case. Replacing it requires a capability
contract. VT versus indexed, 8086 versus accelerated, DOS versus USER/GDI,
and application-defined controls are valid distinctions with separate
contracts. Unchanged input/dependency checks Q09-Q11 are short circuits.
Original game branching remains owned by the corresponding game routines.
No savings are claimed from the static audit.

Recommended implementation order is Q01/Q04 (DOS scope and link proof),
Q02/Q06/Q07 (console lifecycle and input across both apps), Q03/Q13
(publication and tools), then Q05/Q09/Q10 and benchmark Q11 before wider
Q12 moves. Q08 records an architectural constraint. These are proposals
for subsequent admission. S5 closes with no production or executable change.
Historical 1992/1992, retained 1991/1992 nodes and 4260/4261 feasible edges.

## S6 admission - publication and acceptance checks

Owner delegates implementation of the S5 findings. First fix Q03, the
six-product publication transaction and optimized-Python verification
failures. Next planned groups are DOS presenter ownership, bounded console
changes, and measured short circuits. Unadmitted research follows those groups.
S6 is tooling only. Validate with independent file/header fixtures, including
a blocked later destination and optimized Python. Zero ROM scope.

### S6 P1 closure

Q03 complete for ordinary publication failures. The packager locks its
workspace, validates staged copies, replaces files with per-file backups,
and rolls back replacements and new files if a destination fails. The legacy
alias is part of the same operation. If rollback itself fails, keep the
transaction directory and recovery metadata and refuse another publish.
This is rollback, with no claim of simultaneous visibility to unrelated
readers or automatic recovery after process termination. Staging and output
must share a volume. Both hybrid pairs go through the same verification loop.

The packaging fixture passed three positive and fourteen negative joins,
including an actual Windows file lock on the last destination. It verified
that four old files were restored and a newly installed file was removed.
ISA tests passed four cases including malformed NE input under Python -O.
The Win16 probe rejected missing configured input under Python -O with an
explicit exit. Its device, timeout and receipt checks now execute under -O.
This tooling-only change used synthetic files and did not rebuild a game.

## S7 admission - Mine elapsed-time short circuit

Implement Q10 in Mine core/session only. Replace repeated one-second
advances with an elapsed-count operation. Keep tick wrap and remainder in
the session and saturation/game-state decisions in the rules owner. Verify
native Mine and shared libraries with tests and build the existing 16-bit
profile with the local Win16 SDK. Zero ROM scope.

### S7 P1 closure

Q10 complete. Mine session preserves its unsigned 32-bit clock delta and
subsecond remainder. The core now advances elapsed seconds with one
bounded addition and owns inactive, finished and capped states. The former
one-second API had no other production caller. Tests cover zero, positive and
large elapsed values, wraparound, saturation and suppression of redundant
dirty flags. The native Mine/shared library suites each passed 29/29 on x86
and x64. Existing small-model DOS/Win16 units compiled and linked with
the local archived compiler and SDK, and the resulting hybrid passed the
MZ binding verifier. No interactive 16-bit timing result is claimed.

## S8 admission - DOS presenter reachability and ownership

Start Q01 and Q04. Establish the current link map for both DOS profiles
before deleting old presentation code. Use the local archived compiler and
previously admitted owner ROM solely as local build inputs. Their materials
and derived outputs stay local under ignored build. Compare maps and native
presenter behavior after pruning. Preserve diagnostics and input/audio order.
Zero ROM equivalence credit. A full Mario delivery still needs all six profiles.

### S8 P1 implementation and verification

The baseline linker maps contain DEVICES_TEXT, RETAINED_BACKGROUND_TEXT,
COMPACT_VGA_LAYOUT_TEXT and retained FAR_DATA. The product composition root
calls only the native palette-band path. The old retained/compact entries
and their private state were removed from the product device owner. Portable
diagnostic owners and their focused tests remain. The two diagnostic probe
recipes share the updated dependency list, which also explicitly names the
command-line object now required by the DOS host.

Same-input resource-free link comparison for Accelerated and 8086 shows a
38,016 byte reduction in minimum resident size for each. DGROUP including
stack falls from 45,136 to 24,176 bytes. Both new link maps omit the obsolete
segments. Under fixed3000 DOSBox each ISA profile passes a 61,440 pixel
synthetic check on both buffered and direct output, two graphics/text/graphics
round trips, original video-state restoration and keyboard vector restoration.
This is a device comparison, not a measured gameplay speed gain.

All six formal profiles built locally and passed packaging checks. The 8086
DOS and NE scanners reported zero newer-ISA candidates. Native x86 and x64
resource-free suites each passed 288/288 and the two local-resource product
self-tests passed. No game rules or PPU source changed. The published game
files and local resources are excluded from Git. Q04 remains prospective:
direct gate and clock calls should be introduced with a testable fixed binding
without losing the portable root fixtures or adding a platform dependency to
the PPU.

The private Win3.1 operational probe had no guest receipt after 150 seconds.
The same environment also produced no receipt in the 45-second control run
with the previously accepted 86w. Therefore fresh Win16 interactive evidence
is unavailable. Build, MZ/NE binding and ISA evidence are recorded separately.
The Q01 DOS removal is complete. Q04 direct calls remain a separate change.

## S9 admission - DOS frame gate and save clock

Implement Q04 for the two fixed DOS device operations. Keep native test
substitutes and the synchronous band producer interface. Preserve the
location of the publication decision relative to the tick and audio, and
reset the clock after file I/O even when a load is rejected. The archived
legacy tools, SDK and previously admitted owner ROM remain local build
inputs. No new game resources, rule changes or ROM-node scope.

### S9 P1 closure

Production DOS root calls the device frame gate after the game tick and
before audio submission. Save and both successful and failed load paths
resume the device clock at the original point. Removed both production
function pointers and main's forwarding wrappers. The native root fixtures
retain their explicit substitutes, and the synchronous renderer callbacks
retain their existing ownership. No ROM logic changed.

Both native suites passed 288/288. Both local-resource focused root and
snapshot pairs passed, including successful/failed load clock checks.
All six product profiles were refreshed and packaged locally. Both Win32
product self-tests passed. Both 8086 inventories reported zero candidates.
The DOS executable byte counts fall from 347,783 to 347,479 for Accelerated.
No runtime performance claim is made.

## S10 admission - Win32 console attachment ownership

Implement the attachment half of Q02. Have one shared owner keep an
inherited parent console or acquire a detached parent exactly once, and
allow allocation only on an explicit text request. Remove the attachment
probe from Mario's Tab path. Qualify inherited, detached and unrelated
startup consoles in a real child process. Leave the separate VT capability
and general asynchronous transition findings open. Existing owner-local
resource inputs are used solely for packaging. Zero ROM scope.

### S10 P1 closure

Console acquisition now reports unattached, borrowed or owned and retains a
successful parent attachment. The console device uses that result and Mario
no longer probes attachment before dispatching a new Tab acquisition. The
PID list grows when the stack buffer is insufficient. The path was reviewed
for size overflow, allocation failure and an unstable second query. No
more-than-64-process runtime stress test was performed.

The native child fixture passed inherited, detached and unrelated-startup
borrowing plus explicit owned allocation. Both native suites passed 288/288
after serializing the shipping packager and the test packager. The Mario
private-desktop suite passed all 15 routes, including six launch sources,
borrowed/owned Tab, classic restore and the interactive CMD round trip.
The validation launcher now detaches its own console for the graphics cases
and the child fixture retains the launch-policy argument contract.
Mine passed all three private-desktop routes. Six Mario profiles passed
packaging, including the two rebuilt Windows binaries and four existing
16-bit profiles. Both refreshed Mine Win32 binaries were published locally.

Q02 attachment is complete. The VT fingerprint and shared asynchronous
acquisition for Mine remain separate follow-ups. Zero ROM credit.

## S11 admission - Mine pointer routing

Implement Q05. Place hit testing and modal gesture handling in one Mine
application owner. Share the view geometry with the draw-only scenes.
Preserve button edges, coordinate spaces, board bounds, face reset timing
and menu behavior. Verify both native widths, private-desktop input and
the existing DOS/Win16 hybrid using the archived local compiler and SDK.
Zero ROM scope.

### S11 P1 closure

The Mine session sends pointer events directly to the application pointer
owner. This owner handles suppression, help dismissal, menu, face and
board routing. Both draw-only scenes share board and face geometry with
the pointer owner. The application tests now exercise coordinates through
the session. Existing assertions cover off-board input, focus cancellation,
chording, graphics face release and text menu selection.

Both native suites passed 29/29. Mine private-desktop integration passed
the detached, owned and borrowed routes on x86 and x64. The DOS/Win16
hybrid built and passed binding checks. All three Mine binaries were
updated locally. There was no fresh interactive DOS/Win16 mouse run.
Q05 is complete within this scope. No Mario product or ROM ledger delta.

## S12 admission - Win16 menu synchronization

Implement Q09 by recording the state applied to the host-owned menu.
Only changed check or enable flags should trigger USER calls. Preserve
detached menu ownership, reattachment redraw and failed-update retry.
Verify with host call counts and build the Win16 products using existing
local toolchain, SDK and previously admitted owner-local build inputs.
Zero ROM scope.

### S12 P1 closure

The shared Win16 host initializes flags when appending each menu item and
keeps a byte of confirmed state per item in host-owned movable storage.
An unchanged menu causes no USER mutation, state query or redraw. Changed
fields are applied and read back. This confirms each field even if a host
normalizes the return value of the mutation call. A failed write remains
eligible for retry. Detaching preserves the same HMENU and flags, and
reattaching issues one redraw. Menu creation, window creation failure and
teardown release the state storage with the corresponding host ownership.

The lifecycle fixture verifies zero calls on stable updates, retry of an
unapplied check, an enable change while hidden, and hide/show redraw counts.
The final shared-library and Mine suites passed 29/29 on x86 and x64.
Both full native suites had also passed 288/288 before the final adjustment
to verify changes with GetMenuState. Both Mario Win16 hybrids and Mine16
rebuilt with the final implementation. Six Mario profiles passed local
packaging and both Win32 product self-tests passed. The 8086 scan found
zero candidates. Mine16 was refreshed locally. No fresh native Win16
interactive run was performed. No ROM credit.

## S13 admission - Win32 console input dispatch

Implement Q06. Deliver each native console record through a bounded
synchronous event sink. Preserve native ordering, active-session focus
and pointer events, and both app roots' presenter transitions. Verify
with Win32 host routes, native suites and local packaging. Zero ROM scope.

### S13 P1 closure

Q06 is complete. The Win32 console adapter emits all events for each
native record in the same dispatch call. A button record keeps its transition
order. Focus loss clears the device state before emitting focus and cancel.
The callback borrows the event for the call and cannot change the console
lifecycle. Both app roots process at most 64 native records before returning
to their event loop. The OS input queue retains ownership of unread records.
Presenter transfers use the existing app resets and device pointer reset.

The shared Win32 probe checks simultaneous button transitions, viewport
coordinates, focus/cancel ordering, Unicode key fallback and suspension.
The probe tolerates incidental host focus records while checking that each
expected batch is delivered in one call. Both native suites passed 288/288.
The shared, Mario and Mine private-desktop suites passed on x86 and x64.
All six Mario profiles built and were packaged locally. The two 8086 profiles
passed instruction inventory. Both Mine Windows products were refreshed.
No fresh Win16/DOS interactive run was performed.

Coordinator review checked both production consumers, the callback lifetime,
and lifecycle reset ownership. Zero scoped or newly matched ROM nodes or
edges. Historical coverage is 1992/1992 nodes. The retained current-build
baseline is 1991/1992 nodes and 4260/4261 feasible control edges. Q07
asynchronous console acquisition and the remaining S5 items stay open.

The similar-issue sweep found two Win32 application consumers, the shared
host-device fixture and Mario's switch fixture. All now use the same
dispatch entry point. Win32 graphics messages already dispatch synchronously.
DOS sampled pointer input stays with its existing owner. The console adapter's
native record conversions and no-record/suspended returns are checked in the
shared Win32 host fixture because they use real Console handles. The app
fixtures own the application-facing Tab, focus and borrowed-console joins.

## S14 admission - Shared Win32 console acquisition

Implement Q07 for both Win32 apps. A shared acquisition owner exposes one
pending operation and consumes its result exactly once. App roots retain
presenter policy. A close before completion drains and disposes of the
result while the message pump is still available. Preserve existing host
attachment and settings restoration. Zero ROM scope.

### S14 P1 closure

Q07 now has one shared Win32 thread owner for first-time graphical to
console transitions. It transfers the completed console once, or closes a
late result when the root is quitting. Both roots keep dispatching Windows
messages before accepting or disposing of the result. Repeated requests
during one acquisition are coalesced; failed borrowed-console resume falls
back to asynchronous acquisition. Existing inherited startup and successful
borrowed resume use their existing direct paths. Neither app starts another
process or adds a request queue.

The sweep covered both Win32 composition roots and all of their startup,
Tab, recovery and close call sites. The shared library retains synchronous
console APIs for already-attached startup and device fixtures. The
owner-local delayed-backend test verifies invalid/duplicate requests, pending
polls, late-result disposal, one-time acceptance and failed acquisition.
Actual borrowed and owned results, repeated Tab, focus, geometry and exit
are covered by the hosted app/device suites. Explicitly start classic conhost
for the maximize/restore test and read the child receipt. Earlier implicit
launches reported mismatched geometry or a timeout. The final explicit-host
route passed with both architectures and retains the same cell and geometry
assertions.

Native suites passed 289/289 on x86 and x64. Shared, Mario and Mine
private-desktop routes passed on both widths. All six Mario EXEs built and
passed local packaging; both 8086 instruction inventories reported zero
candidates. Mine32 and Mine64 refreshed. No new interactive DOS/Win16 run
or RDP run was performed. Compared with S13, Mario32 size is unchanged,
Mario64 grew 512 bytes, Mine32 grew 4138 bytes, and Mine64 grew 2599 bytes.
Zero scoped or new ROM matches. Historical nodes 1992/1992. Retained
current verification 1991/1992 nodes and 4260/4261 feasible control edges.

## S15 admission - Shared legacy build driver

Implement the DOS and Win16 compiler environment portion of Q13. Share
the Windows host tool search, compiler argument shortening and temporary
directory lifetime. Keep build profiles and compile/link semantics with
their respective product builders. Preserve the isolated benchmark DOS
driver. Product publication and test ownership remain separately scoped.
Zero ROM scope.

### S15 P1 closure

The Mario DOS and Win16 builders use the same host environment lifetime
and command path shortening. The shared script restricts PATH, verifies
the short scratch directory before setting TEMP/TMP, restores inherited
values and propagates the compiler exit code. Neither product's compiler
flags, object ownership nor link profile changed.

The build-only fixture verified arguments containing spaces and a hash,
a nonzero compiler exit, successful restoration and failed scratch setup.
The isolation generator copies the helper and points it at repository
scratch. The isolated 8086 builder compiled 182 objects and emitted its
link response file. No benchmark runtime was measured.

All four Mario DOS/Win16 profiles rebuilt and matched the S14 local
products by full SHA-256. Both 8086 inventories found zero candidates. The
scripts do not enter the native 32/64 build, so those product binaries were
retained. No ROM nodes or edges were scoped or promoted.

The sweep included both product drivers and the generator that rewrites the
DOS driver. Mine's separate compiler contract, cache diagnostics and the
Python Win16 runtime probe remain independent. Q13's product schema and
CMake test ownership remain open.

## S16 admission - Mario product publication definition

Complete the publication-schema portion of Q13. The packager owns product
names, default build inputs and required validation, including the DOS
stub bound into each Win16 product. Retain explicit input overrides and
transactional rollback. The build driver delegates publication without
restating the input map. Zero ROM scope.

### S16 P1 closure

The packager owns the destination order, default executable and build
locations, image format, PE machine, required ISA receipt and paired DOS
stub. The standard build driver calls it without copying that input map.
The existing explicit input arguments remain available for staged builds.
Validation still completes before product replacement. Transaction staging,
rollback order and removal of the retired alias retain their existing owner.

The similar-issue sweep covered the formal build driver, package command,
8086 build and ISA emitter, and packaging test. The 8086 builder still
produces its receipts. The tests define expected names and default paths
independently so they detect accidental contract changes. Their four
positive and fifteen negative cases exercise default and explicit paths,
missing and mismatched receipts, malformed images, stub pairing, build
resources and rollback with a locked final target. The owning CTest passed
on x86 and x64. All six actual profiles were also published through the
default-layout path to an isolated directory and matched installed SHA-256.
This tooling change has no game source or installed executable delta.
Zero ROM scope, with no new node or edge matches. Q13 CMake test ownership
remains open.

## S17 admission - Mario CMake test ownership

Move the packaging tests, core tooling checks and Windows device fixtures
to their corresponding test directories using same-scope CMake includes.
Preserve source paths, output locations, conditional discovery and host
integration entry points. Compare build commands and complete CTest
registration before and after. Zero ROM scope.

### S17 P1 closure

Packaging, core tooling and Win32 device declarations now reside with
their tests. Same-scope includes preserve relative production source paths,
target names, executable paths and host integration entry points. Optional
owner-local data binding stays at its existing join pending migration of
the broader resource-dependent test block. Other unrelated test owners
were left in place.

The coordinator compared complete test records by name, command and
properties, ignoring CMake backtrace locations. On both widths the
resource-free trees matched all 289 entries and locally configured trees
matched all 321. The effective Mario product build commands were
byte-identical in all four trees. Ninja had no native rebuild work and
the resource-free suites passed 289/289 each. Existing executable contents
and ROM-match scope are unchanged.

## S18 admission - Reuse Win32 VT encoding

Implement the VT encoding part of Q11 using exact comparison of the
visible cell rectangle and its RGB palette. Keep the native write on
every presentation so host repaint or restore cannot expose stale cells.
Compare full streams and quantify work and memory on cache hits. Indexed
encoding and PPU generation tracking remain independent. Zero ROM scope.

### S18 P1 closure

The shared VT encoder compares the visible logical cells, clipping size,
and active palette before reusing the last encoding. Its snapshot uses the
existing storage for the mutually exclusive indexed path. The session
retains one additional count field. Both routes preserve every host write.
Indexed output invalidates the shared workspace and opening a new console
invalidates the count. A failed encoding cannot be reused. The native
write failure and resize path retain their existing behavior.

The owner test checks unchanged input, padded stride, changed visible
glyph, palette-only changes, clipped width, canonical colors and invalid
geometry. The actual-console fixtures cover both presenters and device
lifetimes. The sweep found one VT stream owner shared by Mario and Mine
and checked backend selection, close/open, suspend/resume and host write
paths. Both native suites passed 289/289 and the full private-desktop
suites passed on both widths. The first x64 maximized classic probe failed
to reattach the parent once. It passed the full rerun with no code changes.

A 2000-iteration 80x25 encoding-only probe measured x64 stable frames
at 0.34 to 0.44 us versus 52 to 57 us for full encoding, and x86 stable
frames at 2.0 to 3.1 us versus 95 to 124 us. Changing the last visible
cell every frame measured approximately 54 to 61 us on x64 and 120 to
139 us on x86. A miss adds comparison and snapshot work. These timings
exclude the Console API write and do not measure game frame rate.

All six Mario EXEs rebuilt and passed local packaging. Both 8086 scans
reported zero candidates. Mine32 and Mine64 refreshed. No DOS/Win16
interactive or RDP run was performed. No ROM scope or new matches.
Indexed encoding and PPU cache generation remain independent Q11 items.

## S19 admission - Indexed and PPU cache evaluation

Evaluate the remaining Q11 short circuits. Compare indexed encoding work for
stable and changing frames with synthetic data. Audit where PPU generations
would need to survive mutation, rebinding and restore. Preserve existing
host writes. Zero ROM scope.

### S19 P1 audit result

A synthetic 80x25 probe on x86 and x64 compared complete indexed conversion,
row reuse, cell reuse and an attribute lookup. It used the production CP437
mapping and compared the complete CHAR_INFO output byte-for-byte across
stable frames, two locally changed rows and global foreground changes. Both
widths matched in all cases. Two runs of 12,000 iterations per case measured:

| Scene | Full conversion | Row reuse | Cell reuse | Attribute lookup |
| --- | ---: | ---: | ---: | ---: |
| Stable | 9.7–11.9 us | 0.42–2.92 us | 2.72–3.52 us | 4.31–7.53 us |
| Local change | 11.1–12.5 us | 1.01–4.24 us | 3.32–3.89 us | 5.19–6.60 us |
| Whole frame change | 10.0–12.8 us | 10.55–12.45 us | 11.96–14.64 us | 5.47–6.49 us |

These figures exclude the host write and include synthetic mutations. Row
or cell reuse requires a logical snapshot of 6,000 bytes at 80x25 or 12,000
bytes at 80x50. Row reuse is faster on stable scenes but can lose on broad
changes. A 512-byte Win32 attribute table improves every class measured and
needs invalidation only when its effective indexed mapping changes. Queue
that implementation within T47. Retain every host write. Canonical palette
regeneration cost under 0.21 us in the probe, with limited independent gain.

PPU scope review found direct nametable writes in boot initialization and
runtime address writes, whole-game reset in boot, and bulk replacement in
snapshot restore. Win32, Win16 and DOS call the same snapshot
restore. The public PPU state lets tests and direct callers update bytes
without a mutation API. Cache bind separately invalidates prior storage.
The cache also depends on CHR binding and backing size, the visible pattern
bank and background visibility. Palette and scrolling are consumed when
compositing the cached indices, so a version for the final scene would be
too broad. Keep the 2 KiB byte comparison and row comparisons. Callers with a
bounded immutable view already prepare once per view. A generation replacing
the comparison would require a closed mutation API, explicit reset/load
epochs and DOS measurements at each writer. This audit did not measure a DOS
PPU timing benefit and authorizes no such shortcut.

Zero ROM scope. This S changed audit and ledger records only. No products
were rebuilt or republished.

## S20 admission - Win32 indexed attribute lookup

Implement the Q11 lookup measured by S19. Reuse foreground/background
attribute pairs while the palette is identical. Keep cell Unicode
conversion and the native write on every presentation. Verify mapping
and lifecycle across both Win32 widths. Zero ROM scope.

### S20 P1 closure

The shared indexed presenter generates its 256 attribute pairs when the
color source or custom RGB values change, then performs one lookup per
cell. The table replaces the 16-byte color mapping and increases the
Win32 console state by 496 bytes on both widths. Stable canonical colors
require no palette reconstruction. Glyph conversion, clipping, native
writes, and suspend/restore semantics retain their existing paths.
Opening a new console clears the palette tag. The indexed path still
invalidates the mutually exclusive VT stream snapshot.

The owner test verifies all 256 combinations with masked upper bits,
noncompact input stride, unchanged custom colors, a custom palette
mutation, and return to canonical colors. The sweep covered initialization,
frame encoding, backend switching and both Win32 roots. Actual device and
app routes cover native writes, host geometry changes and console joins.

A 20,000-iteration 80x25 encoding-only probe compared the previous
per-cell mapping with the production lookup using equal output. Three runs
measured 7.5–10.8 to 6.2–8.1 us on x64 and 10.9–13.2 to 7.3–8.5 us on
x86. This excludes device I/O and does not represent FPS. The production
diff removes four lines net. Both native suites passed 289/289, and all
three real-host routes passed on both widths. Six Mario profiles rebuilt
and passed local packaging, including zero candidates in both 8086 ISA
scans. Mine32 and Mine64 refreshed. No new RDP or DOS/Win16 interactive
run. Zero ROM nodes or control edges scoped or promoted. Q11 retains the
PPU comparisons based on S19 evidence.

## S21 admission - DOS palette-row composition

Complete the DOS composition portion of Q04. Keep the palette-row pipeline
as the sole DOS product graphics path. Full-frame and RGB row output remain
native fixtures. Preserve the palette callback used by DOS diagnostics and
frame/cache ordering. Zero ROM scope.

### S21 P1 closure

Both DOS profiles compile only the indexed palette-row root constructor.
It calls the palette sink directly, preserving its synchronous borrowed
view and the diagnostic substitution used by the DOS allocation probe.
Full-frame and RGB row constructors remain in the native test build.
The similar-issue sweep covered all three constructors, DOS graphics and
text switching, snapshot presentation, and diagnostic access to the
palette callback. Production allocation order for A, B and optional C,
frame gate, clock and audio scheduling retain their existing control flow.

DOS root CODE shrank from 4393 to 3569 bytes in both MZ maps. Object checks
confirm that the production root no longer references RGB full-frame
composition, RGB conversion, or the old palette expansion wrapper. The
historical archive still carries independent expansion sources; final
retention was not assumed from segment names shared between objects.
The Accelerated MZ is 848 bytes smaller and the 8086 MZ is 832 bytes smaller.

Both native suites passed 289/289. Both locally configured focused DOS
root and snapshot pairs passed. Six profiles passed local packaging,
the native product self-tests passed, and both 8086 inventories reported
zero newer instruction candidates. No new DOSBox or Win16 interactive
route and no frame timing measurement. Zero ROM scope or matches.

## S22 admission - Win32 presenter ownership

Implement the Win32 portion of Q12 after Q07. Move window/console
presentation transitions to their own module. Keep key transfer, focus
pause, render and ticking policy in the Mario root. Zero ROM scope.

### S22 P1 closure

The Mario presenter module owns console handles, pending acquisition,
completion, visibility, suspension and close. The main loop retains key
transfer, focus pause, video composition and choice of when to redraw.
The sweep covered inherited startup, owned asynchronous allocation,
borrowed resume, failed presentation recovery, and teardown. The existing
root inclusion fixtures link the same presenter as the shipped product.
The main source drops 48 lines, offset by 87 source and header lines.

Both resource-free suites passed 289/289. The x86 and x64 private desktops
passed both console ownership modes, maximized-parent restore, repeated
Tab, focus handling, recovery, snapshots, and interactive CMD exit. The
native product self-tests, both 8086 inventories and six-profile local
packaging also passed. No fresh RDP or legacy interactive test was run.
Zero ROM scope or new matches. Other Q12 module boundaries remain open.

## S23 admission - PPU cache ownership

Implement the PPU portion of Q12. Move cache preparation and binding to a
dedicated owner. Keep composition, view lifetime and the public PPU
interface in place. Compare existing pixel and damage fixtures across
supported build paths. Zero ROM scope.

### S23 P1 closure

Frame cache binding, CHR preparation, and palette-slot/damage calculation
now reside in frame_cache.c. Frame composition and borrowed view lifetime
remain in frame.c. Both owners use the same private pattern-byte accessor.
Four existing prepare sites still run CHR before palette slots. Cache field
layout, invalidation comparisons and pixel-path calls are preserved.

The sweep covered every preparation entry, native product link, both
OpenNT builders and the DOS device probe object owner. Legacy safe render
flags are applied to both units. Each native width passed 289/289,
including row, palette slot, damage and sprite-pixel fixtures. Both DOS
device probes linked with the split objects and each passed 61440
synthetic buffered/direct pixel comparisons with zero mismatches, plus
two graphics/text round trips. The DOSBox configuration hash was unchanged.

All six profiles built and passed local packaging. Both 8086 ISA scans
reported zero newer instruction candidates. No new full-game DOS/Win16
interactive run or rendering performance measurement. No ROM node or
edge matches changed. Q12 area and audio source ownership remain open.

## S24 admission - Area output ownership

Implement the command and status portion of Q12. Move the existing area
palette, status forwarding and text command routines together. Preserve
the public API and leave parser and object state with their current owner.
Zero ROM scope.

### S24 P1 closure

Area command output lives in core/area/output.c. Its twelve unchanged
bodies are step_palette_rotation, queue_top_status_line,
queue_bottom_status_line, queue_timer_status, queue_score_coin_status,
queue_title_score, queue_game_text, queue_player_palette,
sync_player_palette, apply_palette, apply_special_palette, and
apply_message, with the mysmb_area_ prefix. The 32 referenced symbolic
offset values match the baseline. The existing status.c remains the
number/status implementation. Area initialization, parser and dispatch
are unchanged. Native, DOS, Win16 and optional OpenNT direct-compile
source lists were checked. Win16 discovers the new core source recursively.

Both native widths passed 289/289 and the three owner-local area output,
palette rotation and victory-message tests. Six product builds packaged
locally with passing Win32 product self-tests and zero newer-ISA candidates
in each 8086 scan. No fresh legacy interactive run. Zero ROM credit.

The moved definitions provide a source relocation receipt for the open
M2 certification task. The fixed historical M2 hash inventory retains
its evidence boundary. Against it, HEAD already had 24 source binding
mismatches and this move adds area.c to the list. The current-registry
source path entries mentioning these symbols include 53 nodes, 36 controls,
and 21 material receipts. Reconciliation must account for any mixed
parser/output dependencies alongside that existing backlog. This S
does not rebind ROM proofs or certify that backlog.

## S25 admission - Area object ownership

Implement the object-handler portion of Q12. Group the existing object
attribute helpers, handlers and their dispatcher away from initialization
and parser scheduling. Preserve function bodies and direct call order.
Zero ROM scope.

### S25 P1 closure

The contiguous object-handling block from GetLrgObjAttrib through
mysmb_area_apply_parser_object and its empty-enemy-slot helper now live
in core/area/object_dispatch.c. A body comparison confirmed all 44 moved
functions and symbolic offset values. The private object dispatch entry
changes C linkage so the parser calls it directly. All other moved
function bodies and the initialization and parser bodies match the
previous checkout. Existing public declarations are preserved.

The sweep covered native targets, the DOS source manifest, Win16 recursive
source discovery and the direct OpenNT compile target. Both native widths
passed 289/289, including pipe, staircase, item blocks and parser
boundaries. Both owner-local area and parser data test pairs passed.
All six products were packaged locally, both Win32 self-tests passed,
and both 8086 scans found zero newer candidates. No fresh legacy
interactive execution. No ROM credit. For M2 source relocation, the moved
block and helper are the new source path; parser uses of area.c remain.
The prior fixed snapshot and its pending reconciliation are retained.

## S26 admission - Audio source ownership

Implement the remaining audio boundary of Q12. Separate music streams
and register publication from the frame and SFX scheduler. Keep existing
order, counters and synchronous hardware-neutral register writes. Zero
ROM scope.

### S26 P1 closure

Shared music selection and channel streams live in core/audio/music.c.
CPU address reads, frequency setup and ordered APU writes live in
core/audio/registers.c. The old audio.c owns SoundEngine scheduling and
SFX. No public header change. Four private functions acquired external C
linkage for direct calls. This includes the immediate music-stream resume
after Bowser flame SFX. The old and new source had identical bodies for all
69 functions and unchanged symbolic offset values.

An independent synthetic old/new binary probe compared 5120 steps per
width, including queue arbitration and pause/unpause. RAM, APU registers,
write count and ordered register/value pairs matched byte-for-byte.
Both native suites passed 289/289, including square and noise dispatch
and music header. Both owner-local death-music and DOS audio adapter joins
passed. The sweep covered native manifests, DOS, Win16 core discovery,
and the direct OpenNT compile target. All six profiles passed local
packaging with clean final 16c/16w links and zero newer-ISA candidates in
both 8086 scans. No fresh hardware audio or legacy interactive run.

The move preserves source ownership for subsequent M2 binding through
the function names and file split. No M2 proof or node/edge disposition
was promoted. This completes the planned Q12 source splits. Q02 VT
capability and remaining audit dispositions stay open for T47 review.

## S27 admission - PCM queue ordering

Review Q08, keeping synthesis synchronous and asynchronous device
ownership bounded. The Win32 worker's unordered slot scan can miss an
earlier publication in an already-scanned slot and select a later
publication in another slot. Consume the exact next publication and
rebase after a successful queue reset. Exercise reset, saturation,
completion, order and lifetime. DOS16 and Win16 are comparison owners.
No ROM scope or new ROM credit.

### S27 P1 closure

The Win32 worker now selects the exact next publication sequence. Its
publication event retries a scan that passed the next slot too early.
Successful reset discards the old generation and rebases the consumer
position. The process and queue counts, device-owned slots, close fence
and public API are unchanged. Production diff adds 13 lines and removes 8.

A deterministic local barrier stopped the worker after it read the first
free slot. Publishing two blocks before resuming made the old worker
submit the second block first on both x86 and x64. The new worker
submitted both in publication order. A separate three-slot model counted
5 old out-of-order selections in 60 interleavings, and 0 new ones.
The owner test asserts playback after discarded queue entries and
rejection of a borrowed producer slot across reset. Existing owner and
integration tests cover saturation, ring reuse, device failure, ordered
APU replay, snapshot transactions, and close/reset lifetimes.

The sweep found one Win32 session consumer, Mario's audio adapter. It
consumes APU writes synchronously and advances synthesis across device
backpressure. Win16 uses a single cooperative owner, a bounded waveOut
ring and WHDR_INQUEUE retention. DOS uses two DMA blocks and IRQ-gated
handoffs; it masks DMA before deferring cleanup for a latched interrupt.
These paths maintain their existing ownership barriers. No substitute
callback or app-level queue is needed. No fresh Win16 hardware audio run.

All 321 configured tests passed on each width. The x64 packaging fixture
was rerun serially after the two fixtures contended for the workspace
publication lock. Each width passed 40 additional
PCM session runs. Both Win32 product self-tests and local six-profile
packaging passed. The four legacy products reused the byte-equivalent
S26 inputs because this change builds solely in the Win32 library.
No game source, ROM node or ROM control edge changed. Q08 review and
the observed ordering defect are resolved. Q02 VT capability stays open.

## S28 admission - Console capability evidence

Review the unresolved Q02 host selection rule with an authored Console
probe on both native widths. Compare what a client can observe with what a
classic window, indexed screen capture, and actual pseudoconsole stream
can carry. Microsoft API documentation and the local NTVDM64 sibling
are read-only research references; no sibling code or ROM inputs enter
this audit. The local probe uses synthetic RGB and neutral characters.
No change to runtime policy without evidence of a supported distinction.
Zero ROM scope.

### S28 P1 closure

An isolated desktop and a real CreatePseudoConsole host ran the neutral
probe at x86 and x64. The probe wrote adjacent X and Y with RGB
(18,52,86) and (19,53,87) using WriteConsole after enabling VT. It then
read both cells and the palette through the documented legacy API.
Both widths produced the same result:

| Host | Visible Console HWND | Font | Initial output mode | VT set | Cell RGB projection |
| --- | --- | --- | --- | --- | --- |
| Classic | Yes | 7x16 | 0x03 | Success | Both palette slot 0 |
| Hidden classic | No | 7x16 | 0x03 | Success | Both palette slot 0 |
| Hidden classic with carrier font | No | 2x4 | 0x03 | Success | Both palette slot 0 |
| ConPTY | No | 0x16 | 0x07 | Success | Both palette slot 0 |

The actual ConPTY pipe retained both original SGR RGB sequences. That
makes the ReadConsoleOutputW projection unsuitable for deciding if the
final presenter receives RGB. HWND visibility overlaps, font is mutable
geometry, and the observed mode defaults have no transport guarantee.
The public [VT mode contract](https://learn.microsoft.com/en-us/windows/console/console-virtual-terminal-sequences)
covers parsing, the [window contract](https://learn.microsoft.com/en-us/windows/console/getconsolewindow)
permits a nonvisible notification HWND, and
[CHAR_INFO](https://learn.microsoft.com/en-us/windows/console/char-info-str)
exposes palette attribute bits.

The read-only NTVDM64 sweep found NTVWM's hidden geometry configuration
and its ReadConsoleOutputW plus ColorTable capture, which sends indexed
cells downstream. No host-to-client color transport capability is
declared at that boundary. This is source evidence for the relay's
reported format. The synthetic carrier probe did not execute run16 or
inspect Terminal pixels. No application attaches by process name, queries
the terminal through the game input stream, or changes host settings
in this audit.

Q02 attachment remains resolved by S10. The color selector retains the
2x4 compatibility heuristic. Replacing it safely requires a documented
host-provided indexed-capture capability, with ownership and lifetime
tied to the actual attachment and validated using native, carrier and
ConPTY joins. A full RGB relay would also have to preserve RGB across
capture and the frame protocol instead of relying on client detection.
The follow-up is recorded in TODO. No product change, binary rebuild,
or ROM node or control-edge credit.

## S29 admission - Integrated quality review

Review and reconcile all Q01-Q13 findings against main, run the two native
suites sequentially and verify the private desktop joins and current six
Mario product inputs. Preserve explicitly scoped evidence and record the
host-dependent Q02 follow-up. Audit only. Zero ROM scope.

### S29 P1 and T47 closure

The scoped S5 findings were reviewed against the admitted S receipts and the
integrated mainline. The dispositions below are limited to the original
quality audit and its admitted repairs.

| Finding | Final disposition and evidence |
| --- | --- |
| Q01 | S8 and S21 retired the unreachable DOS render paths and left one palette-row production path. |
| Q02 | S10 centralized console attachment. S28 measured the client API limits. Keep the current color compatibility rule until the indexed relay supplies a declared capability. The remaining follow-up is in [TODO](../states/TODO.md#host-diagnostics). |
| Q03 | S6 verified transactional publication and rollback, including a locked last destination, and explicit optimized-Python acceptance failures. It does not promise crash-atomic updates across all files. |
| Q04 | S9 connected production DOS gating and clock reset directly. S21 removed duplicate presentation paths and retained the replaceable synchronous producer contracts. |
| Q05 | S11 centralized Mine pointer routing while retaining separate rendering owners. |
| Q06 | S13 dispatches each Win32 console record through a bounded synchronous sink. The OS input queue retains its separate owner. |
| Q07 | S14 shares one in-flight asynchronous console acquire result with explicit teardown and direct resume in both apps. S22 separates Mario's presenter. |
| Q08 | S27 preserves device queues and repairs Win32 publication order and reset fencing. DOS DMA and Win16 waveOut keep their own lifetime contracts. |
| Q09 | S12 avoids repeated Win16 menu writes when the applied and requested states agree. |
| Q10 | S7 saturates Mine's elapsed-time delta in the core with session-owned clock bookkeeping. |
| Q11 | S18 reuses VT encoding and S20 uses the indexed lookup. S19 retains PPU byte and row comparisons under the current mutable-input contract. Every eligible host submission remains explicit. |
| Q12 | S22-S26 split the Win32 presenter, PPU cache, area output and handlers, and audio owners. Public game boundaries and ordered side effects retained their scoped evidence. |
| Q13 | S15-S17 share the legacy build environment, centralize the publication schema and move the scoped tests to their owners. Broader resource-test migration remains optional maintenance. |

Each of the 321 configured tests passed on both native widths with the
two suites run sequentially. Both named private-desktop product targets
passed on both widths, with 15 Mario/shared routes and three Mine routes
per width. Both Windows self-tests and six-profile packaging passed. The
four legacy profiles retain the S26 source-compatible binaries and ISA
receipts. No new interactive legacy hardware or RDP qualification was
performed. The Q02 probe did not qualify real run16 rendering. The open
external prerequisite is recorded in TODO; the queue order is unchanged.

No ROM labels were in scope, promoted or transferred in S29.
Historical 1992/1992, retained local 1991/1992 nodes and 4260/4261 feasible
edges. These receipts do not extend the pending final whole-game
certification. S1-S29 are closed and the proposal is retained as history.
