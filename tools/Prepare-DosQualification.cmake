cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/.." ABSOLUTE)
include("${CMAKE_CURRENT_LIST_DIR}/Legacy16Build.cmake")
if(NOT OutputDirectory)
    message(FATAL_ERROR "Provide -DOutputDirectory=<directory below build>")
endif()
legacy_probe_output("${OutputDirectory}" output)
foreach(input Executable Map)
    if(NOT EXISTS "${${input}}" OR IS_DIRECTORY "${${input}}")
        message(FATAL_ERROR "Provide an existing -D${input}=<file>")
    endif()
endforeach()
file(SIZE "${Executable}" exe_bytes)
file(READ "${Executable}" header LIMIT 10 HEX)
if(exe_bytes LESS 28 OR NOT header MATCHES "^4d5a")
    message(FATAL_ERROR "The qualification executable must be an MZ image")
endif()
function(read_word hex offset result)
    math(EXPR index "${offset} * 2")
    string(SUBSTRING "${hex}" "${index}" 2 low)
    math(EXPR index "${index} + 2")
    string(SUBSTRING "${hex}" "${index}" 2 high)
    math(EXPR value "0x${high}${low}")
    set("${result}" "${value}" PARENT_SCOPE)
endfunction()
read_word("${header}" 6 relocations)
read_word("${header}" 8 header_paragraphs)
file(SHA256 "${Executable}" executable_hash)
string(TOUPPER "${executable_hash}" executable_hash)
file(SHA256 "${Map}" map_hash)
string(TOUPPER "${map_hash}" map_hash)
file(SIZE "${Map}" map_bytes)
file(MAKE_DIRECTORY "${output}")
file(COPY_FILE "${Executable}" "${output}/MYSMB.EXE")
file(COPY_FILE "${Map}" "${output}/MYSMB.MAP")
file(CONFIGURE OUTPUT "${output}/README.TXT" NEWLINE_STYLE CRLF @ONLY CONTENT [=[
Run MYSMB.EXE on the physical MS-DOS host.
W/S/A/D move; J runs/fires; K jumps; Enter starts; either Shift selects.
Tab switches native VGA graphics and 80x25 colored text; Escape exits.
P saves and O loads mysmb.sav beside the executable.
Graphics preserves 256x240 source pixels with VGA scan repetition.
Record host CPU/clock, DOS version, free conventional memory, VGA and monitor.
Record startup, play, scroll, input, P/O, Tab both ways and exit outcomes.
LCD filling, physical cadence and memory samples require actual host observations.
Current acceptance scope: docs/history/M3-T34-native-vga-performance-proposal.md.
The EXE embeds owner-local ROM-derived resources; this package remains local.
MYSMB.EXE SHA-256: @executable_hash@
MYSMB.EXE bytes: @exe_bytes@
MYSMB.EXE MZ relocations: @relocations@
MYSMB.EXE MZ header paragraphs: @header_paragraphs@
MYSMB.MAP SHA-256: @map_hash@
MYSMB.MAP bytes: @map_bytes@
Fill RESULT.TXT during the physical run; do not infer its observations from an emulator.
]=])
file(CONFIGURE OUTPUT "${output}/RESULT.TXT" NEWLINE_STYLE CRLF @ONLY CONTENT [=[
MYSMB physical DOS qualification result

MYSMB.EXE SHA-256: @executable_hash@
MYSMB.EXE bytes: @exe_bytes@
MYSMB.EXE MZ relocations: @relocations@
MYSMB.MAP SHA-256: @map_hash@
MYSMB.MAP bytes: @map_bytes@

Git commit:
CPU model and clock:
Conventional memory before launch:
Extended memory configuration:
MS-DOS version and boot configuration:
VGA adapter and monitor:
Boot/executable media:

Route 1 title/play: PASS | FAIL | notes
Route 2 scrolling/dense sprites: PASS | FAIL | notes
Route 3 death/area transition: PASS | FAIL | notes
W/S/A/D, J, K, Enter, left/right Shift: PASS | FAIL | notes
Tab VGA -> text -> VGA: PASS | FAIL | notes
P save / O load: PASS | FAIL | notes
Escape exit: PASS | FAIL | notes

600-frame wall-clock sample 1:
600-frame wall-clock sample 2:
600-frame wall-clock sample 3:
Input-latency observations:
Visual corruption/mode-reset observations:
VGA height-fill and scan-repetition observations:
Halt/reset/unexpected behavior:

This file records physical observations only. Blank fields mean the qualification remains open.
]=])
