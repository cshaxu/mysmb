cmake_minimum_required(VERSION 3.21)
get_filename_component(root "${CMAKE_CURRENT_LIST_DIR}/../../.." ABSOLUTE)
string(RANDOM LENGTH 12 arena_id)
set(arena "${root}/build/resource-fixture-${arena_id}")
set(tool "${root}/tools/Generate-MarioResources.cmake")
file(MAKE_DIRECTORY "${arena}")

function(invoke tag input resource expected)
    execute_process(COMMAND "${CMAKE_COMMAND}" "-DRomPath=${input}" "-DResource=${resource}"
        "-DOutputDirectory=${arena}/${tag}" -P "${tool}"
        RESULT_VARIABLE code OUTPUT_VARIABLE diagnostic ERROR_VARIABLE diagnostic)
    if(expected)
        if(NOT code EQUAL 0)
            message(FATAL_ERROR "${tag} generation failed: ${diagnostic}")
        endif()
    elseif(code EQUAL 0 OR EXISTS "${arena}/${tag}")
        message(FATAL_ERROR "${tag} accepted invalid input")
    endif()
endfunction()

# All bytes in the synthetic fixture are invented. The legacy ROM has no
# relationship to these values. PowerShell is not needed to write NUL bytes.
find_program(node NAMES node REQUIRED)
set(fixture "${arena}/synthetic.nes")
execute_process(COMMAND "${node}" -e [=[
const fs = require('node:fs');
const file = process.argv[1];
const image = Buffer.alloc(40976);
image.set([78, 69, 83, 26, 2, 1]);
image.fill(170, 16 + 0x031d, 16 + 0x031d + 8);
image.fill(187, 16 + 32768 + 0x1ec0, 16 + 32768 + 0x1ec0 + 314);
fs.writeFileSync(file, image);
for (const [tag, offset, value] of [['signature', 0, 0], ['banks', 4, 1], ['mapper', 7, 16]]) {
    const copy = Buffer.from(image);
    copy[offset] = value;
    fs.writeFileSync(file + '.' + tag, copy);
}
fs.writeFileSync(file + '.length', image.subarray(0, 20));
]=] "${fixture}" COMMAND_ERROR_IS_FATAL ANY)

invoke(valid "${fixture}" "${Resource}" TRUE)
if(Resource STREQUAL "Rom")
    file(READ "${arena}/valid/smb1_local_rom.c" generated)
    file(READ "${arena}/valid/smb1_local_map.txt" map)
    if(NOT generated MATCHES "mysmb_local_prg\\[32768\\]" OR
       NOT generated MATCHES "mysmb_local_chr\\[8192\\]" OR NOT map MATCHES "cpu:8000-FFFF")
        message(FATAL_ERROR "Invalid PRG/CHR declaration or address map")
    endif()
    foreach(tag signature banks mapper length)
        invoke("${tag}" "${fixture}.${tag}" Rom FALSE)
    endforeach()
elseif(Resource STREQUAL "Title")
    file(READ "${arena}/valid/smb1_local_title.c" generated)
    string(REPLACE "\n" "" generated "${generated}")
    if(NOT generated MATCHES "mysmb_local_title_data\\[314\\] = [{]    0xBB," OR
       NOT generated MATCHES "mysmb_local_title_icon_data\\[8\\] = [{]    0xAA,")
        message(FATAL_ERROR "Wrong title or icon offset")
    endif()
else()
    message(FATAL_ERROR "Unsupported fixture resource")
endif()
file(REMOVE_RECURSE "${arena}")
