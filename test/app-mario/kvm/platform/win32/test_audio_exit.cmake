cmake_minimum_required(VERSION 3.20)
execute_process(
    COMMAND "${PROGRAM}" --held-exit
    TIMEOUT 4
    RESULT_VARIABLE result
    OUTPUT_VARIABLE stdout
    ERROR_VARIABLE stderr)
if(NOT result STREQUAL "0" OR
   NOT stdout MATCHES "host-restored; driver-storage-retained; exceptional-exit")
    message(FATAL_ERROR "Exceptional audio exit failed (${result})\n${stdout}\n${stderr}")
endif()
