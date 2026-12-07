if(WIN32)
    add_test(NAME mysmb.product-packaging COMMAND "${CMAKE_COMMAND}"
        "-DNode=${MYGAMES_NODE_EXECUTABLE}"
        "-DOutput=${CMAKE_CURRENT_BINARY_DIR}/product-packaging-test"
        -P "${CMAKE_CURRENT_LIST_DIR}/test_product_packaging.cmake")
endif()
