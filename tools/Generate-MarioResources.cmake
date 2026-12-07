cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/.." ABSOLUTE)
include("${CMAKE_CURRENT_LIST_DIR}/Legacy16Build.cmake")

if(NOT OutputDirectory OR NOT EXISTS "${RomPath}" OR IS_DIRECTORY "${RomPath}")
    message(FATAL_ERROR "Provide -DRomPath=<local iNES file> and -DOutputDirectory=<directory below build>")
endif()
legacy_probe_output("${OutputDirectory}" output)
if(NOT DEFINED Resource)
    set(Resource All)
endif()
if(NOT Resource MATCHES "^(Rom|Title|All)$")
    message(FATAL_ERROR "Resource must be Rom, Title or All")
endif()
file(SIZE "${RomPath}" size)
if(NOT size EQUAL 40976)
    message(FATAL_ERROR "Expected a 32 KiB PRG plus 8 KiB CHR iNES image")
endif()
file(READ "${RomPath}" image HEX)
if(NOT image MATCHES "^4e45531a")
    message(FATAL_ERROR "Missing iNES signature")
endif()
if(NOT image MATCHES "^4e45531a0201")
    message(FATAL_ERROR "Expected iNES PRG=2 and CHR=1")
endif()
if(NOT image MATCHES "^4e45531a02010.0.")
    message(FATAL_ERROR "Only Mapper 0/NROM is supported")
endif()
string(TOUPPER "${image}" image)
file(MAKE_DIRECTORY "${output}")

function(format_array name file_offset length result)
    math(EXPR offset "${file_offset} * 2")
    math(EXPR hex_count "${length} * 2")
    string(SUBSTRING "${image}" "${offset}" "${hex_count}" bytes)
    string(REGEX REPLACE "([0-9A-F][0-9A-F])" "0x\\1, " values "${bytes}")
    string(LENGTH "${values}" count)
    set(cursor 0)
    set(lines "const unsigned char ${name}[${length}] = {\n")
    while(cursor LESS count)
        string(SUBSTRING "${values}" "${cursor}" 72 row)
        math(EXPR cursor "${cursor} + 72")
        if(cursor LESS count)
            string(REGEX REPLACE " $" "" row "${row}")
        else()
            string(REGEX REPLACE ", $" "" row "${row}")
        endif()
        string(APPEND lines "    ${row}\n")
    endwhile()
    string(APPEND lines "};\n\n")
    set("${result}" "${lines}" PARENT_SCOPE)
endfunction()

if(Resource MATCHES "^(All|Rom)$")
    format_array(mysmb_local_prg 16 32768 prg)
    format_array(mysmb_local_chr 32784 8192 chr)
    file(CONFIGURE OUTPUT "${output}/smb1_local_rom.h" NEWLINE_STYLE CRLF @ONLY CONTENT [=[
#ifndef MYSMB_LOCAL_ROM_H
#define MYSMB_LOCAL_ROM_H

#define MYSMB_LOCAL_PRG_SIZE 32768U
#define MYSMB_LOCAL_CHR_SIZE 8192U

extern const unsigned char mysmb_local_prg[MYSMB_LOCAL_PRG_SIZE];
extern const unsigned char mysmb_local_chr[MYSMB_LOCAL_CHR_SIZE];

#endif
]=])
    file(CONFIGURE OUTPUT "${output}/smb1_local_rom.c" NEWLINE_STYLE LF @ONLY CONTENT
        "#include \"smb1_local_rom.h\"\n\n${prg}${chr}")
    file(SHA256 "${RomPath}" digest)
    file(CONFIGURE OUTPUT "${output}/smb1_local_map.txt" NEWLINE_STYLE CRLF @ONLY CONTENT [=[
format=mysmb-local-nrom-map-v1
sha256=@digest@
cpu:8000-FFFF=prg[0000-7FFF]
ppu:0000-1FFF=chr[0000-1FFF]
vector:nmi=prg[7FFA-7FFB]
vector:reset=prg[7FFC-7FFD]
vector:irq=prg[7FFE-7FFF]
]=])
endif()
if(Resource MATCHES "^(All|Title)$")
    math(EXPR title_offset "16 + 32768 + 0x1ec0")
    math(EXPR icon_offset "16 + 0x031d")
    format_array(mysmb_local_title_data "${title_offset}" 314 title)
    format_array(mysmb_local_title_icon_data "${icon_offset}" 8 icon)
    file(CONFIGURE OUTPUT "${output}/smb1_local_title.h" NEWLINE_STYLE CRLF @ONLY CONTENT [=[
#ifndef MYSMB_LOCAL_TITLE_H
#define MYSMB_LOCAL_TITLE_H

#define MYSMB_LOCAL_TITLE_DATA_SIZE 314U
#define MYSMB_LOCAL_TITLE_ICON_DATA_SIZE 8U

extern const unsigned char mysmb_local_title_data[MYSMB_LOCAL_TITLE_DATA_SIZE];

extern const unsigned char mysmb_local_title_icon_data[MYSMB_LOCAL_TITLE_ICON_DATA_SIZE];

#endif
]=])
    file(CONFIGURE OUTPUT "${output}/smb1_local_title.c" NEWLINE_STYLE LF @ONLY CONTENT
        "#include \"smb1_local_title.h\"\n\n${title}\n${icon}")
endif()
