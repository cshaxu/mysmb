if(WIN32)
    add_executable(mysmb_packaging_lock_helper "${CMAKE_CURRENT_LIST_DIR}/packaging_lock_helper.c")
    if(MINGW)
        target_link_options(mysmb_packaging_lock_helper PRIVATE -municode)
    endif()
    add_test(NAME mysmb.product-packaging COMMAND "${CMAKE_COMMAND}"
        "-DNode=${MYGAMES_NODE_EXECUTABLE}"
        "-DLockHelper=$<TARGET_FILE:mysmb_packaging_lock_helper>"
        "-DOutput=${CMAKE_CURRENT_BINARY_DIR}/product-packaging-test"
        -P "${CMAKE_CURRENT_LIST_DIR}/test_product_packaging.cmake")
endif()
