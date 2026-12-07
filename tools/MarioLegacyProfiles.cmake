# Shared invocation for the standalone 8086 and full Mario build drivers.
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/.." ABSOLUTE)
foreach(input SdkIncludeDirectory WindowsLibrary RuntimeLibrary RomPath)
    if(NOT DEFINED ${input} OR NOT EXISTS "${${input}}")
        message(FATAL_ERROR "Provide an existing -D${input}=<path>")
    endif()
    file(REAL_PATH "${${input}}" ${input})
endforeach()
if(NOT IS_DIRECTORY "${SdkIncludeDirectory}")
    message(FATAL_ERROR "SdkIncludeDirectory must be a directory")
endif()
foreach(input WindowsLibrary RuntimeLibrary RomPath)
    if(IS_DIRECTORY "${${input}}")
        message(FATAL_ERROR "${input} must be a file")
    endif()
endforeach()
if(NOT DEFINED ToolchainDirectory)
    set(ToolchainDirectory "${CMAKE_CURRENT_LIST_DIR}/dos16")
endif()
file(REAL_PATH "${ToolchainDirectory}" ToolchainDirectory)
foreach(tool cl16.exe link16.exe)
    if(NOT EXISTS "${ToolchainDirectory}/${tool}")
        message(FATAL_ERROR "Missing legacy compiler tool: ${ToolchainDirectory}/${tool}")
    endif()
endforeach()
find_program(powershell powershell.exe REQUIRED)
find_program(python python REQUIRED)

function(run_mario_step label)
    execute_process(COMMAND ${ARGN} WORKING_DIRECTORY "${repository}"
        RESULT_VARIABLE result)
    if(NOT result STREQUAL "0")
        message(FATAL_ERROR "${label} failed (${result})")
    endif()
endfunction()

function(build_mario_legacy suffix dos_isa windows_isa)
    set(dos "${repository}/build/${suffix}c")
    set(windows "${repository}/build/${suffix}w")
    set(legacy "${powershell}" -NoProfile -ExecutionPolicy Bypass -File)
    set(compiler
        -Compiler "${ToolchainDirectory}/cl16.exe"
        -Linker "${ToolchainDirectory}/link16.exe")
    run_mario_step("${suffix} DOS build"
        ${legacy} "${CMAKE_CURRENT_FUNCTION_LIST_DIR}/Build-OpenNt16Dos.ps1"
        ${compiler} -IncludeDirectory "${repository}/src/app-mario"
        -SourceRoot "${repository}/src/app-mario"
        -RuntimeDirectory "${ToolchainDirectory}/runtime/LIB"
        -OutputDirectory "${dos}" -RomPath "${RomPath}" -InstructionSet "${dos_isa}")
    run_mario_step("${suffix} Win16 build"
        "${CMAKE_COMMAND}" "-DCompiler=${ToolchainDirectory}/cl16.exe"
        "-DLinker=${ToolchainDirectory}/link16.exe" "-DSdkIncludeDirectory=${SdkIncludeDirectory}"
        "-DWindowsLibrary=${WindowsLibrary}" "-DRuntimeLibrary=${RuntimeLibrary}"
        "-DDosStub=${dos}/mysmb-dos16.exe" "-DRomPath=${RomPath}"
        "-DOutputDirectory=${windows}" "-DInstructionSet=${windows_isa}"
        -P "${CMAKE_CURRENT_FUNCTION_LIST_DIR}/Build-OpenNt16Windows.cmake")
    if(dos_isa STREQUAL "8086")
        set(audit "${python}" -B "${CMAKE_CURRENT_FUNCTION_LIST_DIR}/Audit-Dos16Isa.py")
        run_mario_step("8086 DOS inventory" ${audit} --directory "${dos}" --output "${dos}/isa.json")
        run_mario_step("8086 Win16 inventory" ${audit} --ne "${windows}/mysmb16.exe"
            --output "${windows}/isa.json")
        foreach(directory "${dos}" "${windows}")
            file(READ "${directory}/isa.json" receipt)
            string(JSON count GET "${receipt}" candidateCount)
            if(NOT count STREQUAL "0")
                message(FATAL_ERROR "Unresolved post-8086 executable-code candidates: ${directory}")
            endif()
        endforeach()
    endif()
endfunction()
