# Included from the Mario source directory to preserve target paths.
if(WIN32)
    add_executable(mysmb_presentation_performance
        ${CMAKE_SOURCE_DIR}/test/app-mario/kvm/platform/dos16/presentation_performance.c ${CMAKE_SOURCE_DIR}/test/app-mario/kvm/ppu/ppu_frame_reference.c)
    target_link_libraries(mysmb_presentation_performance PRIVATE
        mysmb_game_snapshot mysmb_game_io mysmb_text_elements mysmb_io_planar_frame)
    add_test(NAME mysmb.presentation-performance COMMAND mysmb_presentation_performance)
    add_executable(mysmb_win32_keyboard_smoke ${CMAKE_SOURCE_DIR}/test/app-mario/kvm/platform/win32/win32_keyboard_smoke.c)
    target_link_libraries(mysmb_win32_keyboard_smoke PRIVATE
        mygames_win32 mysmb_app_input_mapping)
    add_test(NAME mysmb.win32-keyboard-smoke COMMAND mysmb_win32_keyboard_smoke)

    add_executable(mysmb_win32_snapshot_binding_smoke
        ${CMAKE_SOURCE_DIR}/test/app-mario/kvm/platform/win32/win32_snapshot_binding_smoke.c kvm/platform/win32/presenter.c kvm/platform/win32/audio_output.c
        kvm/platform/win32/audio_renderer.c kvm/platform/win32/focus_pause.c
        kvm/io/file/snapshot_files.c
        kvm/platform/win32/audio_snapshot.c kvm/platform/win32/audio_snapshot_real.c)
    add_executable(mysmb_win32_text_switch_smoke WIN32
        ${CMAKE_SOURCE_DIR}/test/app-mario/kvm/platform/win32/win32_text_switch_smoke.c kvm/platform/win32/presenter.c kvm/platform/win32/audio_output.c
        kvm/platform/win32/audio_renderer.c kvm/platform/win32/focus_pause.c
        kvm/io/file/snapshot_files.c
         kvm/platform/win32/audio_snapshot.c
        kvm/platform/win32/audio_snapshot_real.c)
    target_link_libraries(mysmb_win32_text_switch_smoke PRIVATE
        mygames_win32 mysmb_app_input_mapping mysmb_game_snapshot mysmb_game_io mysmb_text_elements mysmb_io_snapshot user32 gdi32 winmm)
    target_link_libraries(mysmb_win32_snapshot_binding_smoke PRIVATE
        mygames_win32 mysmb_app_input_mapping mysmb_game_snapshot mysmb_game_io mysmb_io_support mysmb_text_elements user32 gdi32 winmm)
    add_test(NAME mysmb.win32-audio-exit COMMAND "${CMAKE_COMMAND}"
        "-DPROGRAM=$<TARGET_FILE:mysmb_win32_snapshot_binding_smoke>"
        -P "${CMAKE_CURRENT_LIST_DIR}/test_audio_exit.cmake")
    add_executable(mysmb_win32_focus_pause_smoke
        ${CMAKE_SOURCE_DIR}/test/app-mario/kvm/platform/win32/win32_focus_pause_smoke.c
        kvm/platform/win32/focus_pause.c)
    target_include_directories(mysmb_win32_focus_pause_smoke PRIVATE . kvm)
    target_link_libraries(mysmb_win32_focus_pause_smoke PRIVATE mysmb_core)
    add_test(NAME mysmb.win32-focus-pause-smoke
        COMMAND mysmb_win32_focus_pause_smoke)
    add_executable(mysmb_win32_audio_renderer_smoke
        ${CMAKE_SOURCE_DIR}/test/app-mario/kvm/platform/win32/win32_audio_renderer_smoke.c
        kvm/platform/win32/audio_renderer.c)
    target_include_directories(mysmb_win32_audio_renderer_smoke PRIVATE . kvm)
    add_test(NAME mysmb.win32-audio-renderer-smoke
        COMMAND mysmb_win32_audio_renderer_smoke)
    add_executable(mysmb_win32_audio_output_smoke
        ${CMAKE_SOURCE_DIR}/test/app-mario/kvm/platform/win32/win32_audio_output_smoke.c
        kvm/platform/win32/audio_output.c
        kvm/platform/win32/audio_renderer.c)
    target_include_directories(mysmb_win32_audio_output_smoke PRIVATE . kvm)
    target_link_libraries(mysmb_win32_audio_output_smoke PRIVATE mygames_win32 winmm)
    add_test(NAME mysmb.win32-audio-output-smoke
        COMMAND mysmb_win32_audio_output_smoke)
    set_tests_properties(mysmb.win32-audio-output-smoke PROPERTIES
        SKIP_RETURN_CODE 77)
    add_custom_target(mysmb_win32_audio_host_integration
        COMMAND $<TARGET_FILE:mysmb_win32_audio_output_smoke> --device
        DEPENDS mysmb_win32_audio_output_smoke USES_TERMINAL VERBATIM)

    # These fixtures exercise a real borrowed/owned Console and a private
    # desktop. They are deliberately not ordinary CTest cases: a CTest worker
    # may itself be a ConPTY without the classic Console contract under test.
    # Keep the lifecycle route named and invocable so it cannot silently become
    # a build-only executable.
    add_custom_target(mysmb_win32_host_integration
        COMMAND ${CMAKE_COMMAND} -E make_directory
            "${CMAKE_BINARY_DIR}/win32-host-integration"
        COMMAND "$<TARGET_FILE:mygames_win32_startup_probe>"
            --product "$<TARGET_FILE:mysmb_win32>"
            --policy "$<TARGET_FILE:mygames_win32_launch_policy_smoke>"
            --switch "$<TARGET_FILE:mysmb_win32_text_switch_smoke>"
            --parent "$<TARGET_FILE:mygames_win32_parent_console_smoke>"
            --devices "$<TARGET_FILE:mygames_win32_devices_probe>"
            --output "${CMAKE_BINARY_DIR}/win32-host-integration"
        DEPENDS mysmb_win32 mygames_win32_launch_policy_smoke
            mysmb_win32_text_switch_smoke mygames_win32_parent_console_smoke mygames_win32_devices_probe
            mygames_win32_startup_probe
        USES_TERMINAL
        VERBATIM)
    add_executable(mysmb_win32_owned_console_probe "${CMAKE_CURRENT_LIST_DIR}/owned_console_integration.c")
    target_link_libraries(mysmb_win32_owned_console_probe PRIVATE mygames_test_private_desktop)
    if(MINGW)
        target_link_options(mysmb_win32_owned_console_probe PRIVATE -municode)
    endif()
    add_custom_target(mysmb_win32_owned_console_integration
        COMMAND "$<TARGET_FILE:mysmb_win32_owned_console_probe>"
            --product "$<TARGET_FILE:mysmb_win32>" --output "${CMAKE_BINARY_DIR}/owned-console-integration"
        DEPENDS mysmb_win32 mysmb_win32_owned_console_probe USES_TERMINAL VERBATIM)
endif()
