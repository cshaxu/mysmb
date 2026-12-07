add_test(NAME mysmb.rom-codegen
         COMMAND "${CMAKE_COMMAND}" -DResource=Rom
                 -P "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_mario_resource_codegen.cmake")
add_test(NAME mysmb.asm-index
         COMMAND "${MYGAMES_NODE_EXECUTABLE}" --test "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_asm_index.js")
add_test(NAME mysmb.enemy-data-bindings-synthetic
         COMMAND "${MYGAMES_NODE_EXECUTABLE}" --test "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_enemy_data_audit.js")
add_test(NAME mysmb.title-codegen
         COMMAND "${CMAKE_COMMAND}" -DResource=Title
                 -P "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_mario_resource_codegen.cmake")
add_test(NAME mysmb.platform-purity
         COMMAND "${CMAKE_COMMAND}" -P "${CMAKE_SOURCE_DIR}/test/app-mario/kvm/app/test_platform_purity.cmake")
add_test(NAME mysmb.static-analysis
         COMMAND "${MYGAMES_NODE_EXECUTABLE}" --test "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_static_analysis.js")
add_test(NAME mysmb.listing-layout
         COMMAND "${MYGAMES_NODE_EXECUTABLE}" --test "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_listing_layout.js")
add_test(NAME mysmb.listing-reconcile
         COMMAND "${MYGAMES_NODE_EXECUTABLE}" --test "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_listing_reconcile.js")
add_test(NAME mysmb.complete-analysis
         COMMAND "${MYGAMES_NODE_EXECUTABLE}" --test "${CMAKE_SOURCE_DIR}/test/app-mario/core/test_smb_complete_analysis.js")
