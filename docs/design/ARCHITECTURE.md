# System Architecture

T44 corrective S7-S12 implements the shared-host capability split; S13 closes
its independent build and integration acceptance. The
[gap register](../history/M3-T44-library-readiness-correction.md) records
per-owner evidence and the final readiness decision. T45 adds the independent Mine rules/art and reviewed app/text adaptation; see [Mine](../../src/app-mine/README.md).

## Reusable library boundary

| Owner | Reusable mechanism | Application supplies |
| --- | --- | --- |
| lib/kvm | Bounded indexed pixels/bands/text, physical keys/pointer transitions, CP437 and standard colour conversion | Geometry, palettes, art, command meanings and borrowed storage |
| lib/win32 | Parent Console discovery, VT/indexed output, window/GDI, mouse/capture/cancel, deadline wait, PCM and files | Window procedure/loop, menu contents, Tab/exit/focus policy, render cadence, synthesis and save transaction |
| lib/dos16 | Keyboard/PIT/INT33, mode/font/cursor state, VGA registers/transfer, text attributes, PCM DMA/IRQ and files | Game tick, frame/PPU composition, cache allocation, pixel-mode selection, key/mouse meanings and sample generation |
| lib/win16 | USER/GDI retained bands or window text, physical events/menu dispatch, wake timer, PCM queue and files | View, dimensions/palette, menu IDs/flags, dirty updates/deadlines, bindings, sample size/count and save schema |

No library imports an app, NES resources or game state. Mario-specific paths
below this document are relative to `src/app-mario/kvm`; their sharing between
Mario's platforms does not make them reusable game-independent libraries.
In particular `io/audio_renderer`, `io/snapshot`, PPU, authored text and NES
palette/source-colour maps remain Mario-owned.

All physical events preserve signed coordinates and their coordinate space.
Capture/focus loss emits cancellation; apps interpret gestures and bindings.
Win32 apps keep their message/update loop. Win16 apps request a next wake and
set dirty; OS paint replays retained pixels/cells and never advances gameplay.
Mario's60Hz/focus/catch-up scheduler lives in its Win16 adapter, not the host.

KVM views carry dimensions, stride, capacity and a borrowed lifetime. Win16
retains copied bands within65520bytes per segment; it supports variable-size
graphics and window text. DOS text supports80x25/80x50; the Win32 Console
supports the same maximum80columns/selected rows and clips to the visible
host region. These are declared device profiles, not arbitrary terminal sizes.
Win32 VT can express the RGB values of the16 active text palette slots;
non-VT and DOS use16 hardware/Console colour indices through the same KVM
conversion. This does not imply64simultaneous text palette slots. Applications
choose palettes; no NES palette is in lib. Win16 text is inside its window;
real DOS-prompt handoff is not provided. Mario Win16 Tab switches its authored80x25scene and pixels in that same window.

Library builds do not consume ROM paths or link Mario. Small/large16-bit
objects and their CRTs are separate builds; borrowed far pixels, palettes and
PCM buffers retain explicit far qualifiers. Win16 segmented copies use far
CRT operations. Device PCM accepts samples only; all APU and audio timing
policy stays in app-mario. Missing physical mouse/audio is an explicit
capability result, not fabricated events or sound.

## Product Shape

MySMB is one native product with a portable translated program and separate host adapters. The primary development runtime is a native Win32 window, built for both 32-bit and 64-bit Windows. The core remains compatible with the later real-mode 16-bit DOS executable for a 25 MHz 486SX. It is not a general NES emulator and does not depend on `nnes` at runtime.

## Modules, Ownership, And Assembly

The physical Mario tree is `src/app-mario/`: `core` holds game logic and `kvm` holds app-specific IO, presentation and assembly. Remaining IO/module paths are relative to `kvm`. T43 S3 adds `src/lib/kvm` as the single owner of portable fixed-width types, standard colour and glyph algorithms, neutral cells/video contracts, and raw physical input/presentation requests. KVM contains no host API or application command meaning; Mario maps every received physical event in `src/app-mario/kvm/app/input_mapping`.

`core/` owns the original RAM container and all translated CPU/OAM/source-sound routines. `core/observation` owns source-decision receipts;`text/` owns authored scenes and receipt encoding. `test/app-mario/kvm/ppu/validate/` owns render/frame/page projections used only by tests and recorders. `assets/` owns generated, owner-local ROM derivatives. The test-only projection owner performs reference-execution comparison through local tools such as `nnes`. `src/lib/win32` owns reusable window, Console, raw-device-input and timing mechanics; `src/app-mario/kvm/platform/win32` retains the Mario composition root plus Mario-specific audio, focus and snapshot adapters. `src/lib/dos16` owns Set-1 physical decoding, keyboard IRQ lifetime, BIOS/PIT sampling, BIOS text-mode setup/restoration and indexed text cell output. Mario retains its scan-to-command mapping, VGA/PPU composition, sound synthesis and device assembly. Each target has its own small composition root.

`ppu/state` now owns the single addressed/visible PPU storage and immutable
CHR binding embedded in the game container. Core retains all original NMI
control/write decisions and its startup guard. The DMA primitive borrows CPU
RAM OAM and commits visible bytes at the existing call point;observation commit
follows as before. The independent ppu/frame compositor now borrows const PPU state and has no
game-container dependency. The read-only compositor is separate from CPU decisions and host devices.

The shared compositor can borrow63488bytes for two packed background
palette-slot surfaces and their2048-byte nametable snapshot. A second61440-byte
allocation selects byte-slot surfaces(total124928bytes),on both Windows widths
and DOS. DOS requires decoded CHR A and packed background B; failure exits
cleanly. Optional byte-background C failure retains AB. No final RAM-screen D
is allocated. The compositor alone owns
tile/attribute/resource invalidation and raw opacity;current palette and
scroll are applied when output is composed. Roots only allocate/bind storage.
DOS attempts this optional far allocation after mandatory initialization;
failure retains the original renderer. A synchronous begin/end view prepares
once for all row callbacks while source/workspace remain immutable. Full-frame
and standalone row calls still prepare independently. Cache state is derived,
not serialized or shared with original game writers.

A prepared view also records the globally visible OAM range once. It omits
only invisible prefixes/suffixes;the shared compositor retains descending
OAM order,interior-gap checks and original clipping/priority/opacity. Full
frames scan once without this extra preparation. Range metadata belongs to
the synchronous view,expires at end and is never serialized as game state.

## Product And Host Boundary

PPU rejects unchanged tile/attribute rows before refreshing dependent cache
tiles. One shared compositor exposes canonical master pixels and lossless
slot pixels with a normalized32-entry master-color table. Both products use
slot output;IO expands nibbles without a pair-table allocation. PPU retains
odd edges,masks,scroll and raw-opacity decisions. DOS binds its host-only
nibble accelerator;Windows uses the same portable service. Canonical callers
retain default palette expansion and the optional530-byte lookup cache.
The neutral IO decoder owns512immutable low/high nibble pair bytes and uses
pair copies on all targets. DOS accelerates colored spans with equivalent
GS/indexed loads in real mode;the bounded RAM-only span saves/restores FLAGS
and GS,keeping its temporary index state outside maskable IRQ execution.
Derived output tables are not serialized. Physical DAC state is invalidated
after mode/reset and refreshed before slot pixels;Windows maps the same table
to RGB. Devices inspect only neutral views.

The shared `io/` contract layer has no dependency on `core/`, `ppu/`, `text/`, `validate/` or `platform/`.
Composition roots connect decoded controller input and compositor output to
adapters. Video borrows the entire original indexed frame; audio snapshots
preserve every ordered write, including same-value retriggers. Game state
and output producers remain in `core/`; synthesis and device state remain
in adapters. Shared text presentation assembles authored cells;the early
Win32 console preview consumes them through the same neutral IO boundary.

`app/game_io` marshals the public game output at the composition boundary.
It copies decoded input and ordered audio,borrows compositor pixels,and never
reads original RAM,changes game state,or calls a device. Mario's Win32 audio adapter accepts its ordered audio frame and owns
synthesis state; the shared waveOut device accepts only PCM blocks.

DOS16 uses the same logical slot pixels through a synchronous neutral row
producer;Windows retains a full-frame view. Shared IO owns the stable64-color
master RGB lookup and bounded row scaling;each frame supplies its32-entry
slot-to-master table. VGA owns fixed
native256x240output without source-row loss. Chain4 exposes the complete
61440-byte VGA aperture;the4096-byte borrowed16row RAM source is composed
then copied to VGA,without a separate full-screen RAM surface, planar scratch
or resampling. The product does not select retained or direct-VGA composition. Hardware scan repetition gives
512x480scanout;physical LCD filling is a separate display qualification.
DAC programming and video memory. DOS devices own physical held-key decoding,
BIOS mode lifetime and PIT sampling. Only its composition root binds local
immutable program resources and allocates the shared compositor's exclusive row/text store.
The VGA packer retains portable C mapping and a DOS-private segment-once row
helpers with identical neutral source/output/capacity semantics. Shared IO
also prepares a bounded row-offset plan for one complete band;DOS executes
that plan in one segment-borrowing call. Portable execution and the existing
row interface remain available. Plans are synchronous stack scratch,not a
resident surface or original PPU state. The encoder restores
segment/index/frame registers,uses the existing band store,and has no game
state or allocation dependency. This is physical pixel layout,not a PPU writer.
The DOS mixed-band encoder writes each plane contiguously using bounded
32-input/10-output macro groups,two DWORD stores and one WORD store. It keeps
USE16 addressing,all64indices and the same portable IO plan;no image allocation
or game state is introduced by the physical store optimization.
The DOS root owns the capacity-backed exclusive row/text allocation (15532
bytes with dual-layout/palette metadata) and presenter choice.
Each16destination-row band requests at most10logical source rows/2560bytes
from the same const PPU compositor;all four VGA planes consume it before reuse.
Text uses the same store while active;every graphical band rebuilds on return.
The legacy full-frame initialization/hook layout remains supported. Neutral IO
declares the synchronous producer lifetime;devices never see PPU/game state. Snapshot transaction/recovery storage stays separate;VGA
devices accept neutral cells in default80x25or retained80x50mode. Mode changes retain keyboard/clock
state,and the same shared game scene is used by the Windows console preview.

Application requests are separate from both NES controller ports. Shared
`io/control` owns the sticky exit decision for Escape on all three targets;
adapters deliver a request and roots then close their devices. DOS buffers a
short press until decoded input consumes it;Win32 accepts window key messages
and window-close requests. No exit request changes original game state.

Game code may request neutral buttons, frame ticks, and command sinks. Windows and DOS adapters translate those contracts to host APIs. Text rendering consumes game object/state commands; it never infers semantics from a bitmap. The runtime contains no 6502 CPU, generic NES PPU, or generic NES APU emulator. Platform selection happens at CMake target boundaries; `core/` does not fork on platform macros.

Windows launch policy selects text when the direct parent owns an attachable
console. Shared Win32 acquisition retains an inherited parent attachment or
attaches to the detached parent once. A fresh console is allocated only
for an explicit text request. Other or unknown parents select graphics.
The console
subsystem makes interactive CMD wait for the same game process;non-shell
entry detaches its startup console before showing graphics. Shell text uses
a separate game screen buffer in the borrowed console. Tab/error/exit restore
the shell buffer,title,input mode and window placement before detaching;
the shell buffer retains its own font,palette,cursor and contents. Tab back
reattaches to the same parent,with one game instance and no helper process.
Escape/root close exits only the game. Closing a borrowed host window itself
is Windows' shared-console close,which can terminate its attached shell too;
the game never explicitly closes or terminates that shell. An owned console
close posts root exit and waits for cleanup. DOS starts graphically.

Windows keyboard state is owned by the event adapter:window key/system-key
messages and console key records feed one held-key/short-press state. The root
samples it at a logical tick;no global asynchronous keyboard query is needed.
Either Shift and simultaneous aliases keep independent physical states.
Window focus belongs to local focus/activation messages,not global foreground
HWND equality. Console key records establish device input,including Unicode
character-only records;internal focus records are optional loss/gain hints.
Loss,presenter changes and snapshot restore clear stale game keys. A valid
subsequent console down needs no gain record. Tab/P/O/Escape retain their shared
application-request owners. No original game routine handles host input.
The console owns explicit input/output device handles and requests key records,
not terminal escape-sequence input. Console outputs request8x16for25rows and
8x8for the retained50rows,with bounded settled
fit. Effective font/window changes are optional capabilities;no class-name
flag owns device policy. A usable visible host window alone enables activation
and optional restored geometry. Console output receives the neutral 16-slot
palette and indexed glyph cells through the Console API when RGB VT is
unavailable. A normal/visible host that accepts output VT receives authored RGB
SGR cells;the hidden no-window 2x4 carrier uses indexed fallback even when it
reports a VT mode bit. This is conservative output selection,not a
terminal-input query or a claim that every VT host supports RGB. The RGB stream
is bounded by the selected25/50-row frame. Session lifecycle,input records,
geometry and presentation are separate Win32 owners. Font and geometry support
are independent. Every device receives one optional selected80x25/80x50entry
size/view request only when it has a usable HWND;partial unsupported requests
restore prior geometry. Successful geometry is read back and retained for
borrowed-shell restoration. Non-window hosts are never forcibly resized per
frame;unsupported requests retain responsive viewport clipping.
Ready/defer/lost separates resize/partial writes from genuine device failure.
Borrowed shell fonts are explicitly restored. Full Terminal80x50and physical
glyph acceptance remain pending owner verification.

Shared IO declares selected one-cell CP437-compatible glyph IDs,with unchanged
ASCII letters/digits and three-byte cells. Authored scene owners choose borders
and silhouettes. Windows explicitly maps IDs to Unicode console cells;DOS
submits the same IDs to its BIOS font slots. Neither host chooses game artwork.

## Runtime Admission Boundary

ROM material enters only at an admitted local build/research boundary. The normal native product embeds only locally generated owner material and is not a tracked or distributed output.

Shared `io/snapshot` owns fixed bytes and integrity/resource checks. Product
roots keep no persistent frame/pause snapshot cache. Program-state bytes are
opaque;composition owns field binding and gameplay eligibility. The codec validates canonical numeric
records with integers only. Win32 audio adapters convert host double values
arithmetically;DOS need not link floating-point code to read the same format.
`io/snapshot_store` owns one transaction snapshot,streams a small header and
payload through complete-write/close-before-replace services,and logs failures
silently. Failed loads may dirty scratch but never publish it to live state.
P captures current running or paused gameplay only on request;O validates
before restoring. Synchronous I/O stops application ticks and rebases host
timing without changing source pause flags or clearing held keys on save.
Paused files restore their actual paused state. `app/game_snapshot` explicitly binds
all mutable game fields,preserves immutable resource pointers and decides
completed-running eligibility. Physical key delivery and executable-directory discovery belong to host
services; Mario maps P/O edges and roots commit validated game/audio candidates,
redraw and reset clock/input/device queues. No translated routine changes.
DOS marks host audio-renderer state absent in saves and restarts its integer synthesizer after a load.
The same format is read by all targets;DOS cannot promise atomic replacement
or PCM continuation through intervening DOS gameplay.

Snapshot schema2 preserves the original core/audio offsets and appends an
opaque presentation extension. Shared text presentation owns its
source-decision receipt encoding and validation;IO only checks the version,
length and integrity. New saves preserve producer/visible phases without
re-executing a selector. Schema1 remains readable with absent receipts and
therefore cannot promise immediate restored text. DOS allocates its transaction
workspace on the far heap;platform code owns memory lifetime,not receipt logic.

Windows initial client scale is expressed in96-DPI units and multiplied by
the actual window DPI,with matching non-client margins before first show.
Console health belongs to input/output devices;an optional host HWND/menu or
placement capability is not a device-validity requirement. Genuine handle or
presentation failure retains recovery;borrowed host placement is restored only
when successfully captured.

Windows graphical geometry scales the unchanged indexed frame to the full
client area. Native sizing constrains16:15client units,with non-client and
DPI margins;minimum,maximized,restored and programmatic sizes share that
device owner. Zero-sized clients skip drawing;no crop or letterbox owner.

Console geometry belongs to the Windows device. Settled Restore attempts its
selected buffer/view where an actual host window is available;fit requests
remain bounded by its layout's requested cell geometry. In-flight clipping or unsupported optional geometry defers drawing
without a presenter switch;genuine handle loss keeps recovery.
Borrowed shutdown restores the original shell view when a real window exists.
Terminal notification/message-only handles do not expose classic geometry;
Terminal output follows native visible dimensions without font/window resize
calls. The Console API receives the neutral 16-slot palette and indexed glyph
cells; unsupported palette mutation retains the adapter's nearest indexed
fallback.
Fresh owned console acquisition runs on a device-only thread bound to the root
desktop;the root continues pumping without a blocking join. Existing shell
attachment and release retain the established path. No game state or product
helper process belongs to that thread.

Text has an immutable core-state consumer dependency;core calls only its own
observation producer/commit API. App snapshot explicitly links text snapshot
encoding. Neither text scenes nor their codec are members of the core library.

## Platform component boundary

Shared PPU packed rows use io/palette_expand by default on every target;
expansion remains available without a pair-table allocation. Host callbacks
provide only equivalent acceleration;rejection retries the portable service
for the same span. Shared IO owns palette lookup,zero-span bulk fill and the
portable uniform-row planar shortcut. Windows binds a shared pair table;
DOS segment/ISA/VGA operations remain in dos16. No platform selects gameplay
or original PPU state semantics through this capability.

T44 S2 adds a Win16 composition root alongside dos16 and win32. The shared
USER/GDI host remains in src/lib/win16 and consumes neutral physical events and
synchronous canonical pixel bands. Mario owns input meanings and binds the
same core and PPU; Win16 Tab switches window graphics/text. Shared planar pixel layout is
io/planar_frame;it knows only neutral pixels,dimensions,capacity and an optional
synchronous row encoder. The DOS root supplies its private dos16/planar_row
encoder. Shared IO imports no host declaration or assembly. File/path services
are io/file with portable stdio;replacement and executable discovery stay in
the appropriate host,whose declarations are host-owned. The retired pixel
sampler is validate/text_frame and links only to tests. No compatibility copy
or forwarding directory remains at the old platform locations.

Win16 P/O controls are app-owned and use the existing snapshot codec, validation
and synchronous file store. src/lib/win16 owns module-path discovery, backup file
replacement and the MMSYSTEM waveform queue. Mario io/audio_renderer is the
single integer synthesizer for DOS16 and Win16; device drivers consume PCM
without inspecting original sound commands. Saving pauses dispatch only for
the file operation; loading restores game/APU state and reinitializes physical
synthesis phase, matching the existing DOS save contract.
