cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/../.." ABSOLUTE)
file(MAKE_DIRECTORY "${repository}/build")
file(LOCK "${repository}/build/mario-packaging-test.lock" GUARD PROCESS TIMEOUT 90)
execute_process(COMMAND "${Node}" "${CMAKE_CURRENT_LIST_DIR}/test_product_packaging.js"
    "${Output}" "${CMAKE_COMMAND}" "${LockHelper}" RESULT_VARIABLE result)
if(NOT result STREQUAL "0")
    message(FATAL_ERROR "Mario packaging contract failed: ${result}")
endif()
