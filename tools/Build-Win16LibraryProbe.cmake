cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/.." ABSOLUTE)
include("${CMAKE_CURRENT_LIST_DIR}/Legacy16Build.cmake")
if(NOT DEFINED MemoryModel)
    set(MemoryModel L)
endif()
if(NOT MemoryModel MATCHES "^(S|L)$")
    message(FATAL_ERROR "MemoryModel must be S or L")
endif()
if(NOT DEFINED ToolchainDirectory)
    set(ToolchainDirectory "${CMAKE_CURRENT_LIST_DIR}/dos16")
endif()
file(REAL_PATH "${ToolchainDirectory}" toolchain)
set(Compiler "${toolchain}/cl16.exe")
set(linker "${toolchain}/link16.exe")
foreach(variable SdkIncludeDirectory WindowsLibrary RuntimeLibrary)
    if(NOT EXISTS "${${variable}}")
        message(FATAL_ERROR "Provide an existing -D${variable}=<path>")
    endif()
    file(REAL_PATH "${${variable}}" ${variable})
endforeach()
if(NOT OutputDirectory)
    message(FATAL_ERROR "Provide -DOutputDirectory=<directory below build>")
endif()
legacy_probe_output("${OutputDirectory}" output)
file(MAKE_DIRECTORY "${output}")
if(LinkOnly)
    execute_process(COMMAND "${linker}" /nologo /NOE /NOD /ALIGN:16 "@neutral.rsp"
        WORKING_DIRECTORY "${output}" INPUT_FILE NUL COMMAND_ERROR_IS_FATAL ANY)
    return()
endif()
set(sources test/lib/win16/host_native_probe.c
    src/lib/win16/host.c src/lib/win16/dib.c src/lib/win16/text.c src/lib/win16/audio.c
    src/lib/win16/file.c src/lib/win16/file_replace.c src/lib/kvm/video.c src/lib/kvm/color.c
    src/lib/kvm/pointer.c src/lib/kvm/windows_key.c)
set(index 0)
foreach(source IN LISTS sources)
    set(object "unit${index}.obj")
    legacy_compile("Neutral Win16 probe" /nologo "/A${MemoryModel}" /G2sw /Gs
        /D MYGAMES_WIN16_TARGET /W3 /c "/Fo${object}" /I "${SdkIncludeDirectory}"
        /I "${repository}/src/lib" "${repository}/${source}")
    list(APPEND objects "${object}")
    math(EXPR index "${index} + 1")
endforeach()
file(CONFIGURE OUTPUT "${output}/neutral.def" NEWLINE_STYLE CRLF @ONLY CONTENT [=[
NAME NEUTRAL
EXETYPE WINDOWS
CODE PRELOAD MOVEABLE DISCARDABLE
DATA PRELOAD MOVEABLE MULTIPLE
HEAPSIZE 4096
STACKSIZE 8192
EXPORTS
 MygamesWin16WndProc @1
]=])
string(JOIN "+\n" object_rows ${objects})
file(TO_NATIVE_PATH "${WindowsLibrary}" windows)
file(TO_NATIVE_PATH "${RuntimeLibrary}" runtime)
file(CONFIGURE OUTPUT "${output}/neutral.rsp" NEWLINE_STYLE CRLF @ONLY CONTENT
    "${object_rows}\nneutral.exe\nneutral.map\n${windows}+\n${runtime}\nneutral.def;\n")
