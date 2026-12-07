cmake_minimum_required(VERSION 3.21)

if(NOT EXISTS "${Target}" OR IS_DIRECTORY "${Target}" OR NOT PublishArguments)
    message(FATAL_ERROR "Expected an existing publication target and publisher arguments")
endif()

# On Windows the read-only inherited stdin handle denies file replacement
# while leaving the publisher free to read and back up the existing image.
execute_process(COMMAND "${CMAKE_COMMAND}" ${PublishArguments}
    INPUT_FILE "${Target}" TIMEOUT 15 RESULT_VARIABLE result)
if(NOT result STREQUAL "0")
    message(FATAL_ERROR "Publisher under file sharing returned ${result}")
endif()
