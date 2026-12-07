cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/.." ABSOLUTE)
include("${CMAKE_CURRENT_LIST_DIR}/Legacy16Build.cmake")
include("${CMAKE_CURRENT_LIST_DIR}/DosBoxProbe.cmake")

if(NOT DEFINED Route)
    set(Route Play)
endif()
if(NOT Route MATCHES "^(Play|Text|Device|UnavailableVideo|Snapshot)$")
    message(FATAL_ERROR "Unknown DOSBox I/O route")
endif()
if(NOT DEFINED CpuCore)
    set(CpuCore dynamic)
endif()
if(NOT CpuCore MATCHES "^(dynamic|normal)$")
    message(FATAL_ERROR "CpuCore must be dynamic or normal")
endif()
if(NOT OutputDirectory OR NOT EXISTS "${ProductPath}" OR IS_DIRECTORY "${ProductPath}")
    message(FATAL_ERROR "Provide ProductPath and OutputDirectory")
endif()
legacy_probe_output("${OutputDirectory}" output)
file(REAL_PATH "${ProductPath}" product)
if(SeedPath)
    if(NOT Route MATCHES "^(Text|Snapshot)$" OR NOT EXISTS "${SeedPath}" OR IS_DIRECTORY "${SeedPath}")
        message(FATAL_ERROR "An existing seed is only supported on Text or Snapshot")
    endif()
    file(REAL_PATH "${SeedPath}" seed)
    set(build_root "${repository}/build")
    cmake_path(IS_PREFIX build_root "${seed}" NORMALIZE seed_below_build)
    string(TOLOWER "${seed}" seed_folded)
    string(TOLOWER "${output}" output_folded)
    if(NOT seed_below_build OR seed_folded STREQUAL "${output_folded}/mysmb.sav" OR
            seed_folded STREQUAL "${output_folded}/game/mysmb.sav")
        message(FATAL_ERROR "Seed must be below build and outside the runtime destination")
    endif()
endif()
set(machine vgaonly)
if(Route STREQUAL "UnavailableVideo")
    set(machine cga)
endif()
execute_process(COMMAND "${CMAKE_COMMAND}" "-DCompiler=${Compiler}"
    "-DDosBoxDirectory=${DosBoxDirectory}" "-DOutputDirectory=${output}"
    -P "${CMAKE_CURRENT_LIST_DIR}/Build-DosBoxIoProbe.cmake" COMMAND_ERROR_IS_FATAL ANY)
set(dosbox "${output}/DOSBox.exe")
set(game "${output}")
set(command "MYSMB.EXE")
set(failure_check "if errorlevel 1 echo MYSMB_STARTUP_FAILED>fail.ok\n")
if(Route STREQUAL "Snapshot")
    set(game "${output}/GAME")
    legacy_probe_output("${game}" game)
    set(command "C:\\GAME\\MYSMB.EXE")
    set(failure_check "")
endif()
file(MAKE_DIRECTORY "${game}")
file(COPY_FILE "${product}" "${game}/MYSMB.EXE")
foreach(file IN ITEMS title.bmp start.bmp right-run.bmp jump.bmp before-left.bmp release.bmp
    stopped.bmp exit.bmp exit.ok fail.ok device.ok device.err probe.log input.log
    graphics-before.bmp graphics-stable.bmp graphics-after.bmp text.bmp text-held.bmp
    text-again.bmp text-loaded.bmp graphics-loaded.bmp mysmb.sav receipt.json preconditions.json
    saved.bmp moved.bmp loaded.bmp paused.bmp paused-again.bmp)
    file(REMOVE "${output}/${file}")
endforeach()
if(Route STREQUAL "Snapshot")
    file(REMOVE "${output}/mysmb.tmp" "${output}/mysmb.log"
        "${game}/mysmb.sav" "${game}/mysmb.tmp" "${game}/mysmb.log")
endif()
if(seed)
    file(COPY_FILE "${seed}" "${game}/mysmb.sav")
endif()
string(REPEAT "pause\n" 32 pause_exit)
file(WRITE "${output}/probe.conf" "[sdl]
fullscreen=false
output=surface
waitonerror=false
mapperfile=mapper.map
usescancodes=false
[dosbox]
machine=${machine}
captures=.
memsize=16
[cpu]
core=${CpuCore}
cycles=max
[mixer]
nosound=true
[midi]
mpu401=none
mididevice=none
[autoexec]
mount c \"${output}\"
c:
${command}
${failure_check}echo MYSMB_EXIT_OK>exit.ok
${pause_exit}exit
")

if(Route STREQUAL "Text")
    set(actions [=[
6000 capture title.bmp 0
7000 key 13 1
7500 key 13 0
26000 key 13 1
26500 key 13 0
28000 capture graphics-before.bmp 0
28500 capture graphics-stable.bmp 0
29000 key 9 1
30000 capture text.bmp 0
32000 capture text-held.bmp 0
32500 key 9 0
33000 key 9 1
33500 key 9 0
34500 capture graphics-after.bmp 0
35000 key 9 1
35500 key 9 0
36500 capture text-again.bmp 0
37000 key 112 1
37500 key 112 0
38500 key 111 1
39000 key 111 0
39500 capture text-loaded.bmp 0
40000 key 9 1
40500 key 9 0
41000 capture graphics-loaded.bmp 0
42000 key 27 1
42500 key 27 0
44000 capture exit.bmp 0
46000 quit 0 0
]=])
    if(seed)
        string(REPLACE "7000 key 13 1" "7000 key 111 1" actions "${actions}")
        string(REPLACE "7500 key 13 0" "7500 key 111 0" actions "${actions}")
    endif()
elseif(Route STREQUAL "Device")
    set(actions [=[
1500 key 13 1
2000 key 13 0
2500 key 106 1
3000 key 106 0
3500 key 107 1
4000 key 107 0
4500 key 27 1
5000 key 27 0
6000 quit 0 0
]=])
elseif(Route STREQUAL "UnavailableVideo")
    set(actions "3000 quit 0 0\n")
elseif(Route STREQUAL "Snapshot")
    if(seed)
        set(actions [=[
6000 key 111 1
6300 key 111 0
26000 capture saved.bmp 0
26100 key 13 1
26500 key 13 0
27000 key 112 1
27400 key 112 0
27600 key 100 1
28400 key 100 0
28500 capture paused.bmp 0
28800 capture paused-again.bmp 0
29000 key 111 1
29400 key 111 0
29500 key 13 1
29800 key 13 0
30000 key 100 1
31200 key 100 0
]=])
    else()
        set(actions [=[
7000 key 13 1
7500 key 13 0
26000 capture saved.bmp 0
27000 key 112 1
27400 key 112 0
28500 key 100 1
29700 key 100 0
]=])
    endif()
    string(APPEND actions [=[
33000 capture moved.bmp 0
34000 key 111 1
34500 key 111 0
35000 capture loaded.bmp 0
37000 key 27 1
37500 key 27 0
39000 capture exit.bmp 0
41000 quit 0 0
]=])
else()
    set(actions [=[
6000 capture title.bmp 0
7000 key 13 1
7500 key 13 0
26000 capture start.bmp 0
27000 key 100 1
27000 key 106 1
29000 capture right-run.bmp 0
29100 key 107 1
33000 capture jump.bmp 0
35000 key 107 0
35500 key 106 0
35500 key 100 0
36000 key 97 1
36600 key 97 0
38000 capture before-left.bmp 0
39000 capture release.bmp 0
42000 capture stopped.bmp 0
44000 key 27 1
44500 key 27 0
46000 capture exit.bmp 0
48000 quit 0 0
]=])
endif()
file(WRITE "${output}/input.script" "${actions}")
set(timeout 60)
if(Route STREQUAL "Snapshot")
    set(timeout 50)
endif()
dosbox_probe_run(probe.conf "${timeout}")
if(NOT EXISTS "${output}/exit.ok")
    message(FATAL_ERROR "Actual EXE did not return to DOS")
endif()
file(READ "${output}/probe.log" probe_log)
message("${probe_log}")
set(startup_failed FALSE)
if(EXISTS "${output}/fail.ok")
    file(READ "${output}/fail.ok" failure)
    if(failure MATCHES "MYSMB_STARTUP_FAILED")
        set(startup_failed TRUE)
    endif()
endif()
if(Route STREQUAL "Device")
    if(startup_failed OR NOT EXISTS "${output}/device.ok")
        message(FATAL_ERROR "Device lifecycle route failed")
    endif()
    file(READ "${output}/device.ok" receipt)
    message("${receipt}")
elseif(Route STREQUAL "UnavailableVideo")
    if(NOT startup_failed)
        message(FATAL_ERROR "Unavailable graphics did not fail safely")
    endif()
    message(STATUS "Unavailable video returned failure to DOS safely")
else()
    find_program(python NAMES python REQUIRED)
    set(verifier VerifyDosBoxIoReceipt.py)
    if(Route STREQUAL "Snapshot")
        set(verifier VerifyDosBoxSnapshotReceipt.py)
    elseif(Route STREQUAL "Text")
        set(verifier VerifyDosBoxTextReceipt.py)
    endif()
    execute_process(COMMAND "${python}" -B "${CMAKE_CURRENT_LIST_DIR}/${verifier}" "${output}"
        COMMAND_ERROR_IS_FATAL ANY)
endif()
