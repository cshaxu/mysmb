function(dosbox_probe_run config timeout)
    execute_process(COMMAND "${CMAKE_COMMAND}" -E env SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy
        "${dosbox}" -noconsole -conf "${config}"
        WORKING_DIRECTORY "${output}" TIMEOUT "${timeout}" COMMAND_ERROR_IS_FATAL ANY)
endfunction()

function(dosbox_probe_link linker response executable)
    file(COPY_FILE "${linker}" "${output}/LINK.EXE")
    file(REMOVE "${output}/LINK.DON" "${output}/${executable}")
    file(WRITE "${output}/LINK.BAT"
        "@echo off\r\nLINK /NOE @${response} > LINK.LOG\r\n"
        "if errorlevel 1 echo 1 > LINK.DON\r\n"
        "if not errorlevel 1 echo 0 > LINK.DON\r\nexit\r\n")
    file(WRITE "${output}/LINK.CONF" "[sdl]
fullscreen=false
output=surface
waitonerror=false
mapperfile=mapper-probe-link.map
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
    dosbox_probe_run(LINK.CONF 60)
    if(NOT EXISTS "${output}/LINK.DON" OR NOT EXISTS "${output}/${executable}")
        message(FATAL_ERROR "DOSBox linker did not produce the executable and receipt")
    endif()
    file(READ "${output}/LINK.DON" result)
    string(STRIP "${result}" result)
    if(NOT result STREQUAL "0")
        message(FATAL_ERROR "DOSBox linker failed")
    endif()
endfunction()
