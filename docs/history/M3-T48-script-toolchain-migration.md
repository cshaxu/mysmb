# M3 T48 Script Cleanup And Migration

Audit all 30 tracked PowerShell and 120 tracked Python files at 5fc943cf.
Delete obsolete, duplicate and superseded scripts before selecting a
replacement language. Check current build/test entry points, callers,
imports and documented manual workflows before deciding a script is unused.
History-only references can establish ancestry but do not require a
replacement. A manual entry with a current purpose still has an owner.
Use native CMD for simple Windows command sequences and CMake for declarative
build orchestration, file operations and CTest checks. Reserve JavaScript
for structured processing where CMD and CMake would obscure the contract.
A different file extension calling the old interpreter does not count as
migration. Preserve meaningful assertions, caller exit codes, local-only
inputs, timeouts and the project-owned six-product entry. Record any host
API dependency that needs a native test helper or a specific runtime.

| S within T48 | Migration boundary |
| --- | --- |
| S1 | Baseline inventory, direct legacy compile entry and first CTest checks. |
| S2 | Audit references and delete confirmed obsolete scripts. |
| S3 | Retained legacy build and publication drivers, shared environment, profiles and receipts. |
| S4 | Retained host probes and operational test drivers, including native Win32 API joins. |
| S5 | Retained ROM/disassembly build-time generators and their synthetic fixtures. |
| S6 | Retained route and snapshot test cohorts, grouped by shared binary and process contracts. |
| S7 | Governance, audit ledgers, remaining diagnostic tooling and final dependency sweep. |

These are proposed work groups. Admit each by its exact paths and split
implementation only when needed for an independently verified owner.

## S1 admission

Migrate Build-OpenNt16Core to CMD, and the library dependency and Win32
exceptional audio-exit checks to CMake. Rebind current callers. Existing
historical receipts may retain historical command names. Zero ROM scope.
These three entries have active CMake callers. The owner confirmed deletion
first for the remaining baseline candidates. The global removal pass follows
before further migrations.

### S1 P1 closure

The three original scripts have active CMake callers. The native CMD
OpenNT compiler entry replaces the PowerShell wrapper and the existing
52-source check uses one ordered source list. Real OpenNT cl16 compiled
all 52 sources. The migrated entry isolates short PATH and scratch settings,
finds the colocated runtime headers, and uses the same two DOS definitions
as the product builder. The previous wrapper omitted the app DOS definition,
which prevented the final DOS root from compiling. Missing arguments and a
compiler rejection with a quoted input path return nonzero.

The library dependency and held Win32 audio-exit gates now run directly with
CMake script mode. Existing named tests passed on both widths. The dependency
gate rejected three separately authored negative fixtures. No game source
or native product changed, and no ROM scope or credit was added. Remaining
baseline files: 147. The next admission is the deletion-first review.

## S2 admission

Apply the owner's deletion-first direction to the 147 remaining scripts.
Check CMake and CTest, dependency imports, current docs, and unique manual
workflows. Remove ownerless superseded entries with an explicit disposition.
The initial candidate is the M1 title transfer wrapper, whose own receipt
states it does not compare equal checkpoints. The current title oracle and
bootstrap/demo checks remain assigned to their existing owners. The wider
candidate scan includes historical ROM test runners and manual diagnostics,
which require comparison with their documented successor before deletion.
No ROM node or edge credit.

### S2 retirement record

Removed `tools/Run-TitleOracle.ps1`. Its M1 transfer-only checkpoint and
reference output were expressly incomparable and the script had no tracked
caller. The local title oracle and bootstrap tests retain the current title
checks. Existing archived evidence is preserved.
Both current title checks passed on x86 and x64 after removal. No tracked
caller remains. There are 146 baseline PowerShell and Python files left
after the three S1 migrations and this first S2 deletion.

Removed `tools/Generate-RomMigrationInventory.ps1`. It recreates the
initial open checklist and overwrites the maintained conformance inventory
by default. Neither its DOT file nor its symbol-mention report has a
tracked consumer. Preserve the maintained inventory, graph extraction and
the node/task verifiers.

The reference scan classified build/CTest entry points and import/direct
call chains separately from standalone tools. Historical route verifiers
with unique byte, PC coverage, or cross-width assertions remain in scope
for migration. Examples are the area pointer routes and snapshot
continuation comparator. The synthetic DOS memory acceptance fixture
still tests both acceptance and rejection of the current loader's
memory contract. Retain the alternate DOS linker, hardware qualification
and private-desktop tools where the current ordinary build or CTest
suite lacks their contract. A bare historical reference or missing
registration did not determine disposal.

### S2 P2 closure

Two baseline-only scripts were retired across P1 and P2. The current
ledger, graph and title tests have no reference to either removed entry.
The two configured native suites passed 321 tests each. The individually
invoked DOS memory fixture also passed its 17 cases and idempotence check,
supporting retention of that manual fixture. Inventory remaining: 145
PowerShell/Python scripts (27 PowerShell and 118 Python). No native
product or ROM conformance change.

## S3 admission

Migrate the two retained Mario product/profile driver scripts to CMake
script mode. CMD cannot preserve structured ISA receipt validation and
the shared conditional build steps as directly. Direct legacy compiler,
binary validators and publication remain explicit downstream owners in
this increment. Verify argument handling and failure propagation before
an end-to-end product run. No ROM equivalence scope.

### S3 P1 closure

The two top-level Mario entry points now use CMake, with one legacy profile
invocation owner. The full build still configures, builds and tests both
native widths before constructing accelerated and 8086 legacy profiles
and publishing the complete set. The 8086-only entry shares the same ISA
scan and zero-candidate receipt checks. The optional ToolchainDirectory
supports the owner-local installed compiler while defaulting to tools/dos16.
The lower-level compiler, audit and publishing scripts retain their own
migration owners.

A local synthetic fixture exercised paths containing spaces, profile
sequence, child failure, and rejection of a nonzero ISA receipt. The actual
CMake top-level entry passed both 321-test suites, built all four legacy
profiles, and published six products. Both 8086 receipts reported zero
candidates. No game source or ROM conformance changed. Remaining baseline:
143 PowerShell/Python scripts.

## S4 admission

Continue the build and publication work group with the six-product
transaction. Evaluate CMake script mode for the lock, staging and rollback
and reuse the existing binder and package fixture while migrating that
owner. Inputs are the existing local artifacts and independent synthetic
headers. Production game code and ROM equivalence have zero scope. The
remaining legacy compiler migration and host work will have separate
admissions.

### S4 P1 closure

CMake script mode owns the six-product transaction, profile and receipt
validation, workspace lock, rollback and recovery record. Capture existing
files before the first mutation and atomically rename each staged file.
Reverse the successful mutations after a failure. As before, readers of
several files can see the intermediate series of replacements. The Win16 MZ
binder and the existing Windows lock test retain their separately scoped
migration work.

Both widths passed the package and hybrid fixtures, including invalid
headers and receipts, a non-directory destination, and a real Windows lock
on the last product followed by exact rollback. Actual local publication
preserved the prior SHA-256 of each of the six products. No game source or
ROM conformance changed. Remaining baseline: 142 PowerShell/Python scripts.

## S5 admission

Migrate the required MZ/NE binder and its independent synthetic fixtures.
CMD cannot address binary fields. CMake can read hex, but cannot reliably
write an arbitrary binary word including NUL in script mode; use native
Node buffers for the shared verification and repair contract. Update the
Mario and Mine build and publishing callers plus CTest. Validate old/new
receipts on the existing product pairs and preserve rejection behavior.
No ROM equivalence scope.

### S5 P1 closure

The MZ/NE binder and its owner fixtures now use Node buffers. The
publication script and both Win16 builders use the new entry. No npm
dependency is required. The four synthetic groups cover repair, resident
bounds, image/relocation/entry changes and malformed headers.

The existing accelerated and 8086 product pairs produced identical
old/new receipts and identical repaired bytes after an injected allocation
word error; verification rejected the unrepaired inputs. An actual Mario
accelerated Win16 LinkOnly run called the new binder and passed a second
verification. The existing Mine stub/hybrid pair also verified; no fresh
Mine link was performed. Both native package and binding tests passed.
No game source or ROM conformance changed. Remaining baseline: 140
PowerShell/Python scripts (24 PowerShell, 116 Python).

## S6 admission

Move the Mario Win16 legacy driver to CMake script mode. The script owns
ordered source inputs, compile modes, OMF library grouping and link
responses. Preserve both ISA targets, short compiler paths, numeric
bounds and binary binder integration. Use the existing local SDK, CRT,
compiler and owner ROM only for ignored build evidence. No ROM
equivalence scope.

### S6 P1 closure

Mario Win16 now uses a CMake legacy driver and common short-path compiler
and OMF grouping functions. The ordered compile flags, object names,
groups, linker response and DOS stub binder keep the previous contracts.
The full product driver invokes the new entry directly. DOS and Mine
legacy script owners remain separate migration work.

Actual OpenNT compile-only followed by link-only passed for the 286 and
8086 profiles using the existing local SDK and owner-local resources.
Both resulting hybrids matched the prior PowerShell-built EXEs byte for
byte, and the MZ binder accepted them. No game source or ROM conformance
changed. Remaining baseline: 139 PowerShell/Python scripts (23 PowerShell,
116 Python).

## S7 admission

Migrate the DOS16 OpenNT compile and link driver to CMake and rebind the
product, Ninja, LINK 3.65 and timing-preparation callers. Preserve source
and object order, optimized-render and ISA flags, CRT symbol checking,
compile-only artifacts and memory limits. Use existing owner-local tools
and resources exclusively below build. Compare both actual DOS products
against the prior driver. No ROM equivalence scope.

### S7 P1 closure

The Mario DOS16 OpenNT driver now uses CMake and the existing Win16 short
compiler and OMF functions. Ordering and unusual legacy object names remain
stable. Removed the superseded PowerShell helper. Rebound the primary and
Ninja builds, the alternate LINK 3.65 compile-stage caller and the benchmark
preparation tool.

Actual OpenNT accelerated and 8086 builds reproduced the prior EXEs byte
for byte. Compile-only produced the startup object, direct entry, final
group and response file without an EXE. Benchmark preparation succeeded.
The alternate LINK 3.65 guest stage was not rerun. Both 321-test native
suites passed. No game source or ROM conformance changed. Remaining baseline:
137 PowerShell/Python scripts (21 PowerShell and 116 Python).

## S8 admission

Migrate the Mine 16-bit builder to CMake using the existing legacy
compiler and MZ binding owners. Preserve the two-step default compile
and explicit LinkOnly behavior, small-model runtime, ordered response
files and local toolchain override. Verify actual DOS and Win16 output
and leave published products intact. Zero ROM scope.

### S8 P1 closure

Mine's 16-bit compile and explicit link modes now run through CMake,
with existing short-path compiler logic and the MZ binder. The actual
DOS and Win16 binaries matched binaries freshly linked using the old
PowerShell driver and repaired by the same binder. The invocation
documentation identifies the optional toolchain location. Both widths
passed Mine's three configured tests and the MZ binder test. No game
source or published product change. Remaining baseline: 136 scripts,
20 PowerShell and 116 Python.

## S9 admission

Consolidate the three reference build wrappers into one CMake project
with independent targets and an optional custom probe target. The local
MyNES source remains read-only and build products remain under build.
Verify ordinary target builds without loading ROMs or awarding any
reference-equivalence credit.

The local reference input is the MIT-licensed NXVM/MyNES revision
`e8106c056`, which retains the driver and common build graph required
by the existing probes. Export the required trees only under ignored
`build/` for compilation. The current sibling branch uses a different
driver layout. No sibling source is added to or published from MySMB.

### S9 P1 closure

One CMake project replaces the three overlapping PowerShell wrappers.
It retains each target name, the reference library graph and an optional
custom source/target. The recorder's 102 fixture includes now reach
their current mirrored test owners; only include paths changed.

Three default targets and one custom target linked successfully against
the private local MyNES export. The custom probe matched its default
equivalent byte for byte. All four rejected a missing-argument launch
with code 64 without loading ROMs. No snapshots, native product changes
or ROM conformance credit. Remaining baseline: 133 PowerShell/Python
scripts (17 PowerShell, 116 Python).

## S10 admission

Migrate the mandatory documentation gate to CMake script mode. Preserve
authority, packet and queue validation, tracked and unignored Markdown
checks, and both downstream ledger validators. Zero ROM scope.

### S10 P1 closure

CMake now owns the mandatory documentation gate. It validates the
repository authorities, active packet, queue and local paths, then
runs the existing node progress and task ledger validators.

The old and new gates both accepted the baseline and rejected five
controlled defects covering packet fields, missing queue links,
completed tasks in the queue, local paths and malformed text.
No Mario product code or ROM evidence changed. Remaining baseline:
132 scripts, 16 PowerShell and 116 Python.

## S11 admission

Migrate the node progress and admission gate to CMake script mode. Preserve
node inventory, named progress and census checks, admission JSON output
and delegation to the authoritative task ledger. Zero ROM scope.

### S11 P1 closure

CMake now validates node progress, inventory and census consistency,
admission forecasts and delegation to the task ledger. The mandatory
documentation gate and documented admission command call it directly.

Old and new output agreed for the real repository and a synthetic
mixed-status inventory with nonempty scope. Both rejected 16 controlled
defects in inventory, progress, census and forecast. No ROM or product
changes. Remaining baseline: 131 scripts, 15 PowerShell and 116 Python.

## S12 admission

Migrate the node task ledger to dependency-free JavaScript. The ledger
replays ownership events, checks structured forecasts and renders a stable
view from a large JSON file; use native JSON and set operations. Verify
both outputs and rejection cases against the previous tool. Zero ROM scope.

### S12 P1 closure

The node task ledger now uses dependency-free JavaScript with native
JSON, maps and sets. Both CMake gates call it. Generated Markdown agrees
with the previous renderer except for the executable invocation.

The old and new tools agreed on summary, admission, closure, accepted
transfer and S query results and rejected 17 negative cases. The
leaving and entering Markdown generators also rejected the other's
stale invocation. No ROM or product changes. Remaining baseline:
130 scripts, 15 PowerShell and 115 Python.

## S13 admission

Migrate the manual frame trace comparator using JavaScript buffer access.
Preserve both versioned headers, the containment limit, exact field offsets,
sample alignment, and JSON output. Validate on synthetic records only. Zero ROM scope.

### S13 P1 closure

The binary M2 frame comparator now uses JavaScript buffers and
keeps the comparison fields, RAM offset ranking, sample alignment,
JSON report and 600-sample bound. Current reproducer commands use
the new command-line options.

Three synthetic comparisons agreed with the prior PowerShell results,
including changes in every field, tied RAM offsets, and native offset
alignment. Both tools rejected nine malformed or invalid requests.
No original trace or ROM inputs, product changes, or conformance
credit. Remaining baseline: 129 scripts, 14 PowerShell and 115 Python.

## S14 admission

Consolidate the input, device lifecycle and native video probe builders
using the existing legacy CMake compiler owner. Keep individual probe
selection, the host and DOSBox linker boundaries, and the two video probes'
ordered object set. For build comparison use local installed OpenNT/CRT,
DOSBox, and previously generated owner-local model-matched dependencies
under build only. No third-party files or derived product bytes are
published. Zero ROM scope.

### S14 P1 closure

The three probe builders and member-list helper are consolidated in
`tools/Build-Dos16VideoInputProbe.cmake`. Select `-DProbe=Input`,
`-DProbe=Device` or `-DProbe=NativeVideo` and pass Compiler, Linker,
ProductDirectory, RuntimeDirectory and OutputDirectory via -D.
NativeVideo also takes DosBoxDirectory and a guest linker. The driver
rejects the build root itself and output outside it.

All three probes built with the installed OpenNT tools. Device and
NativeVideo executables matched the prior scripts byte for byte.
The old Input builder lacked the shared KVM include path, so the
corrected Input probe has a successful compile/link receipt only.
The NativeVideo guest run compared all 61,440 pixels with zero
mismatches on both output paths, switched twice, and restored mode 3.
No interactive input qualification, product change, or ROM conformance
credit. Remaining baseline: 125 scripts, 10 PowerShell and 115 Python.

## S15 admission

Migrate the OMF CRT consumer audit and MZ memory receipt to
JavaScript buffers. Port the existing synthetic MZ fixture and rebind
the product/cache probe and benchmark input owners. Existing local DOS
objects and link artifacts remain below build. ISA disassembly has
separate dependencies and remains a separate receiving S. Zero ROM scope.

### S15 P1 closure

JavaScript now owns the DOS MZ memory and OMF startup checks
and the existing synthetic memory fixture. Product, cache probe and
isolated benchmark preparation call the migrated owners.

The new fixture passed 19 cases and idempotence. Both versions agreed
on a real local linker map, the capped executable bytes, and existing
OMF objects. Eight synthetic OMF checks covered non-consumer records,
flagged symbols, and invalid or truncated records. Both 8086 and
accelerated synthetic DOS products built using the migrated checks.
The benchmark preparation selected the migrated validators. No real
product release or ROM credit. Remaining baseline: 122 scripts,
10 PowerShell and 112 Python.

## S16 admission

Migrate the DOS and Win16 8086 code inventory and owner test to
JavaScript while retaining the installed objdump and SHA-bound report
contract. Compare both real local executable profiles and neutral
fixtures without publishing binaries. Zero ROM scope.

### S16 P1 closure

The 8086 instruction auditor and four owned fixtures now use
JavaScript. The shared legacy product driver and the named CTest
call the migrated owners. GNU objdump remains the decoder.

Full reports matched the previous auditor on the existing 86c and
86w products, including 102,417 and 105,793 decoded instructions
respectively, proven data spans and zero candidates in both.
The migrated CTest passed on both x86 and x64. No binaries were
refreshed and no ROM conformance credit was added. Remaining
baseline: 120 scripts, 10 PowerShell and 110 Python.

## S17 admission

Migrate the standalone Sound Blaster audio-device probe to CMake.
Reuse the CMake legacy compiler owner and share the bounded DOSBox
LINK transport with the native VGA probe. Use only local installed
tools and private synthetic probe output. The separate SDL input
injection and snapshot scripts form a subsequent group. Zero ROM scope.

### S17 P1 closure

The standalone audio probe now builds and runs through
`tools/Invoke-DosBoxAudioProbe.cmake` with the same Compiler,
DosLinker, DosBoxDirectory, RuntimeDirectory and OutputDirectory inputs
as CMake -D arguments. The private DOSBox link transport is shared with
the native VGA probe. The audio run retains the installed SB16 settings.

The original and migrated audio executables matched byte for byte.
Both guest runs produced the BLASTER-DSP-DMA-IRQ receipt. The VGA
executable also matched after the helper extraction and all three
input/video compile/link paths passed. This qualifies the automated
device submission observed in DOSBox. No product or ROM conformance
change. Remaining baseline: 119 scripts, 9 PowerShell and 110 Python.

## S18 admission

Migrate the SDL diagnostic proxy build and bounded DOSBox I/O
and snapshot launchers to CMake. Keep existing guest checks and replay
schedule, share the common process transport, and verify with the installed
DOSBox 0.74-3 and MinGW x86 using test and owner-local product builds only.
Raw captures are private build files and confer no ROM equivalence. Zero ROM scope.

### S18 P1 closure

CMake now owns the SDL proxy build and the five DOSBox routes.
Invoke `tools/Invoke-DosBoxIoProbe.cmake` with -DCompiler,
-DDosBoxDirectory, -DProductPath, -DOutputDirectory and optional
-DRoute=Play,Text,Device,UnavailableVideo,Snapshot. Optional SeedPath
selects the text or snapshot route with a running save under build.

The 202 export entries matched byte for byte. DOSBox passed play,
device lifecycle, unavailable graphics, and text with and without a
running seed. The old and migrated snapshot tests with a long rightward
input both lost the player from the screenshot search region. A 1.2 s
press keeps the player visible and proves movement and restore. The
seeded fixture now checks the documented paused save bit, uses Enter
to resume the restored pause and checks that the paused pictures match.
Both cold and seeded snapshot validations passed. Invalid route, core,
seed and output options all failed as intended. No product code or ROM
credit. Remaining baseline: 116 scripts, 6 PowerShell and 110 Python.

## S19 admission

Migrate both legacy library probe builders to CMake. Preserve the
model-qualified memory and CRT contract, neutral fixtures, ordered
response generation and compile/link staging. Use actual private SDK
and compiler inputs with generated files below build. Zero ROM scope.

### S19 P1 closure

The DOS and Win16 neutral library builds now use the shared CMake
legacy compile owner. They preserve S/L memory models, ordered
response files, the DOS compile and link options, and the Win16
two-step build. The revised source-layout guide records both commands.

OpenNT compiled and linked both DOS and both Win16 variants against
their distinct model libraries. Both DOS probes ran in DOSBox, each
checking 16 cells and its far palette. The small probe measured 2-byte
default and 4-byte far pointers, the large probe 4 bytes for both.
The two Win16 products were checked as NE artifacts. Win3.x runtime
was outside this build migration's scope. No product change or ROM
credit. Remaining baseline: 114 scripts, 4 PowerShell and 110 Python.

## S20 admission

Migrate the alternate DOS LINK 3.65 driver and physical qualification
packager to CMake. Use the existing local OpenNT compiler, installed
DOSBox and the owner ROM in the approved local input directory. Keep
OMF and DOSLink output private below build. Use neutral input for
package format comparisons, without claiming physical qualification. Zero ROM scope.

### S20 P1 closure

The alternate LINK driver now uses CMake and the shared DOSBox
guest LINK owner. The OMF preparation tool reads module headers to
support relative names emitted by the migrated compiler entry and
rejects staging outside its private build input directory. It preserved
12 library groups, 187 members and both direct objects. The migrated
and previous frontends produced identical MZ executables with the
corrected common OMF helper and installed LINK 3.65.

`tools/Build-DosLink365.cmake` accepts the prior named inputs as -D
arguments. `tools/Prepare-DosQualification.cmake` accepts Executable,
Map and OutputDirectory. On a synthetic build all four qualification
outputs matched byte for byte and a non-MZ input was rejected. No
physical testing, ROM credit or product publication. Remaining
baseline: 112 scripts, 2 PowerShell and 110 Python.

## S21 admission

Migrate the last PowerShell cache build and run drivers to CMake.
Preserve the allocator, factorial and slot-copy profiles, legacy
compile/link ordering, owner configuration and host verification joins.
Use existing local product dependencies and installed tools, with all
generated probes and outputs below build. Zero ROM scope.

### S21 P1 closure

The last two tracked PowerShell scripts were replaced by CMake.
The three Ninja target consumers and private 8086 timing preparation
now invoke the new drivers directly. A bounded Node buffer write
retains the exact DOS COM fixture for the 64 KiB pressure test.

OpenNT compiled/linked allocation, factorial, slot-copy and timed
8086 probes. DOSBox passed seven allocation cases, the 64 KiB
pressure case and the 36 valid/9 invalid slot-copy cases. One AB/ABC
pair produced 32 matching RAM/palette/pixel records with the
unchanged DOSBox configuration. The two cache CTests passed on both
widths. No production EXE refresh or ROM credit. Remaining baseline:
110 scripts, zero PowerShell and 110 Python.

## S22 admission

Migrate the production ROM and title data generation entry points
and their synthetic tests to CMake. Move remaining research Python
consumers to a minimal shared NROM reader pending their own migration.
The owner-supplied ROM remains a nonredistributable, private build
input. Compare neutral fixtures and local generated output only. Zero ROM scope.

### S22 P1 closure

One CMake script now generates the ROM and title resources in
native and legacy builds. One parameterized synthetic test runs as the
two existing CTests. Remaining Python research consumers share the small
`smb_nrom.py` reader until their own migration.

All five resource files matched the previous generators byte for byte.
The x86/x64 Ninja resource targets and both seven-test tooling cohorts
passed. DOS and Win16 rebuilt with the original local ROM, producing
matching resources and matching EXEs. Invalid length, signature, bank
count and mapper were rejected without output. No native publication or
ROM conformance credit. Remaining original baseline: 106 scripts,
all Python. There are 107 tracked Python scripts including the
transitional reader.

## S23 admission

Remove the historical reset-to-C bootstrap prototype, the compile-only
target with no consumer, and its self-test. The native reset owner
and boot/NMI and title fixtures provide current checks. The independent
title demo ASM-vs-C table check has a separate evidence obligation and
is retained for migration. Zero ROM scope.

### S23 P1 closure

Removed the obsolete M1 standalone reset generator, the unconsumed
generated OBJECT library, and the fixture that only tested the
prototype output. The startup route uses the shared native reset
implementation in core/boot.c. No live target referenced the two
generated files, object library or old generator. The independent
ASM-vs-C title demo table check retains unique evidence and is kept
for migration.

The boot/NMI boundary and title demo smoke tests both built and passed
on x86 and x64, with the deleted probe absent from the graph. No
product or ROM credit. Remaining original baseline: 104 Python
scripts, plus one transitional reader.

## S24 admission

Migrate the Mario source boundary gate and exact-scope CTest
wrapper to CMake. Retain the existing test name, every source check
and the scope verification before compile and execution. Exercise
the live project and controlled negative inputs. Zero ROM scope.

### S24 P1 closure

The registered Mario platform gate and exact-scope CTest runner now
use CMake. Run `tools/Run-ScopedTests.cmake` with -DBuildTree,
-DOutputDirectory and -DTests as a semicolon-separated list. Optional
Targets, Jobs and Timeout retain the previously admitted bounds.
Historical evidence names the original script used at the time.
Elapsed times now report whole seconds.

The platform gate rejected all 11 controlled defects rejected by
the previous gate. The new runner found the same exact tests and
native target as the old tool at x64, and the selection passed at
both x86 and x64. Five invalid scope/budget requests stopped before
CTest. No EXE publication or ROM credit. Remaining original baseline:
102 Python files, plus one transitional reader.

## S25 admission

Consolidate play, text, snapshot and the earlier independent cold-input
receipts in a JavaScript command with shared BMP and snapshot parsing.
Use local S18 receipts and generated neutral inputs for parity and
rejection tests. Captures remain below build and are never published.
Cold-input observation is distinct from pause or load equivalence. Zero ROM scope.

### S25 P1 closure

One Node.js DOSBox receipt command replaces the four Python
entry points. It shares bounded bitmap and snapshot validation,
preserves each receipt schema, and is invoked directly by the
CMake probe. The CRC service requires Node.js 22.2 or newer.

Six previous positive cases matched exactly, including both snapshot
variants and a synthetic historical cold-input frame. Both versions
rejected a seeded cold-input claim, truncation, bad CRC, an unstable
pause and an exceeded capture budget. A fresh DOSBox run passed the
text route through the new CMake-to-Node call. No product change or
ROM credit. Remaining baseline: 98 Python files and one transitional
reader.

## S26 admission

Migrate the DOS slot-copy runner and private 8086 diagnostic setup
to CMake. Reuse the existing DOSBox transport and test target, and
retain the timing fixture and independent build inputs. Evidence
uses local installed tools and privately generated synthetic outputs.
Physical DOS measurements and timing conclusions remain separate. Zero ROM scope.

### S26 P1 closure

Migrated the DOS slot-copy launcher and 8086 timing fixture
preparation to CMake. `tools/Prepare-Dos16I86Benchmark.cmake` takes
-DOutputDirectory, preserves the original timing hooks, and stages
only the files consumed by the private candidate build. The slot-copy
entry retains its exact result and optional historical rejection gate.

The generated probe and build scripts matched the old staged outputs
after normalizing the output path. The isolated 8086 candidate and
timed probe built. Direct execution and the named Ninja integration
passed all 36 valid, nine invalid and one optional-source cases. The
historical rejection mode correctly rejects a successful modern probe;
no obsolete executable was run. DOSBox configuration was unchanged.
No product change or ROM credit. Remaining original baseline: 96
Python scripts plus one transitional reader.

## S27 admission

Migrate the DOS cache allocation receipts and neutral parser fixture
to JavaScript. Preserve the selected AB/C tier, allocator accounting,
MCB census and separate pressure contract. Rebind the actual Ninja
integration and compare both receipt modes. Zero ROM scope.

### S27 P1 closure

The cache allocation verifier and its owner test now use JavaScript.
Both the natural mode and the 64 KiB pressure mode emitted the same
structured reports as the original tool on existing DOSBox output.

The neutral fixture covers tier/accounting contradictions and both
valid optional-C outcomes under pressure. The named CTest passed on
both widths. The standard Ninja target also compiled/linked the probe,
ran DOSBox with the supplied unchanged configuration, and passed the
new verifier on all seven allocation cases. No product or ROM credit.
Remaining original baseline: 94 Python scripts and one transitional
reader.

## S28 admission

Migrate the DOS cache timing matrix and owner tests to JavaScript.
Retain all six profile routes, the three-repeat qualification contract,
signed paired statistics and byte-for-byte output comparison. Verify
through neutral fixtures, prior receipts and a live AB/ABC pair. Zero ROM scope.

### S28 P1 closure

The DOS cache timing matrix and registered test now use JavaScript.
Separate preparation, composition and publication measures, paired
margins and the six-profile final completeness check are retained.
The tool rejects duplicate profile requests.

Existing timing and margin values matched the original calculations
within 1e-13 ms and the generated Markdown matched exactly. A live
AB/ABC DOSBox pair produced 32 byte-identical output records. The
18-run finalization and its mismatch paths passed a neutral synthetic
fixture, and the CTest passed on x86 and x64. No full 18-run performance
claim, product change or ROM credit. Remaining original baseline:
92 Python scripts plus one transitional reader.

## S29 admission

Migrate the OMF stage used by DOS LINK 3.65 to JavaScript buffers.
Compare manifest, group ordering, all patched objects and the resulting
linked executable with the prior stage on private inputs. Test malformed
records and invalid workspace paths before any stage replacement. Zero ROM scope.

### S29 P1 closure

The alternate LINK CMake driver now calls the JavaScript OMF
stage. It retains librarian member order, original CODE coalescing,
checksums and manifest fields. Input and record validation complete
before the private staging directory is replaced.

The old and new stages produced identical content for 190 binary files
and the same manifest. Five invalid input/workspace controls were
rejected with the old stage preserved. The actual DOSBox LINK 3.65
path produced the same MZ as S20. No release or ROM credit. Remaining
original baseline: 91 Python scripts plus one transitional reader.

## S30 admission

Migrate the executable footprint inspection and snapshot continuation
comparison tools to JavaScript buffers. Preserve current local receipts,
PE loader comparison and bounded numeric audio differences. Verify
existing private data and controlled invalid inputs. Zero ROM scope.

### S30 P1 closure

Executable footprint and snapshot continuation diagnostics now
use JavaScript buffers. The footprint receipt retains the PE loader
sections and DOS MZ/map accounting. The continuation comparator
retains exact stream bytes, exact integer audio and the previous
numeric tolerance for host floating states.

Six PE/MZ cases matched the prior receipts, including a PE overlay
and a DOS map. A PE entry address change was rejected. The 240-frame
cross-width continuation and six numeric metrics matched exactly.
Separate PCM, integer-state and numeric-field corruptions were
rejected by both tools. No product change or ROM credit. Remaining
original baseline: 89 Python scripts plus one transitional reader.

## S31 admission

Migrate the manual enemy graphics and title demo table checkers,
keeping the two independent comparison contracts. Fix obsolete source
paths and preserve a reproducible command taking the already-admitted
local inputs. The reviewed historical listing is currently absent. Use
invented local fixtures and do not award new ROM credits. Zero ROM scope.

### S31 P1 closure

One manual JavaScript entry replaces the two table checks.
Run `node tools/Verify-MarioTableBindings.js --mode title --listing
<local-listing>` or choose enemy and add --rom. The title route points
to the current C owner. The graphics comparator now checks the
current named graphics span and both existing read-through tables.
The previous tool incorrectly appended four offset bytes to a
graphics table that had already been narrowed to its named span.

Synthetic inputs proved valid and invalid table and uniqueness checks.
An independent comparison of all five C tables to the established
owner-ROM PRG addresses matched. The historical assembly listing was
unavailable, so a three-way comparison using that listing was not
rerun. No product change or conformance promotion. Remaining original
baseline: 87 Python scripts plus one transitional reader.

## S32 admission

Migrate the local listing indexer and its synthetic test to JavaScript.
Preserve the symbol report and its partial diagnostic outputs. Keep a
small bridge for the two Python callers until their tools are migrated.
Use neutral fixtures since the historical reviewed listing is absent. Zero ROM scope.

### S32 P1 closure

The local assembly symbol generator, CMake target and synthetic
tests now use JavaScript. The two remaining Python consumers use a
short JSON bridge, with the index rules owned solely by the new tool.

Both complete and partial diagnostic symbol files matched the old
generator byte for byte on synthetic ROM/listing inputs. Both host
widths ran the actual Ninja symbol target and passed index and enemy
binding unit tests. The historical reviewed listing remains unavailable.
No product change or ROM credit. Remaining original baseline: 85
Python scripts, plus the transitional NROM reader and index bridge.

## S33 admission

Migrate the manual enemy stream binding audit and its owned
synthetic tests. Reuse the new listing indexer and its iNES reader,
retain the sole Python area-scene caller through a bounded adapter,
and compare the complete synthetic binding receipt. Zero ROM scope.

### S33 P1 closure

The enemy stream binding auditor uses the shared JavaScript
listing index and NROM read. Its original test name runs the three
JavaScript test groups. The Python listing bridge and literal checker
remain for the single area-scene caller.

All 34 stream receipts, pointer bindings and the synthetic shared
terminator matched the previous tool. All 14 original rejection
cases are retained. Both host widths passed the registered test.
No original listing route was replayed, no product changes or ROM
credit. Remaining original baseline: 83 Python scripts plus two
temporary helpers.

## S34 admission

Migrate five area route comparators as one JavaScript command with
common trace, RAM and recorder counter handling. Remove the Python
listing bridge after its last consumer moves. Keep the old frame-reader
service for out-of-scope block and area callers through a minimal
helper. Validate invented traces and malformed controls; original
scene listing and trace packages are unavailable. Zero ROM scope.

### S34 P1 closure

One JavaScript entry now verifies the castle column, staircase,
pipe, parser boundary and scene routes. Use
`node test/app-mario/core/area/verify_area_routes.js <mode> <build-directory>`
with modes castle-column, stairs, pipe, boundary and scene. Scene
also takes --rom, --asm and optional --family. The listing bridge
was removed. The remaining Python consumers use the small shared
two-frame reader until their respective migrations.

All five structured reports matched the old tools on generated
packages. Both implementations rejected a shortened frame in each
mode. All eight remaining frame-reader callers passed an import
and --help check, including four previously outside the area path.
Original recorder packages were unavailable. No product change or
ROM credit. Remaining original baseline: 78 Python scripts plus
two temporary helpers.

## S35 admission

Migrate the remaining four shared-reader area scripts. Reuse the
area frame, hit and RAM comparison services in related owners.
Keep trace predicates and original per-case summaries intact. Use
local neutral fixtures to preserve the former test contracts. Zero ROM scope.

### S35 P1 closure

One shared area recorder reader now serves both JavaScript commands.
Area helper, pointer/header, hole/UnderPart and item-block verifiers
are available through `node test/app-mario/core/area/verify_area_detail_routes.js`
with `helper`, `pointer`, `hole` and `item` respectively. Provide the
recorder directory and, for `pointer`, the ROM path.

The four Python predecessors and successors agreed on 331 structured
receipt entries using generated recorder packages and a synthetic iNES
pointer table. Both rejected truncated records, missing entry witnesses,
and mutations in compared RAM. The historical replay packages were not
available for this check. x64 passed all 288 CTests. On x86 the other 287 passed and packaging passed in isolation after contending with x64 for the publication lock. No product code, binaries, or ROM conformance
credit changed. Remaining baseline: 74 Python scripts.

## S36 admission

Migrate block address, row/column, jumpspring creation and cannon parser
checks, then retire the Python two-frame reader. Reuse the JavaScript reader.
Compare all reports and scoped negative cases using neutral frames. Zero ROM scope.

### S36 P1 closure

The shared JavaScript frame reader now serves block addresses, block
rows and columns, jumpspring creation and cannon parser checks. Use
`node test/app-mario/core/area/verify_area_object_routes.js` with
`block-address`, `row-column`, `jumpspring` or `cannon` and the recorder
directory. The last four Python consumers and transitional reader are gone.

All 166 receipt entries from neutral synthetic frames matched the Python
predecessors. Both versions rejected each of 12 test mutations (truncated
frames, scoped RAM mismatches, and missing original entry witnesses).
Original replay packages were unavailable. These tools are standalone
verifiers outside CTest and no configured test command changed.
No product or ROM conformance change. Remaining baseline: 70 Python scripts.

## S37 admission

Restore three standalone cross-chain matrix runners. Share the frame reader
and native process/diff loop. Rebind the scene tool to its current owner.
Keep the report schemas, input fingerprints and size limits. Zero ROM scope.

### S37 P1 closure

One matrix runner replaces the area, dispatcher and player cross-chain
orchestrators. Use `node test/app-mario/core/verify_cross_chain_regression.js`
with mode `area`, `dispatch` or `player`. The area scene subprocess calls
the current verifier. Historical links to the three runners now resolve.
The runner retains native-width identity, recorded deltas, evidence limits,
reference fingerprints and the scope exclusions of each former script.

Original and migrated orchestration produced identical reports for
13 dispatch, 24 player, 36 area-scene and 71 area-pointer fixture
routes. The area baseline used the restored scene tool link. Synthetic
child programs emitted neutral records; reported differences were nonzero
in the dispatch/player checks. Both width matrices propagated child
failures and the player matrix rejected missing join coverage. This
checks the shell integration and reports without claiming the original
game ran. No configured test command or product changed. Remaining
baseline: 67 Python scripts.

## S38 admission

Consolidate the name-table initialization, joypad and VRAM packet comparers.
Reuse the versioned frame reader. Preserve each scenario-specific byte scope,
required ROM hit list, debounce branch coverage and native-width equality. Zero ROM scope.

### S38 P1 closure

The three bounded NMI comparisons now use
`node test/app-mario/core/verify_nmi_frame_routes.js` with `init-tables`,
`joypad` or `vram`, followed by the former positional trace and PC inputs.
The shared versioned reader verifies length and record type. The three
scoped checks retain the table/attribute and Buffer1 reset checks,
joypad and PPU scalars with both debounce outcomes, and the original packet
bytes plus native CIRAM witnesses and full native-width equality.

The three synthetic invocations produced the same success reports as
Python. Both tools rejected 17 mutations of trace lengths, comparison
fields, PC coverage and branch outcomes and returned 64 for invalid
argument counts. No active caller referenced these scripts by path.
No product, configured test or ROM credit changed. Remaining baseline:
64 Python scripts.

## S39 admission

Migrate five single-frame engine verifiers and share the two-width RAM/output
comparison, hit ledger and branch recorder parsing. Preserve each verifier
threshold, vector binding and state witness. Zero ROM scope.

### S39 P1 closure

One engine matrix command replaces the five single-frame Python
comparers. Run `node test/app-mario/core/verify_engine_frame_routes.js`
with `environment`, `slots`, `tail`, `warp` or `cannon` followed by
the recorder directory, and the ROM path for warp and cannon.
The common loop retains the 1,782 persistent-byte comparison and full
output comparison. Native-width identity retains the former route scope.
The modes still check their own branch, call count, ROM vector, table and
RAM witnesses, and the former engine-tail reader has no live consumers.

Old and new reports matched across 64 synthetic cases. Both tools rejected
22 mutations spanning frame headers, persistent RAM, recorded output, missing
PC hits, incomplete branch outcomes and synthetic ROM bytes. Historical
replay packages were unavailable. No product or configured test command
changed. Remaining baseline: 59 Python scripts.

## S40 admission

Migrate the symbolic listing layout and its configured test. Reuse one
6502 mnemonic and mode table across JavaScript tools. Retain a transitional
Python layout only while the two downstream reports still use it. Zero ROM scope.

### S40 P1 closure

The symbolic listing layout and its CTest now use JavaScript and
share the 6502 opcode metadata with the prior ROM-backed index. The
strict index still reads instruction lengths from the ROM. The symbolic
layout resolves labels, constants and operands without using the ROM.
The original Python layout remains under a transitional name for its
two still-live report callers and will be removed with those ports.

The layout's complete structured output agreed for 153 synthetic
instruction entries plus constants, labels, data spans and unknown
directives. Six focused configured tests passed after reconfiguration.
No original listing was needed for these neutral fixtures. No product
code or ROM conformance credit changed. Remaining baseline: 57 Python
scripts plus two transitional Python helpers.

## S41 admission

Migrate the direct-ROM analyzer to the shared 6502 metadata and ROM reader.
Check CFG, optional local claims and report parity, then retire the test-only
Python workspace helper. Keep the old analyzer module until both reports port. Zero ROM scope.

### S41 P1 closure

The direct-ROM static analyzer and its CTest now use JavaScript.
The existing NROM loader and shared metadata supply the input and decoder.
The old analyzer is retained under a transitional name for the two pending
report migrations. The Python temporary-directory utility has no other
consumers and was removed.

Report rows agreed on two neutral fixtures (37 with ROM alone and 38
with listing claims) and on 244 rows with the local owner-supplied ROM,
without a source listing. No input or generated report was staged. A
synthetic test also confirms an invalid dispatch target remains a frontier
rather than causing endless refinement. Six focused configured checks passed.
No ROM conformance credit or product change. Remaining baseline: 54 Python
scripts and three transitional Python modules.

## S42 admission

Migrate opcode signature reconciliation and the complete PRG ledger.
Reuse the JavaScript listing layout and static analyzer. Validate report
parity and remove the three transitional Python helpers. Zero ROM scope.

### S42 P1 closure

Use `node tools/smb_prg_reports.js reconcile` or `complete` with
`--rom`, `--listing` and `--output` for the two former Python reports.
The reports reuse the static and symbolic analyzers and keep signature
uniqueness, revision span accounting and unresolved bytes visible.
Both CTests now use Node. The transitional layout, static analyzer and
NROM Python modules have no consumers and are removed.

The synthetic input includes a unique displaced signature and three
reconciled code additions. The old and new commands agreed on all
9 reconciliation and 24 complete-ledger rows after line ending normalization.
Six related configured tests passed. No original listing was available
for this comparison. No game code, assets or ROM conformance credit changed.
Remaining baseline and tracked Python scripts: 50.

## S43 admission

Migrate the two screen task checkers and the GameRoutines entry verifier.
Reuse fixed-frame I/O and compare neutral traces across normal and negative
scenarios with the same original boundaries and output. Zero ROM scope.

### S43 P1 closure

The palette, Time Up and GameRoutines frame tools now share
`node test/app-mario/core/verify_screen_entry_routes.js` with mode
`palette`, `timeup` or `entry`. The former mode-specific arguments
and RAM exclusions remain. Evidence links point to the new entry point.

Old and new checks agreed on five palette selectors, two Time Up
routes, four entry routes and both 600-frame runs. All inputs were
neutral synthetic data. Both rejected 12 mutations, including output
and width differences and a wrong vector. No current-equivalence
classifications, configured tests or product artifacts changed.
Remaining baseline: 47 Python scripts.

## S44 admission

Migrate five block verifiers. Share opcode decoding, snapshot identity, branch
counts and native process capture, keeping precise child or scratch failure
semantics and diagnostic reports. Use private synthetic snapshots and probes. Zero ROM scope.

### S44 P1 closure

Five block snapshot scripts use `verify_block_snapshots.js` with mode
`head`, `bump`, `chunks`, `lifetime` or `replacement`, followed by the
same private directory and ROM arguments. Snapshot identity, admitted
labels, original branch counters and native process status share one
reader. Child and scratch/output differences remain explicit. Historic
reproduction commands now use the new entry point.

Both implementations agreed for 212 synthetic input cases, including
native probes that emitted nonzero drawing, VRAM and scratch differences.
Five injected caller failures were rejected. A synthetic lifetime branch
also checks the source-unconditional BCS. The fixtures exercise the
tool contracts and do not replace the old game recordings.
No product, configured test or ROM conformance credit changed.
Remaining baseline: 42 Python scripts.

## S45 admission

Migrate fireball dispatch and core, bubble and timer verification using
the shared snapshot reader and native process checker. Preserve scoped
original evidence and distinguish caller, actual and child results. Zero ROM scope.

### S45 P1 closure

Fireball dispatch, fireball core, bubble and timer verifiers now use
`node test/app-mario/core/fireball/verify_actor_timer_snapshots.js`
with modes `dispatch`, `core`, `bubble` and `timer`, using the same
directory and ROM arguments. The shared reader checks observed file
identity, admitted symbol scope and branch witnesses. Native failures
stay visible in the reports. Bubble still requires actual checks to
succeed and keeps its entry/slot, RNG and evidence-size constraints.

The four synthetic fixture suites exercised 110 routes, with a two-outcome
branch in each suite and actual-check failures in the three caller suites.
All JSON reports matched and four inconsistent recorder snapshots were
rejected. This verifies migrated tools without historical replay input.
No product, configured test or ROM conformance credit changed.
Remaining baseline: 38 Python scripts.

## S46 admission

Migrate control, transition, modes and end-level traces. Reuse the snapshot
owner and native compare harness. Retain exact branch counts, source table
threshold checks and the original boundaries of child substitution. Zero ROM scope.

### S46 P1 closure

Control, transition, modes and end-level share
`node test/app-mario/core/player/verify_player_state_snapshots.js` with
those mode names and the same build-directory and ROM arguments.
The common verifier retains the exact branch counts and per-width
caller and actual results. End level still skips the inline data table
when decoding and checks all sixteen hidden 1-Up threshold inputs.

All 129 synthetic cases agreed on reports with actual failures retained.
Four corrupt observed snapshots were rejected by both tools. The
fixtures cover the migrated verifier contract; the historical game
recordings were unavailable. No configured test, product or ROM credit
changed. Remaining baseline: 34 Python scripts.

## S47 admission

Migrate the four tools sharing the movement record family. Preserve original
ROM table binding, impossible branch fallthrough, width identity, climbing
side witnesses and precise caller versus entry/return semantics. Zero ROM scope.

### S47 P1 closure

The four movement snapshot verifiers now run through
`node test/app-mario/core/player/verify_player_motion_snapshots.js`
with `movement`, `climbing`, `physics` or `animation-friction`, then
the same directory and ROM arguments. The verifier keeps ROM vector and
table checks, signed slide witnesses, exact native-width diagnostics,
and both source-constrained fallthrough exclusions.

The old and new reports and output messages matched on all 246 synthetic
cases. Four inconsistent observed snapshots were rejected by both tools.
The physics and friction fixtures exercised the one-way branch predicates,
and climbing exercised all four side indices. Historical game traces
were unavailable. No executable or ROM credit changed. Remaining
baseline: 30 Python scripts.

## S48 admission

Migrate horizontal, vertical and gravity record checks. Retain return-A,
gate and child witnesses, original control-transfer proofs, residual
entry exclusions, and all actual failures in the reports. Zero ROM scope.

### S48 P1 closure

Use `node test/app-mario/core/world/verify_world_snapshots.js` with
`horizontal`, `vertical` or `gravity`, followed by the former arguments.
The three verifiers still prove signed return A and jumpspring gates,
resolve encoded vertical transitions, preserve actual failures, and
distinguish natural gravity execution from the static residual proof.

Both versions agreed across 192 synthetic input snapshots, including
the prior vertical cohort used by gravity. All three rejected a shortened
record and the vertical report retained nonzero diagnostics. The supplied
listing for this test was synthetic. No configured test, product or ROM
credit changed. Remaining baseline: 27 Python scripts.

## S49 admission

Use CMake as the CTest entry and serialize synthetic packaging tests across
build trees. Node writes binary fixtures containing NULs; a native Windows
test helper holds the actual file-share restriction through rollback.
Retain all success and rejection cases and the production publisher. Zero ROM scope.

### S49 P1 closure

The six-product packaging CTest is now coordinated by CMake. Node
constructs synthetic headers and receipt files and drives the positive and
negative cases. A test-only Windows helper holds a real sharing restriction
through the production packager invocation. The test verifies that an
attempt to replace the sixth artifact rolls back all previous replacements.
A test lock coordinates independent CTest build trees so they do not
compete with each other for the publisher lock.

The x86 and x64 test-only helpers built with the existing toolchain and
both packaging suites passed when launched together. The production
packager and product outputs were not changed. Remaining baseline:
26 Python scripts.

## S50 admission

Migrate the Win16 compiler, linker and private DOSBox orchestration to CMake. Preserve receipt checks and immutable owner inputs. Verify with neutral subprocess probes and retain genuine host qualification prerequisites. Zero ROM scope.

### S50 P1 closure

The optional Win16 product integration target now uses a CMake script.
It stages the private Windows directory, invokes the compiler and linker,
runs the private DOSBox configuration, and keeps the same product hash
and runtime stage receipt. The persistent DOSBox config remains unchanged.

Native synthetic subprocesses exercised a successful receipt, compile and
link command arguments, private INI changes, and rejection of blank video,
guest timeout and a missing product. Three configured Win16 tests passed.
No ready installed Win3.1 tree was configured locally, so this does not
claim a new actual Win3.1 startup or Tab acceptance run. No game code or
product changed. Remaining baseline: 25 Python scripts.

## S51 admission

Consolidate audit metadata validators with Node for maps, sets, hashes and
large JSON. Preserve locked denominators and all exact, source, evidence,
coverage, handoff and final-certification requirements. Zero ROM scope.

### S51 P1 closure

The audit ledger and registry now run through `node tools/VerifyM2Audit.js`
with `ledger` or `registry`. The registry still invokes the fixed-universe
validator when it carries a ledger link. Source hashes, scope identifiers,
evidence fields, coverage and the certificate boundary remain assertions.

The current tracked input is rejected by both old and new tools at the
already-stale CMakeLists.txt fingerprint. In a build-local copy with
matching source fingerprints, both full metadata reports agreed. A wrong
schema, wrong denominator and unsupported complete claim were rejected.
No tracked evidence fingerprint, disposition or ROM credit was refreshed.
Remaining baseline: 23 Python scripts.

## S52 admission

Migrate source graph and access extraction plus the baseline registry writer
with a single inventory reader. Preserve ordering, cohort ownership and
access/control distinctions. Test with neutral invented ASM only. Zero ROM scope.

### S52 P1 closure

Source control graph, data-access extraction and registry baseline creation
now share `node tools/m2_source_audit.js` modes `graph`, `access` and
`baseline`. They keep the former named options. Labels, assembly line
numbers, vector/call/return ownership, dispatch selectors and metadata
classifications remain separate from executable material.

Both implementations agreed on 12 synthetic control relations, seven
access atoms and a synthetic 1,992-label baseline. Both rejected a
truncated inventory. No original listing was used, and no tracked audit
registry or program material was regenerated. Remaining baseline:
20 Python scripts.

## S53 admission

Port the matched ISA benchmark to CMake orchestration and Node statistics.
Retain exit, hash, private emulator configuration and exact frame equality contracts. Zero ROM scope.

### S53 P1 closure

The DOS16 ISA probe uses `tools/Run-Dos16IsaBenchmark.cmake` with
Directory, DosBoxExecutable, DosBoxConfiguration and optional Runs.
CMake owns private DOSBox staging and immutable config validation.
Node compares exact binary frames and emits the original receipt schema.
The generated DOS batch now exits directly so a completed run does not
wait for the emulator timeout.

Two synthetic repetitions matched all 128 timing sample rows and eight
summaries, with floating-point tolerance below one picosecond, and both
versions rejected an injected frame difference. A real fixed-3000 DOSBox
run using the timed accelerated probe and a retained timed 8086 probe
exited successfully. Both masks matched all 32 frames across widths
byte for byte and the parent DOSBox configuration hash remained intact.
These are retained local probe checks, without new hardware or game
certification. Remaining baseline: 19 Python scripts.

## S54 admission

Migrate dispatcher source-order constraints to CMake and the scroll/entrance
record comparers to shared Node I/O. Preserve reached vector targets, branch
coverage, snapshot hashes and caller-vs-actual distinctions. Zero ROM scope.

### S54 P1 closure

Dispatcher source ordering runs directly in CMake script mode.
Scroll and entrance snapshots use `verify_dispatch_snapshots.js`
with mode `scroll` or `entrance`, followed by the former private
directory and ROM arguments. Reports preserve native failure details,
the original vector witnesses and exact branch coverage.

Both source checkers passed on the current C and rejected a reordered
dispatcher fixture. The migrated snapshot tools matched the earlier
reports across 46 neutral inputs, including nonzero actual-production
diagnostics and both corrupted-capture rejections. No program or ROM
equivalence change. Remaining baseline: 16 Python scripts.

## S55 admission

Migrate six linked actor and HUD inspectors onto shared snapshot I/O.
Keep exact child IDs, collection/retirement, coin slot/carry, HUD fields,
source table witnesses, and two-way coverage. Zero ROM scope.

### S55 P1 closure

Six independently scoped routes share the collectible snapshot command
with vine-setup, vine-actor, coin-allocation, score-hud, power-up-init,
or power-up-actor. It preserves exact frame pairs, trace branch coverage,
source table witnesses, output differences and the individual RAM, slot,
collection, retirement and child scope rules.

Old and new JSON agreed for all 248 neutral input cases, including
deliberately nonzero actual-child results and successful native setup
checks. Six corrupt captures were rejected. Historical traces were not
used. No configured test, product or ROM credit changed. Remaining
baseline: 10 Python scripts.

## S56 admission

Migrate jumpspring, hammer and misc lifetime using the existing snapshot
reader. Preserve original tables, one-way hammer control, scroll carry
and process results in private synthetic comparisons. Zero ROM scope.

### S56 P1 closure

Use `node test/app-mario/core/verify_misc_actor_snapshots.js` with
jumpspring, hammer-chain or misc-lifetime, followed by the former inputs.
The three route cohorts retain exact tables, observed snapshot bytes,
source branch outcomes, scroll carries, child counts and production
differences per native width.

Both implementations produced the same structured output and messages
on 137 synthetic routes and rejected all three malformed captures.
No old game execution, configured test or product changed. Remaining
baseline: 7 Python scripts.

## S57 admission

Migrate the remaining enemy snapshot checks. Keep historic frame identity,
reached source and child diagnostics, and bind archived products by explicit
local paths while retaining the current assets/mario default. Zero ROM scope.

### S57 P1 closure

The final three game-specific Python verifiers now use
`verify_enemy_snapshots.js` with movement, background or loop.
Boundary traces, prior frame identity, ROM tables and original
branch witnesses remain checkable. The loop command defaults to the current
assets/mario layout and also takes an explicit archived product directory.

Reports matched on 36 normal-movement, 33 terrain and 96 enemy-loop
synthetic cases. The loop kept the 188/192 caller and 12/192 actual
accounting and compared 180 explicit child differences. Three corrupt
fixtures were rejected. The synthetic loop receipt had no archived
product rows; archive bytes were unavailable for exercising that path.
No product code or ROM credit changed. Remaining baseline: 4 Python scripts.

## S58 admission

Remove the historical presentation profiler after verifying its only
references are history, its original source instrumentation and Make
response files are unavailable in Ninja, and the current measured
performance CTest remains live. Zero ROM scope.

### S58 P1 closure

Removed the legacy manual presentation profiler. Its only references
are historical and the runner requires Make-only objects1.rsp,
includes_C.rsp and linkLibs.rsp files and former Win32 source anchors.
The active x64 presentation-performance CTest passed; it retains the
current measured presentation regression checks. Historical performance
receipts remain as evidence with their original scope.
Remaining baseline: 3 Python scripts.

## S59 admission

Move Win32 API operations to native private-desktop probes. Keep the
CMake host targets and inspect only test-owned windows and input handles.
Validate real isolated product and library flows before removing Python. Zero ROM scope.
The Mario text renderer needs game resources even in a host-only probe.
Use the owner-supplied Nintendo SMB1 ROM for local runtime qualification,
with generated resources, executables and probe outputs below ignored build.

### S59 P1 closure

The three remaining Python probes are replaced by native Win32 test
helpers under their owners. CMake invokes the private desktop probes.
The test runner detaches from its parent Console before owned launches
and resolves the real system conhost from both Windows architectures.
The owned probe checks the current 80x25 default, client size, input,
exit while acquisition is pending, and actual returned content.

The Mario startup matrix passed 15 routes on each width with the local
owner resource build. The owned probe passed three text cycles and a
pending-close run on each width. The library passed its two routes per
width, and Mine passed detached, owned and borrowed on both widths.
The conventional suites passed 288/288 each. A resource-free Mario
binary cannot author the text scene. Classic scrolling was exercised
through conhost; the separate three-cycle owned run used native Terminal
on this host. No product source or ROM conformance credit changed.
Remaining baseline: zero PowerShell and zero Python scripts.

## S60 admission

Reconcile each baseline script with the commit and S receipt that handled it. Check
the current test/build graph, record the integrated verification, and retain
the complete proposal as task history. Zero ROM scope.


## Baseline script dispositions

The inventory is from `git ls-tree` at `5fc943cf`. Each row names the original path, its disposition, the admission and the commit that removed the original path. The corresponding closure records the successor or retirement evidence.

| Original path | Disposition | Admission and change |
| --- | --- | --- |
| `test/app-mario/core/area/verify_area_chain_regression.py` | Migrated or consolidated | [S37](#s37-admission), `30ec1608` |
| `test/app-mario/core/area/verify_area_helper_routes.py` | Migrated or consolidated | [S35](#s35-admission), `a7097f3d` |
| `test/app-mario/core/area/verify_area_pointer_routes.py` | Migrated or consolidated | [S35](#s35-admission), `a7097f3d` |
| `test/app-mario/core/area/verify_castle_column_routes.py` | Migrated or consolidated | [S34](#s34-admission), `69ba02cc` |
| `test/app-mario/core/area/verify_castle_scene_routes.py` | Migrated or consolidated | [S34](#s34-admission), `69ba02cc` |
| `test/app-mario/core/area/verify_hole_underpart_routes.py` | Migrated or consolidated | [S35](#s35-admission), `a7097f3d` |
| `test/app-mario/core/area/verify_item_block_routes.py` | Migrated or consolidated | [S35](#s35-admission), `a7097f3d` |
| `test/app-mario/core/area/verify_name_table_initialization.py` | Migrated or consolidated | [S38](#s38-admission), `24b09cf2` |
| `test/app-mario/core/area/verify_parser_boundary_routes.py` | Migrated or consolidated | [S34](#s34-admission), `69ba02cc` |
| `test/app-mario/core/area/verify_pipe_tail_routes.py` | Migrated or consolidated | [S34](#s34-admission), `69ba02cc` |
| `test/app-mario/core/area/verify_staircase_routes.py` | Migrated or consolidated | [S34](#s34-admission), `69ba02cc` |
| `test/app-mario/core/blocks/verify_block_address_routes.py` | Migrated or consolidated | [S36](#s36-admission), `d822b022` |
| `test/app-mario/core/blocks/verify_block_bump_snapshots.py` | Migrated or consolidated | [S44](#s44-admission), `74ff6902` |
| `test/app-mario/core/blocks/verify_block_chunks_snapshots.py` | Migrated or consolidated | [S44](#s44-admission), `74ff6902` |
| `test/app-mario/core/blocks/verify_block_head_snapshots.py` | Migrated or consolidated | [S44](#s44-admission), `74ff6902` |
| `test/app-mario/core/blocks/verify_block_lifetime_snapshots.py` | Migrated or consolidated | [S44](#s44-admission), `74ff6902` |
| `test/app-mario/core/blocks/verify_block_replacement_snapshots.py` | Migrated or consolidated | [S44](#s44-admission), `74ff6902` |
| `test/app-mario/core/blocks/verify_block_row_column_routes.py` | Migrated or consolidated | [S36](#s36-admission), `d822b022` |
| `test/app-mario/core/enemy/verify_enemy_background_snapshots.py` | Migrated or consolidated | [S57](#s57-admission), `ccf9bed0` |
| `test/app-mario/core/enemy/verify_enemy_loop_snapshots.py` | Migrated or consolidated | [S57](#s57-admission), `ccf9bed0` |
| `test/app-mario/core/enemy/verify_normal_movement_snapshots.py` | Migrated or consolidated | [S57](#s57-admission), `ccf9bed0` |
| `test/app-mario/core/fireball/verify_bubble_core_snapshots.py` | Migrated or consolidated | [S45](#s45-admission), `5c26d3a1` |
| `test/app-mario/core/fireball/verify_fireball_core_snapshots.py` | Migrated or consolidated | [S45](#s45-admission), `5c26d3a1` |
| `test/app-mario/core/fireball/verify_fireball_dispatch_snapshots.py` | Migrated or consolidated | [S45](#s45-admission), `5c26d3a1` |
| `test/app-mario/core/player/verify_player_animation_friction_snapshots.py` | Migrated or consolidated | [S47](#s47-admission), `ddd2c606` |
| `test/app-mario/core/player/verify_player_climbing_snapshots.py` | Migrated or consolidated | [S47](#s47-admission), `ddd2c606` |
| `test/app-mario/core/player/verify_player_control_snapshots.py` | Migrated or consolidated | [S46](#s46-admission), `fddef32c` |
| `test/app-mario/core/player/verify_player_end_level_snapshots.py` | Migrated or consolidated | [S46](#s46-admission), `fddef32c` |
| `test/app-mario/core/player/verify_player_mode_chain_regression.py` | Migrated or consolidated | [S37](#s37-admission), `30ec1608` |
| `test/app-mario/core/player/verify_player_modes_snapshots.py` | Migrated or consolidated | [S46](#s46-admission), `fddef32c` |
| `test/app-mario/core/player/verify_player_movement_snapshots.py` | Migrated or consolidated | [S47](#s47-admission), `ddd2c606` |
| `test/app-mario/core/player/verify_player_physics_snapshots.py` | Migrated or consolidated | [S47](#s47-admission), `ddd2c606` |
| `test/app-mario/core/player/verify_player_transition_snapshots.py` | Migrated or consolidated | [S46](#s46-admission), `fddef32c` |
| `test/app-mario/core/test_smb_asm_index.py` | Migrated or consolidated | [S32](#s32-admission), `752c464b` |
| `test/app-mario/core/test_smb_boot_codegen.py` | Test unique to retired reset prototype | [S23](#s23-admission), `acab4879` |
| `test/app-mario/core/test_smb_complete_analysis.py` | Migrated or consolidated | [S42](#s42-admission), `eed9eef8` |
| `test/app-mario/core/test_smb_enemy_data_audit.py` | Migrated or consolidated | [S33](#s33-admission), `10ee9705` |
| `test/app-mario/core/test_smb_listing_layout.py` | Migrated or consolidated | [S40](#s40-admission), `1b318915` |
| `test/app-mario/core/test_smb_listing_reconcile.py` | Migrated or consolidated | [S42](#s42-admission), `eed9eef8` |
| `test/app-mario/core/test_smb_rom_codegen.py` | Migrated or consolidated | [S22](#s22-admission), `bc6c7ef7` |
| `test/app-mario/core/test_smb_static_analysis.py` | Migrated or consolidated | [S41](#s41-admission), `314c8e5e` |
| `test/app-mario/core/test_smb_title_codegen.py` | Migrated or consolidated | [S22](#s22-admission), `bc6c7ef7` |
| `test/app-mario/core/test_smb_title_demo_data.py` | Migrated or consolidated | [S31](#s31-admission), `19928af3` |
| `test/app-mario/core/verify_cannon_dispatch_routes.py` | Migrated or consolidated | [S39](#s39-admission), `df744e29` |
| `test/app-mario/core/verify_cannon_routes.py` | Migrated or consolidated | [S36](#s36-admission), `d822b022` |
| `test/app-mario/core/verify_coin_allocation_snapshots.py` | Migrated or consolidated | [S55](#s55-admission), `05fa10dd` |
| `test/app-mario/core/verify_dispatch_chain_regression.py` | Migrated or consolidated | [S37](#s37-admission), `30ec1608` |
| `test/app-mario/core/verify_dispatcher_static_contract.py` | Migrated or consolidated | [S54](#s54-admission), `bfe18e69` |
| `test/app-mario/core/verify_engine_environment_routes.py` | Migrated or consolidated | [S39](#s39-admission), `df744e29` |
| `test/app-mario/core/verify_engine_slots_routes.py` | Migrated or consolidated | [S39](#s39-admission), `df744e29` |
| `test/app-mario/core/verify_engine_tail_routes.py` | Migrated or consolidated | [S39](#s39-admission), `df744e29` |
| `test/app-mario/core/verify_engine_warp_routes.py` | Migrated or consolidated | [S39](#s39-admission), `df744e29` |
| `test/app-mario/core/verify_entrance_snapshots.py` | Migrated or consolidated | [S54](#s54-admission), `bfe18e69` |
| `test/app-mario/core/verify_game_entry_routes.py` | Migrated or consolidated | [S43](#s43-admission), `86fbc6c3` |
| `test/app-mario/core/verify_hammer_chain_snapshots.py` | Migrated or consolidated | [S56](#s56-admission), `ef257617` |
| `test/app-mario/core/verify_joypad_current_equivalence.py` | Migrated or consolidated | [S38](#s38-admission), `24b09cf2` |
| `test/app-mario/core/verify_jumpspring_routes.py` | Migrated or consolidated | [S36](#s36-admission), `d822b022` |
| `test/app-mario/core/verify_jumpspring_snapshots.py` | Migrated or consolidated | [S56](#s56-admission), `ef257617` |
| `test/app-mario/core/verify_misc_lifetime_snapshots.py` | Migrated or consolidated | [S56](#s56-admission), `ef257617` |
| `test/app-mario/core/verify_power_up_actor_snapshots.py` | Migrated or consolidated | [S55](#s55-admission), `05fa10dd` |
| `test/app-mario/core/verify_power_up_init_snapshots.py` | Migrated or consolidated | [S55](#s55-admission), `05fa10dd` |
| `test/app-mario/core/verify_score_hud_snapshots.py` | Migrated or consolidated | [S55](#s55-admission), `05fa10dd` |
| `test/app-mario/core/verify_screen_palette_route.py` | Migrated or consolidated | [S43](#s43-admission), `86fbc6c3` |
| `test/app-mario/core/verify_scroll_snapshots.py` | Migrated or consolidated | [S54](#s54-admission), `bfe18e69` |
| `test/app-mario/core/verify_timer_snapshots.py` | Migrated or consolidated | [S45](#s45-admission), `5c26d3a1` |
| `test/app-mario/core/verify_timeup_route.py` | Migrated or consolidated | [S43](#s43-admission), `86fbc6c3` |
| `test/app-mario/core/verify_vine_actor_snapshots.py` | Migrated or consolidated | [S55](#s55-admission), `05fa10dd` |
| `test/app-mario/core/verify_vine_setup_snapshots.py` | Migrated or consolidated | [S55](#s55-admission), `05fa10dd` |
| `test/app-mario/core/verify_vram_current_equivalence.py` | Migrated or consolidated | [S38](#s38-admission), `24b09cf2` |
| `test/app-mario/core/world/verify_gravity_snapshots.py` | Migrated or consolidated | [S48](#s48-admission), `49c71b62` |
| `test/app-mario/core/world/verify_horizontal_snapshots.py` | Migrated or consolidated | [S48](#s48-admission), `49c71b62` |
| `test/app-mario/core/world/verify_vertical_snapshots.py` | Migrated or consolidated | [S48](#s48-admission), `49c71b62` |
| `test/app-mario/kvm/app/test_platform_purity.py` | Migrated or consolidated | [S24](#s24-admission), `49db948d` |
| `test/app-mario/kvm/io/writable_tempdir.py` | Unused helper after its callers migrated | [S41](#s41-admission), `314c8e5e` |
| `test/app-mario/kvm/platform/dos16/test_cache_matrix.py` | Migrated or consolidated | [S28](#s28-admission), `7f9abcc3` |
| `test/app-mario/kvm/platform/dos16/test_cache_receipt.py` | Migrated or consolidated | [S27](#s27-admission), `b359a160` |
| `test/app-mario/kvm/platform/dos16/test_dos16_memory_receipt.py` | Migrated or consolidated | [S15](#s15-admission), `2e5fcd73` |
| `test/app-mario/kvm/platform/win32/test_audio_exit.py` | Migrated or consolidated | [S1](#s1-admission), `7dc4a4c9` |
| `test/app-mario/test_product_packaging.py` | Migrated or consolidated | [S49](#s49-admission), `bb112bb7` |
| `test/app-mine/kvm/platform/win32/integration.py` | Migrated or consolidated | [S59](#s59-admission), `6d189035` |
| `test/lib/dos16/test_isa_audit.py` | Migrated or consolidated | [S16](#s16-admission), `e4d24178` |
| `test/lib/test_dependency_purity.py` | Migrated or consolidated | [S1](#s1-admission), `7dc4a4c9` |
| `test/lib/win16/test_mz_binding.py` | Migrated or consolidated | [S5](#s5-admission), `3e2d538b` |
| `tools/Audit-Dos16Isa.py` | Migrated or consolidated | [S16](#s16-admission), `e4d24178` |
| `tools/Build-Dos16CacheProbe.ps1` | Migrated or consolidated | [S21](#s21-admission), `9dd99b27` |
| `tools/Build-Dos16LibraryProbe.ps1` | Migrated or consolidated | [S19](#s19-admission), `549eee9f` |
| `tools/Build-Dos16NativeVideoProbe.ps1` | Migrated or consolidated | [S14](#s14-admission), `66ff8cd5` |
| `tools/Build-DosBoxIoProbe.ps1` | Migrated or consolidated | [S18](#s18-admission), `e2c5540c` |
| `tools/Build-DosLink365.ps1` | Migrated or consolidated | [S20](#s20-admission), `8915508f` |
| `tools/Build-Mario8086.ps1` | Migrated or consolidated | [S3](#s3-admission), `98473672` |
| `tools/Build-MarioProducts.ps1` | Migrated or consolidated | [S3](#s3-admission), `98473672` |
| `tools/Build-Mine16.ps1` | Migrated or consolidated | [S8](#s8-admission), `bd7bf975` |
| `tools/Build-OpenNt16Core.ps1` | Migrated or consolidated | [S1](#s1-admission), `7dc4a4c9` |
| `tools/Build-OpenNt16DeviceProbe.ps1` | Migrated or consolidated | [S14](#s14-admission), `66ff8cd5` |
| `tools/Build-OpenNt16Dos.ps1` | Migrated or consolidated | [S7](#s7-admission), `b2d99bd8` |
| `tools/Build-OpenNt16InputProbe.ps1` | Migrated or consolidated | [S14](#s14-admission), `66ff8cd5` |
| `tools/Build-OpenNt16Windows.ps1` | Migrated or consolidated | [S6](#s6-admission), `86b9cf69` |
| `tools/Build-ReferenceBumpProbe.ps1` | Migrated or consolidated | [S9](#s9-admission), `3dbd5e6f` |
| `tools/Build-ReferenceFrameRecorder.ps1` | Migrated or consolidated | [S9](#s9-admission), `3dbd5e6f` |
| `tools/Build-ReferencePlayerDifferenceProbe.ps1` | Migrated or consolidated | [S9](#s9-admission), `3dbd5e6f` |
| `tools/Build-Win16LibraryProbe.ps1` | Migrated or consolidated | [S19](#s19-admission), `549eee9f` |
| `tools/BuildM2CurrentAuditRegistry.py` | Migrated or consolidated | [S52](#s52-admission), `ea3c3041` |
| `tools/Compare-M2FrameTrace.ps1` | Migrated or consolidated | [S13](#s13-admission), `eaef3ed3` |
| `tools/CompareSnapshotContinuation.py` | Migrated or consolidated | [S30](#s30-admission), `6df70dd5` |
| `tools/Extract-M2RomGraph.py` | Migrated or consolidated | [S52](#s52-admission), `ea3c3041` |
| `tools/ExtractM2RomDataAccesses.py` | Migrated or consolidated | [S52](#s52-admission), `ea3c3041` |
| `tools/Generate-RomMigrationInventory.ps1` | Obsolete initial inventory generator | [S2](#s2-admission), `c1af01be` |
| `tools/Get-Dos16DeviceProbeMembers.ps1` | Migrated or consolidated | [S14](#s14-admission), `66ff8cd5` |
| `tools/Inspect-ExecutableFootprint.py` | Migrated or consolidated | [S30](#s30-admission), `6df70dd5` |
| `tools/Invoke-Dos16CacheProbe.ps1` | Migrated or consolidated | [S21](#s21-admission), `9dd99b27` |
| `tools/Invoke-DosBoxAudioProbe.ps1` | Migrated or consolidated | [S17](#s17-admission), `7f08e429` |
| `tools/Invoke-DosBoxIoProbe.ps1` | Migrated or consolidated | [S18](#s18-admission), `e2c5540c` |
| `tools/Invoke-DosBoxSnapshotProbe.ps1` | Migrated or consolidated | [S18](#s18-admission), `e2c5540c` |
| `tools/Legacy16Build.ps1` | Migrated or consolidated | [S7](#s7-admission), `b2d99bd8` |
| `tools/MeasureDos16CacheMatrix.py` | Migrated or consolidated | [S28](#s28-admission), `7f9abcc3` |
| `tools/Package-MySMB.ps1` | Migrated or consolidated | [S4](#s4-admission), `741480d5` |
| `tools/Prepare-Dos16I86Benchmark.py` | Migrated or consolidated | [S26](#s26-admission), `68e40435` |
| `tools/Prepare-DosQualification.ps1` | Migrated or consolidated | [S20](#s20-admission), `8915508f` |
| `tools/PrepareDosLink365Omf.py` | Migrated or consolidated | [S29](#s29-admission), `8a18e6da` |
| `tools/Profile-Win32Presentation.py` | Obsolete Make-tree profiler | [S58](#s58-admission), `0c4032af` |
| `tools/Run-Dos16IsaBenchmark.py` | Migrated or consolidated | [S53](#s53-admission), `d7f0da61` |
| `tools/Run-TitleOracle.ps1` | Obsolete title transfer checkpoint | [S2](#s2-admission), `e7777aed` |
| `tools/RunDos16SlotCopyProbe.py` | Migrated or consolidated | [S26](#s26-admission), `68e40435` |
| `tools/Verify-DocumentationGovernance.ps1` | Migrated or consolidated | [S10](#s10-admission), `ea8c490e` |
| `tools/Verify-EnemyGraphicsTables.py` | Migrated or consolidated | [S31](#s31-admission), `19928af3` |
| `tools/Verify-NodeProgress.ps1` | Migrated or consolidated | [S11](#s11-admission), `451e6b2f` |
| `tools/Verify-Win16Product.py` | Migrated or consolidated | [S50](#s50-admission), `a0f1bad4` |
| `tools/Verify-Win32OwnedConsole.py` | Migrated or consolidated | [S59](#s59-admission), `6d189035` |
| `tools/Verify-Win32StartupConsole.py` | Migrated or consolidated | [S59](#s59-admission), `6d189035` |
| `tools/VerifyDos16CacheReceipt.py` | Migrated or consolidated | [S27](#s27-admission), `b359a160` |
| `tools/VerifyDos16Memory.py` | Migrated or consolidated | [S15](#s15-admission), `2e5fcd73` |
| `tools/VerifyDos16StartupConsumers.py` | Migrated or consolidated | [S15](#s15-admission), `2e5fcd73` |
| `tools/VerifyDosBoxColdInputReceipt.py` | Migrated or consolidated | [S25](#s25-admission), `675672d6` |
| `tools/VerifyDosBoxIoReceipt.py` | Migrated or consolidated | [S25](#s25-admission), `675672d6` |
| `tools/VerifyDosBoxSnapshotReceipt.py` | Migrated or consolidated | [S25](#s25-admission), `675672d6` |
| `tools/VerifyDosBoxTextReceipt.py` | Migrated or consolidated | [S25](#s25-admission), `675672d6` |
| `tools/VerifyM2AuditLedger.py` | Migrated or consolidated | [S51](#s51-admission), `243d4bbd` |
| `tools/VerifyM2CurrentAuditRegistry.py` | Migrated or consolidated | [S51](#s51-admission), `243d4bbd` |
| `tools/bind_win16_mz.py` | Migrated or consolidated | [S5](#s5-admission), `3e2d538b` |
| `tools/node_task_ledger.py` | Migrated or consolidated | [S12](#s12-admission), `e5682f25` |
| `tools/run_scoped_tests.py` | Migrated or consolidated | [S24](#s24-admission), `49db948d` |
| `tools/smb_asm_index.py` | Migrated or consolidated | [S32](#s32-admission), `752c464b` |
| `tools/smb_boot_codegen.py` | Obsolete reset generator prototype | [S23](#s23-admission), `acab4879` |
| `tools/smb_complete_analysis.py` | Migrated or consolidated | [S42](#s42-admission), `eed9eef8` |
| `tools/smb_enemy_data_audit.py` | Migrated or consolidated | [S33](#s33-admission), `10ee9705` |
| `tools/smb_listing_layout.py` | Migrated or consolidated | [S40](#s40-admission), `1b318915` |
| `tools/smb_listing_reconcile.py` | Migrated or consolidated | [S42](#s42-admission), `eed9eef8` |
| `tools/smb_rom_codegen.py` | Migrated or consolidated | [S22](#s22-admission), `bc6c7ef7` |
| `tools/smb_static_analysis.py` | Migrated or consolidated | [S41](#s41-admission), `314c8e5e` |
| `tools/smb_title_codegen.py` | Migrated or consolidated | [S22](#s22-admission), `bc6c7ef7` |

## S60 P1 and T48 closure

All 150 baseline paths are accounted for. Six obsolete scripts or helpers
were retired and 144 were migrated or consolidated. No tracked PowerShell
or Python scripts remain, and no tracked CMake, CMD or CI entry invokes
one. PowerShell is still one of the shells in the Windows startup test
matrix. CMD handles the direct legacy compiler invocation, CMake owns
build and test orchestration, and JavaScript handles structured tooling.
Native Win32 test helpers own the private desktop APIs.

Both native builds and all 288 configured tests on each width passed,
including the six-profile packaging contract with neutral inputs. S59
records the separate local Mario and Mine host runs. Earlier per-S receipts
distinguish real legacy compilation and DOSBox cases from neutral fixtures.
There is no new actual Win3.1 host run. The M2 audit registry retains the
pre-existing stale source fingerprint reported by S51. Archived replays
that were unavailable during migration retain their previous evidence scope.
No game code, product publication or ROM conformance credit in S60.

## S61 admission

Reopen T48 at the owner's request. Audit the 46 C sources in tools and
their two headers. Retire a route only after its current caller and
validation evidence are accounted for. Test the reference boundary against
an ignored export of sibling MIT-licensed NXVM/MyNES at `e8106c056`.
The owner-supplied Nintendo ROM may be read for local parity only, with
every trace and compiled fixture below ignored build.

S62 separates reference orchestration and binary record handling from
MyNES machine control. S63 tests an equivalent Windows sharing conflict
and runs the integrated verification. Source and test ownership take
precedence over making an interpreter reimplement a native API.

### S61 probe dispositions

The table indexes every tracked C input at the baseline. The named route or
source-introduction commit provides the lineage for its independent evidence.
Default and optional routes are retained where they provide distinct execution
inputs, observation points, or record formats.

| Baseline source | Source introduction | Disposition |
| --- | --- | --- |
| `tools/reference_block_query_integration_probe.c` | `65cab611` | Keep independently invocable native reference route |
| `tools/reference_bloober_integration_probe.c` | `bc495b0b` | Keep independently invocable native reference route |
| `tools/reference_bounding_box_clip_probe.c` | `e99c1b12` | Keep independently invocable native reference route |
| `tools/reference_bounding_box_core_probe.c` | `d617f0fa` | Keep independently invocable native reference route |
| `tools/reference_bowser_half_integration_probe.c` | `0c651cb8` | Keep independently invocable native reference route |
| `tools/reference_bowser_integration_probe.c` | `18899267` | Keep independently invocable native reference route |
| `tools/reference_bridge_integration_probe.c` | `48982f1b` | Keep independently invocable native reference route |
| `tools/reference_bump_probe.c` | `f89d409d` | Keep default recording route |
| `tools/reference_chk_under_enemy_probe.c` | `438011d6` | Keep independently invocable native reference route |
| `tools/reference_coin_output_probe.c` | `e421e775` | Keep independently invocable native reference route |
| `tools/reference_end_level_integration_probe.c` | `43564e53` | Keep independently invocable native reference route |
| `tools/reference_enemy_graphics_output_probe.c` | `b84acdb4` | Keep independently invocable native reference route |
| `tools/reference_enemy_jump_probe.c` | `21348f42` | Move case preparation and record encoding to JavaScript |
| `tools/reference_enemy_landing_probe.c` | `281b141e` | Move case preparation and record encoding to JavaScript |
| `tools/reference_enemy_movement_integration_probe.c` | `3ae135e3` | Keep independently invocable native reference route |
| `tools/reference_enemy_terrain_integration_probe.c` | `8dfd61ab` | Keep independently invocable native reference route |
| `tools/reference_fireball_background_probe.c` | `54d95093` | Move case preparation and record encoding to JavaScript |
| `tools/reference_fireball_hit_integration_probe.c` | `2eb6972c` | Keep independently invocable native reference route |
| `tools/reference_firebar_integration_probe.c` | `6690a95d` | Keep independently invocable native reference route |
| `tools/reference_fireworks_integration_probe.c` | `a67481ab` | Keep independently invocable native reference route |
| `tools/reference_flagpole_output_probe.c` | `850645f4` | Keep independently invocable native reference route |
| `tools/reference_flame_integration_probe.c` | `a56692a9` | Keep independently invocable native reference route |
| `tools/reference_flying_cheep_integration_probe.c` | `d2dfd175` | Keep independently invocable native reference route |
| `tools/reference_frame_recorder.c` | `56bc2264` | Keep default recording route |
| `tools/reference_geometry_core_probe.c` | `7da7ffd1` | Keep independently invocable native reference route |
| `tools/reference_hammer_bg_probe.c` | `7c27143a` | Keep independently invocable native reference route |
| `tools/reference_hammer_bro_integration_probe.c` | `0fba3d5c` | Keep independently invocable native reference route |
| `tools/reference_hammer_output_probe.c` | `9b0cbf9b` | Keep independently invocable native reference route |
| `tools/reference_jump_hammer_integration_probe.c` | `ec90c1ee` | Keep independently invocable native reference route |
| `tools/reference_kill_enemy_above_block_probe.c` | `af2ab904` | Keep independently invocable native reference route |
| `tools/reference_lakitu_integration_probe.c` | `0e512e7e` | Keep independently invocable native reference route |
| `tools/reference_large_platform_output_probe.c` | `618e3051` | Keep independently invocable native reference route |
| `tools/reference_non_solids_probe.c` | `07f581b3` | Keep independently invocable native reference route |
| `tools/reference_oam_helper_probe.c` | `a93e90e2` | Keep independently invocable native reference route |
| `tools/reference_object_box_probe.c` | `7610a37b` | Keep independently invocable native reference route |
| `tools/reference_piranha_integration_probe.c` | `1c2c5453` | Keep independently invocable native reference route |
| `tools/reference_platform_integration_probe.c` | `c279b2c3` | Keep independently invocable native reference route |
| `tools/reference_platform_movement_integration_probe.c` | `5c362b88` | Keep independently invocable native reference route |
| `tools/reference_player_difference_probe.c` | `d11fcd93` | Keep default recording route |
| `tools/reference_podoboo_integration_probe.c` | `7e84772a` | Keep independently invocable native reference route |
| `tools/reference_power_up_output_probe.c` | `b7983c44` | Keep independently invocable native reference route |
| `tools/reference_powerup_integration_probe.c` | `0490db60` | Keep independently invocable native reference route |
| `tools/reference_sound_command_probe.c` | `e651c57e` | Keep independently invocable native reference route |
| `tools/reference_terrain_connection_probe.c` | `8d89e79d` | Keep independently invocable native reference route |
| `tools/reference_vine_output_probe.c` | `1a6b3682` | Keep independently invocable native reference route |
| `tools/reference_x_counter_integration_probe.c` | `a69085a4` | Keep independently invocable native reference route |

### S61 P1 closure

All 46 probes have a named disposition. The modern MyNES interactive CLI
exposes register reads, memory access, stepping and breakpoints. Its public
commands do not expose CPU register writes or the full observer contract
used by these fixtures. No route was proven redundant. A clean export of
the legacy driver built the default frame recorder and optional EnemyJump
probe. Both rejected missing arguments with status 64. With the local ROM
they produced a 4,421-byte frame record and four 4,112-byte EnemyJump
records plus their header. These are migration baselines, with zero ROM
conformance credit.

## S62 admission

Move the three default and remaining optional reference fixtures under the
Mario core test owner. Keep the standalone CMake configure entry and custom
target support. Replace the compatible same-shape recorders, including EnemyJump,
EnemyLanding and FireballBGCollision, with declarative JavaScript cases and
one machine-execution fixture. The existing PlayerEnemyDiff default joins
this group and takes the script entry instead of a standalone executable.
Compare default and grouped outputs with the prior commands using the same
local MyNES and ROM. Leave trace-specific native observers with their tests.

### S62 P1 closure

No C sources remain under tools. Forty original native fixtures and their
two headers moved under the Mario core tests. Six record encoders and their
case setup share one JavaScript command and one bounded native runner. All
27 cases matched their former output byte for byte, including headers and
both full RAM blocks. Missing arguments, short requests and missing ROMs
were rejected. The all-fixture compile and the custom target passed; the
custom terrain probe ran 12,288 cases. One MSFR frame matched the baseline.
The S61 dispositions for CheckUnderEnemy, HammerBroBGColl and
PlayerEnemyDiff were updated in execution after those three were shown
to fit the same shared runner and record encoder.

KillEnemyAboveBlock returned 66 both before and after relocation and wrote
identical partial evidence, so it retains its original C fixture. This
change does not certify that route under the selected MyNES/ROM inputs.
Historical command names remain in the original evidence. No game code,
product publication or ROM conformance credit changed.

## S63 admission

Measure CMake file-lock behavior against the actual Windows rename used
by the six-product publisher. Migrate the packaging helper only if the real
last-file sharing denial and rollback remain observable. Run both native
builds and suites plus the applicable named Windows host joins. The local
ROM is used only by those Mario host joins and stays below ignored build.

### S63 P1 and corrective T48 closure

CMake now holds the real Windows sharing restriction through a read-only
`execute_process(INPUT_FILE)` handle. `file(LOCK)` altered the target in
the preliminary check and was unsuitable. The input handle denied the
same rename while retaining the original target bytes, and permitted
replacement after child exit. The six-profile test passed with normal,
space-containing and semicolon-containing staging paths. It checked the
sixth-file failure, rollback of the first five, preserved old bytes and
normal publication after release. The C helper was removed.

The final standalone reference build linked all 41 native test fixtures.
The two native builds and 288 CTests per width passed. The Mario startup
matrix, three independent Console cycles and the three Mine launch routes
passed on each width in local resource builds. `tools/` contains no C
sources and the repository has no tracked Python or PowerShell scripts.
The six-product check uses neutral artifacts. No product source changed,
no executables were published, and no ROM conformance credit was added.
S61–S63 are closed. The KillEnemyAboveBlock limitation remains recorded
in S62. No new dependency on a third-party process runner was needed.
