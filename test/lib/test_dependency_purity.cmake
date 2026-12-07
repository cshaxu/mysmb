cmake_minimum_required(VERSION 3.20)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/../.." ABSOLUTE)

function(check_owner family include_prefix allowed_headers)
    set(owner "${repository}/src/lib/${family}")
    file(GLOB direct_sources "${owner}/*.c" "${owner}/*.h")
    if(NOT direct_sources)
        message(FATAL_ERROR "Missing library owner: ${family}")
    endif()
    file(READ "${owner}/CMakeLists.txt" build_file)
    if(build_file MATCHES "src/app-|test/app-|mysmb_core|mysmb_game|MYSMB_ROM")
        message(FATAL_ERROR "Library build depends on application: ${family}")
    endif()

    file(GLOB_RECURSE sources "${owner}/*.c" "${owner}/*.h")
    foreach(source IN LISTS sources)
        file(RELATIVE_PATH relative "${repository}" "${source}")
        file(READ "${source}" content)
        string(REGEX MATCHALL "(^|\n)[ \t\r]*#[ \t]*include[ \t]*[<\"][^>\"\r\n]+"
            includes "${content}")
        foreach(include IN LISTS includes)
            string(REGEX REPLACE [=[^[^<"]*[<"]]=] "" header "${include}")
            if(NOT header MATCHES "${include_prefix}" AND
               NOT header IN_LIST allowed_headers)
                message(FATAL_ERROR "${relative}: ${family} imports ${header}")
            endif()
        endforeach()
        foreach(token IN LISTS ARGN)
            string(FIND "${content}" "${token}" found)
            if(NOT found EQUAL -1)
                message(FATAL_ERROR "${relative}: ${family} leaks ${token}")
            endif()
        endforeach()
    endforeach()
endfunction()

check_owner(kvm "^kvm/" ""
    MYSMB_ mysmb_ HWND "int86(" waveOut "struct mysmb_game")
check_owner(dos16 "^(dos16|kvm)/" "string.h;dos.h;conio.h;stdio.h;errno.h;stdlib.h"
    MYSMB_ mysmb_ "struct mysmb_game" core/ ppu/)
check_owner(win16 "^(win16|kvm)/" "windows.h;mmsystem.h;string.h;stdio.h;errno.h"
    MYSMB_ mysmb_ core/ ppu/ app-mario/ app-mine/)
check_owner(win32 "^(win32|kvm)/" "windows.h;mmsystem.h;tlhelp32.h;string.h;stddef.h"
    MYSMB_ mysmb_ "struct mysmb_game" core/ ppu/)
message(STATUS "KVM/DOS16/Win16/Win32 dependency purity: passed")
