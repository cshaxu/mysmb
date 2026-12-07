cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/.." ABSOLUTE)
include("${CMAKE_CURRENT_LIST_DIR}/Legacy16Build.cmake")
set(source_root "${repository}/src/app-mario")

if(NOT DEFINED InstructionSet)
    set(InstructionSet 286)
endif()
if(InstructionSet STREQUAL "8086")
    set(cpu /G0sw)
elseif(InstructionSet STREQUAL "286")
    set(cpu /G2sw)
else()
    message(FATAL_ERROR "InstructionSet must be 286 or 8086")
endif()
if(CompileOnly AND LinkOnly)
    message(FATAL_ERROR "CompileOnly and LinkOnly are mutually exclusive")
endif()
if(NOT OutputDirectory)
    message(FATAL_ERROR "Set -DOutputDirectory=<directory below build>")
endif()
file(REAL_PATH "${OutputDirectory}" output)
file(REAL_PATH "${repository}/build" build_root)
cmake_path(IS_PREFIX build_root "${output}" NORMALIZE below_build)
if(NOT below_build OR output STREQUAL build_root)
    message(FATAL_ERROR "Win16 intermediates must be below build")
endif()
foreach(input Compiler Linker SdkIncludeDirectory WindowsLibrary RuntimeLibrary DosStub RomPath)
    if(NOT EXISTS "${${input}}")
        message(FATAL_ERROR "Provide an existing -D${input}=<path>")
    endif()
    file(REAL_PATH "${${input}}" ${input})
endforeach()
file(MAKE_DIRECTORY "${output}")

if(NOT LinkOnly)
    find_program(python NAMES python REQUIRED)
    set(generated "${output}/local-rom")
    foreach(generator smb_rom_codegen smb_title_codegen)
        legacy_run("${generator}" "${python}" -B "${CMAKE_CURRENT_LIST_DIR}/${generator}.py"
            --rom "${RomPath}" --output "${generated}")
    endforeach()
    file(GLOB_RECURSE sources "${source_root}/core/*.c")
    foreach(relative IN ITEMS
        kvm/ppu/state.c kvm/ppu/frame.c kvm/ppu/frame_cache.c
        kvm/io/palette_expand.c kvm/io/palette_pairs.c kvm/io/input_latch.c
        kvm/io/control.c kvm/io/audio_renderer.c kvm/io/snapshot.c
        kvm/io/snapshot_store.c kvm/io/snapshot_keys.c kvm/io/file/snapshot_files.c
        kvm/io/file/executable_path.c kvm/io/color.c kvm/app/game_io.c
        kvm/app/game_snapshot.c kvm/text/observer_snapshot.c kvm/app/input_mapping.c
        kvm/platform/win16/main_win16.c)
        list(APPEND sources "${source_root}/${relative}")
    endforeach()
    set(lib "${repository}/src/lib")
    list(APPEND sources "${lib}/kvm/color.c" "${lib}/kvm/windows_key.c" "${lib}/win16/host.c"
        "${generated}/smb1_local_rom.c" "${generated}/smb1_local_title.c"
        "${lib}/win16/dib.c" "${lib}/win16/text.c" "${lib}/kvm/pointer.c"
        "${lib}/kvm/video.c" "${lib}/kvm/glyph.c" "${source_root}/kvm/platform/win16/scheduler.c")
    foreach(name elements compact_elements layout actor_scene background_scene caption_scene scene)
        list(APPEND sources "${source_root}/kvm/text/${name}.c")
    endforeach()
    list(APPEND sources "${lib}/win16/audio.c" "${lib}/win16/file.c" "${lib}/win16/file_replace.c")

    set(entry src_app_mario_kvm_platform_win16_main_win16.obj)
    set(members)
    foreach(source IN LISTS sources)
        file(RELATIVE_PATH relative "${repository}" "${source}")
        string(REGEX REPLACE "[/\\\\-]" "_" object "${relative}")
        string(REGEX REPLACE "\\.c$" ".obj" object "${object}")
        set(render_flags)
        if(relative MATCHES "^src/app-mario/kvm/(ppu/frame(_cache)?|io/palette_(expand|pairs))\\.c$"
           OR relative STREQUAL "src/lib/win16/dib.c")
            set(render_flags /Ox /On /Ow)
        endif()
        legacy_compile("Compile ${relative}" /nologo /AL "${cpu}" /Gs /D MYGAMES_WIN16_TARGET
            /W3 ${render_flags} /c "/Fo${object}" /I "${SdkIncludeDirectory}"
            /I "${source_root}" /I "${source_root}/kvm" /I "${lib}" /I "${generated}" "${source}")
        if(NOT object STREQUAL entry)
            list(APPEND members "${object}")
        endif()
    endforeach()
    legacy_group_objects(w16grp groups ${members})
    string(JOIN "+\r\n" objects "${entry}" ${groups})
    file(TO_NATIVE_PATH "${WindowsLibrary}" windows_library)
    file(TO_NATIVE_PATH "${RuntimeLibrary}" runtime_library)
    file(WRITE "${output}/mysmb-win16.def"
        "NAME MYSMB\r\nEXETYPE WINDOWS\r\nSTUB 'dos-stub.exe'\r\n"
        "CODE PRELOAD MOVEABLE DISCARDABLE\r\nDATA PRELOAD MOVEABLE MULTIPLE\r\n"
        "HEAPSIZE 4096\r\nSTACKSIZE 16384\r\nEXPORTS\r\n MygamesWin16WndProc @1\r\n")
    file(WRITE "${output}/mysmb-win16.rsp" "${objects}\r\nmysmb16.exe\r\nmysmb16.map\r\n"
        "${windows_library}+\r\n${runtime_library}\r\nmysmb-win16.def;\r\n")
endif()
if(NOT DosStub STREQUAL "${output}/dos-stub.exe")
    file(COPY_FILE "${DosStub}" "${output}/dos-stub.exe")
endif()
if(NOT CompileOnly)
    find_program(node NAMES node REQUIRED)
    legacy_run("Win16 link" "${Linker}" /nologo /NOE /NOD /MAP /ALIGN:16 /SEGMENTS:2048 "@mysmb-win16.rsp")
    legacy_run("Win16 MZ preservation" "${node}" "${CMAKE_CURRENT_LIST_DIR}/bind_win16_mz.mjs"
        --stub dos-stub.exe --hybrid mysmb16.exe --repair)
endif()
