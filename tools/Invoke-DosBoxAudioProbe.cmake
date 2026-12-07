cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/.." ABSOLUTE)
include("${CMAKE_CURRENT_LIST_DIR}/Legacy16Build.cmake")
include("${CMAKE_CURRENT_LIST_DIR}/DosBoxProbe.cmake")

foreach(variable Compiler DosLinker RuntimeDirectory)
    if(NOT EXISTS "${${variable}}")
        message(FATAL_ERROR "Provide an existing -D${variable}=<path>")
    endif()
    file(REAL_PATH "${${variable}}" ${variable})
endforeach()
if(NOT EXISTS "${DosBoxDirectory}/DOSBox.exe")
    message(FATAL_ERROR "Provide -DDosBoxDirectory containing DOSBox.exe")
endif()
file(REAL_PATH "${DosBoxDirectory}/DOSBox.exe" dosbox)
if(NOT OutputDirectory)
    message(FATAL_ERROR "Set -DOutputDirectory=<directory below build>")
endif()
legacy_probe_output("${OutputDirectory}" output)
get_filename_component(runtime_include "${RuntimeDirectory}/../INC" ABSOLUTE)
set(app "${repository}/src/app-mario")
set(lib "${repository}/src/lib")
set(flags /nologo /AL /Gs /D MYSMB_DOS16_TARGET)
set(includes /I "${app}" /I "${app}/kvm" /I "${lib}" /I "${runtime_include}")
file(MAKE_DIRECTORY "${output}")
legacy_compile("Audio probe" ${flags} /c /Foprobe.obj ${includes}
    "${repository}/test/app-mario/kvm/platform/dos16/dos16_audio_device_probe.c")
legacy_compile("Audio device service" ${flags} /c /Foaudio.obj ${includes} "${lib}/dos16/pcm.c")
legacy_compile("Mario audio renderer" ${flags} /c /Fopcm.obj ${includes} "${app}/kvm/io/audio_renderer.c")
legacy_compile("Mario DOS audio" ${flags} /c /Foaudiodos.obj ${includes} "${app}/kvm/platform/dos16/dos_audio_dos.c")
legacy_compile("Sound Blaster hardware" /nologo /AL /Gs /D MYGAMES_DOS16_TARGET /c /Fohw.obj
    /I "${lib}" /I "${runtime_include}" "${lib}/dos16/pcm_dos.c")
file(COPY_FILE "${RuntimeDirectory}/LLIBCE.LIB" "${output}/RT.LIB")
file(COPY_FILE "${RuntimeDirectory}/LVARSTCK.OBJ" "${output}/stack.obj")
file(WRITE "${output}/LINK.RSP"
    "probe.obj+\r\naudio.obj+\r\npcm.obj+\r\naudiodos.obj+\r\nhw.obj+\r\n"
    "stack.obj,\r\naudio.exe,\r\naudio.map,\r\nRT.LIB;\r\n")
dosbox_probe_link("${DosLinker}" LINK.RSP AUDIO.EXE)
file(REMOVE "${output}/AUDIO.OK" "${output}/AUDIO.ERR")
file(WRITE "${output}/AUDIO.BAT" [=[@echo off
AUDIO.EXE
if errorlevel 2 goto submit_failed
if errorlevel 1 goto open_failed
echo BLASTER-DSP-DMA-IRQ > AUDIO.OK
goto done
:submit_failed
echo AUDIO-SUBMIT-FAILED > AUDIO.ERR
goto done
:open_failed
echo AUDIO-OPEN-FAILED > AUDIO.ERR
:done
exit
]=])
# The run uses the installed emulator configuration for its SB16 device.
file(WRITE "${output}/RUN.CONF" "[autoexec]\nmount c \"${output}\"\nc:\naudio.bat\nexit\n")
dosbox_probe_run(RUN.CONF 30)
if(NOT EXISTS "${output}/AUDIO.OK")
    set(detail "no receipt")
    if(EXISTS "${output}/AUDIO.ERR")
        file(READ "${output}/AUDIO.ERR" detail)
        string(STRIP "${detail}" detail)
    endif()
    message(FATAL_ERROR "DOS audio device probe failed: ${detail}")
endif()
file(READ "${output}/AUDIO.OK" receipt)
string(STRIP "${receipt}" receipt)
message(STATUS "${receipt}")
