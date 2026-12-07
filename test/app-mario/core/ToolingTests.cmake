add_test(NAME mysmb.rom-codegen
         COMMAND "${CMAKE_COMMAND}" -DResource=Rom
                 -P "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_mario_resource_codegen.cmake")
add_test(NAME mysmb.asm-index
         COMMAND ${Python3_EXECUTABLE} ${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_asm_index.py)
add_test(NAME mysmb.enemy-data-bindings-synthetic
         COMMAND ${Python3_EXECUTABLE} -B ${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_enemy_data_audit.py)
add_test(NAME mysmb.boot-codegen
         COMMAND ${Python3_EXECUTABLE} ${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_boot_codegen.py)
add_test(NAME mysmb.title-codegen
         COMMAND "${CMAKE_COMMAND}" -DResource=Title
                 -P "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_mario_resource_codegen.cmake")
add_test(NAME mysmb.platform-purity
         COMMAND ${Python3_EXECUTABLE} ${CMAKE_SOURCE_DIR}/test/app-mario/kvm/app/test_platform_purity.py)
add_test(NAME mysmb.static-analysis
         COMMAND ${Python3_EXECUTABLE} ${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_static_analysis.py)
add_test(NAME mysmb.listing-layout
         COMMAND ${Python3_EXECUTABLE} ${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_listing_layout.py)
add_test(NAME mysmb.listing-reconcile
         COMMAND ${Python3_EXECUTABLE} ${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_listing_reconcile.py)
add_test(NAME mysmb.complete-analysis
         COMMAND ${Python3_EXECUTABLE} ${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_complete_analysis.py)
