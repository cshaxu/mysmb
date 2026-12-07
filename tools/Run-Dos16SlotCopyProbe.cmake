cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/.." ABSOLUTE)
include("${CMAKE_CURRENT_LIST_DIR}/Legacy16Build.cmake")
foreach(input Probe DosBoxExecutable DosBoxConfiguration)
    if(NOT EXISTS "${${input}}" OR IS_DIRECTORY "${${input}}")
        message(FATAL_ERROR "Provide an existing -D${input}=<file>")
    endif()
    file(REAL_PATH "${${input}}" ${input})
endforeach()
if(NOT OutputDirectory)
    message(FATAL_ERROR "Provide -DOutputDirectory=<directory below build>")
endif()
legacy_probe_output("${OutputDirectory}" output)
file(MAKE_DIRECTORY "${output}")
file(SHA256 "${DosBoxConfiguration}" before)
file(COPY_FILE "${Probe}" "${output}/SPAN.EXE")
foreach(old COPY.LOG DONE REJECT FAILED)
    file(REMOVE "${output}/${old}")
endforeach()
file(CONFIGURE OUTPUT "${output}/RUN.BAT" NEWLINE_STYLE CRLF @ONLY CONTENT [=[
@echo off
SPAN.EXE
if errorlevel 2 goto failed
if errorlevel 1 goto rejected
echo done>DONE
goto end
:rejected
echo rejected>REJECT
goto end
:failed
echo failed>FAILED
:end
exit
]=])
file(WRITE "${output}/probe.conf" "[autoexec]\nmount c \"${output}\"\nc:\nRUN.BAT\nexit\n")
execute_process(COMMAND "${CMAKE_COMMAND}" -E env SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy
    "${DosBoxExecutable}" -conf "${DosBoxConfiguration}" -conf probe.conf -noconsole
    WORKING_DIRECTORY "${output}" TIMEOUT 180
    OUTPUT_FILE "${output}/host.log" ERROR_FILE "${output}/host.log" COMMAND_ERROR_IS_FATAL ANY)
file(SHA256 "${DosBoxConfiguration}" after)
if(NOT before STREQUAL after)
    message(FATAL_ERROR "DOSBox profile changed")
endif()
if(EXISTS "${output}/FAILED")
    message(FATAL_ERROR "Unexpected DOS fixture failure")
endif()
if(ExpectSpanRejection)
    if(NOT EXISTS "${output}/REJECT" OR EXISTS "${output}/DONE")
        message(FATAL_ERROR "Old callback must reject the first 17-row case")
    endif()
    message(STATUS "old_contract_span_rejection=1")
else()
    if(NOT EXISTS "${output}/DONE" OR EXISTS "${output}/REJECT")
        message(FATAL_ERROR "Valid full-span copy rejected")
    endif()
    file(READ "${output}/COPY.LOG" receipt)
    string(STRIP "${receipt}" receipt)
    if(NOT receipt STREQUAL "valid=36 invalid=9 optional_second=1 exact=1")
        message(FATAL_ERROR "Incomplete copy contract receipt")
    endif()
    message(STATUS "${receipt}")
endif()
