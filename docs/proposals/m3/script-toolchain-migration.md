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
