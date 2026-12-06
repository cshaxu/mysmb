if(WIN32)
    add_test(NAME mysmb.product-packaging COMMAND ${Python3_EXECUTABLE}
        ${CMAKE_SOURCE_DIR}/test/app-mario/test_product_packaging.py
        --output ${CMAKE_CURRENT_BINARY_DIR}/product-packaging-test)
endif()
