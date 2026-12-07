cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/.." ABSOLUTE)
include("${CMAKE_CURRENT_LIST_DIR}/Legacy16Build.cmake")

if(NOT Probe MATCHES "^(Input|Device|NativeVideo)$")
    message(FATAL_ERROR "Set -DProbe=Input, Device or NativeVideo")
endif()
foreach(path Compiler Linker ProductDirectory RuntimeDirectory)
    if(NOT EXISTS "${${path}}")
        message(FATAL_ERROR "Provide an existing -D${path}=<path>")
    endif()
    file(REAL_PATH "${${path}}" ${path})
endforeach()
if(NOT OutputDirectory)
    message(FATAL_ERROR "Set -DOutputDirectory=<directory below build>")
endif()
file(TO_CMAKE_PATH "${OutputDirectory}" output)
cmake_path(ABSOLUTE_PATH output NORMALIZE)
set(build_root "${repository}/build")
cmake_path(IS_PREFIX build_root "${output}" NORMALIZE below_build)
if(NOT below_build OR output STREQUAL build_root)
    message(FATAL_ERROR "Probe output must be below build")
endif()
if(EXISTS "${build_root}")
    file(REAL_PATH "${build_root}" real_build)
    set(ancestor "${output}")
    while(NOT EXISTS "${ancestor}")
        cmake_path(GET ancestor PARENT_PATH ancestor)
    endwhile()
    file(REAL_PATH "${ancestor}" real_ancestor)
    cmake_path(IS_PREFIX real_build "${real_ancestor}" NORMALIZE ancestor_below_build)
    if(NOT real_build STREQUAL build_root OR NOT ancestor_below_build)
        message(FATAL_ERROR "Probe output must resolve below build")
    endif()
endif()
if(Probe STREQUAL "NativeVideo")
    if(NOT EXISTS "${DosBoxDirectory}/DOSBox.exe")
        message(FATAL_ERROR "Provide -DDosBoxDirectory containing DOSBox.exe")
    endif()
    file(REAL_PATH "${DosBoxDirectory}/DOSBox.exe" dosbox)
endif()

get_filename_component(runtime_include "${RuntimeDirectory}/../INC" ABSOLUTE)
set(source "${repository}/src/app-mario")
set(fixtures "${repository}/test/app-mario/kvm/platform/dos16")
set(flags /nologo /AL /Gs /D MYSMB_DOS16_TARGET)
set(includes /I "${source}" /I "${source}/kvm"
    /I "${repository}/src/lib" /I "${runtime_include}")
file(MAKE_DIRECTORY "${output}")
file(COPY_FILE "${RuntimeDirectory}/LVARSTCK.OBJ" "${output}/stack.obj")
set(runtime "${RuntimeDirectory}/LLIBCE.LIB")
if(Probe STREQUAL "Input")
    set(executable input)
    set(object probe.obj)
    set(fixture dos16_input_progress_probe.c)
    list(APPEND flags /D MYSMB_LOCAL_TITLE)
    list(APPEND includes /I "${ProductDirectory}/local-rom")
    file(GLOB libraries RELATIVE "${ProductDirectory}" "${ProductDirectory}/smbgrp*.lib")
    if(NOT libraries)
        message(FATAL_ERROR "No product libraries found")
    endif()
    foreach(library IN LISTS libraries)
        file(COPY_FILE "${ProductDirectory}/${library}" "${output}/${library}")
    endforeach()
    set(dependencies ${libraries})
else()
    list(APPEND flags /D MYGAMES_DOS16_TARGET)
    if(Probe STREQUAL "Device")
        set(executable device)
        set(fixture dos16_video_lifecycle_probe.c)
    else()
        set(executable native)
        set(fixture dos16_native_video_probe.c)
    endif()
    set(object "${executable}.obj")
    # The two video fixtures exercise the same device boundary.
    set(members
        kvm_platform_dos16_devices.c kvm_platform_dos16_keyboard.c
        dos16_raw_keyboard.obj dos16_pit_clock.obj dos16_text_cells.obj
        dos16_host.obj dos16_command_line.obj dos16_video_mode.obj dos16_vga.obj
        kvm_color.obj kvm_glyph.obj kvm_video.obj kvm_io_color.c
        kvm_io_pacing.c kvm_io_control.c kvm_text_elements.c kvm_text_layout.c
        kvm_ppu_frame.c kvm_ppu_frame_cache.c kvm_io_audio_renderer.c
        dos16_pcm.obj dos16_pcm_dos.obj kvm_platform_dos16_dos_audio_dos.c
        kvm_platform_dos16_planar_row.c kvm_io_planar_frame.c kvm_io_palette_expand.c
        kvm_platform_dos16_nibble_expand.c kvm_io_palette_pairs.c)
    set(index 0)
    foreach(member IN LISTS members)
        set(dependency "dep${index}.obj")
        file(COPY_FILE "${ProductDirectory}/${member}" "${output}/${dependency}")
        list(APPEND dependencies "${dependency}")
        math(EXPR index "${index}+1")
    endforeach()
endif()
legacy_compile("${Probe} probe compilation" ${flags} /c "/Fo${object}"
    ${includes} "${fixtures}/${fixture}")
if(Probe STREQUAL "NativeVideo")
    file(COPY_FILE "${runtime}" "${output}/RT.LIB")
    set(runtime RT.LIB)
else()
    file(TO_NATIVE_PATH "${runtime}" runtime)
endif()
string(JOIN "+\r\n" objects "${object}" stack.obj ${dependencies})
file(WRITE "${output}/${executable}.rsp"
    "${objects}\r\n${executable}.exe\r\n${executable}.map\r\n${runtime}\r\n")
if(NOT Probe STREQUAL "NativeVideo")
    execute_process(COMMAND "${Linker}" /nologo /NOE /SEGMENTS:2048 "@${executable}.rsp"
        WORKING_DIRECTORY "${output}" INPUT_FILE NUL COMMAND_ERROR_IS_FATAL ANY)
    return()
endif()
file(COPY_FILE "${Linker}" "${output}/LINK.EXE")
file(REMOVE "${output}/LINK.DON" "${output}/native.exe")
file(WRITE "${output}/LINK.BAT"
    "@echo off\r\nLINK /NOE @NATIVE.RSP > LINK.LOG\r\n"
    "if errorlevel 1 echo 1 > LINK.DON\r\n"
    "if not errorlevel 1 echo 0 > LINK.DON\r\nexit\r\n")
file(WRITE "${output}/LINK.CONF" "[sdl]
fullscreen=false
output=surface
waitonerror=false
mapperfile=mapper-native-link.map
usescancodes=false
[dosbox]
machine=vgaonly
captures=.
memsize=16
[cpu]
core=auto
cycles=auto
[mixer]
nosound=true
[midi]
mpu401=none
mididevice=none
[autoexec]
mount c \"${output}\"
c:
LINK.BAT
exit
")
execute_process(COMMAND "${CMAKE_COMMAND}" -E env SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy
    "${dosbox}" -noconsole -conf LINK.CONF WORKING_DIRECTORY "${output}"
    TIMEOUT 60 COMMAND_ERROR_IS_FATAL ANY)
if(NOT EXISTS "${output}/LINK.DON" OR NOT EXISTS "${output}/native.exe")
    message(FATAL_ERROR "Native video probe link did not produce its receipt and executable")
endif()
file(READ "${output}/LINK.DON" result)
string(STRIP "${result}" result)
if(NOT result STREQUAL "0")
    message(FATAL_ERROR "Native video probe link failed")
endif()
