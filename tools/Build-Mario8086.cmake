cmake_minimum_required(VERSION 3.20)
include("${CMAKE_CURRENT_LIST_DIR}/MarioLegacyProfiles.cmake")
build_mario_legacy(86 8086 8086)
message(STATUS "8086 products validated. Publish with cmake -P tools/Package-MySMB.cmake.")
