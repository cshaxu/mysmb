cmake_minimum_required(VERSION 3.21)
get_filename_component(repository "${CMAKE_CURRENT_LIST_DIR}/../../.." ABSOLUTE)

function(ordered source)
    file(READ "${repository}/src/app-mario/core/${source}" body)
    math(EXPR last "${ARGC} - 1")
    foreach(index RANGE 1 "${last}")
        set(fragment "${ARGV${index}}")
        string(FIND "${body}" "${fragment}" found)
        if(found LESS 0)
            message(FATAL_ERROR "${source} is missing the ordered fragment: ${fragment}")
        endif()
        math(EXPR next "${found} + 1")
        string(SUBSTRING "${body}" "${next}" -1 body)
    endforeach()
endfunction()

ordered(dispatcher.c
    [=[case 0U: mysmb_area_initialize(game); break;]=]
    [=[case 1U: mysmb_game_step_screen_routine(game); break;]=]
    [=[case 2U: mysmb_game_secondary_setup(game); break;]=]
    [=[case 3U: mysmb_game_core_routine(game); break;]=]
    [=[game->ram[0x06fcU] = game->ram[(mysmb_u16)(0x06fcU + game->ram[0x0753U])];]=]
    [=[mysmb_game_routines(game);]=]
    [=[if (game->ram[0x0772U] >= 3U)]=]
    [=[mysmb_game_engine(game);]=]
)

ordered(engine.c
    [=[mysmb_game_engine_actors(game, &area_source);]=]
    [=[mysmb_oam_get_player_offscreen_bits(game);]=]
    [=[mysmb_oam_relative_player_position(game);]=]
    [=[mysmb_oam_render_player(game);]=]
    [=[mysmb_area_apply_block_replacements(game);]=]
    [=[mysmb_game_engine_blocks(game);]=]
    [=[mysmb_objects_step_misc(game);]=]
    [=[mysmb_game_process_cannons(game);]=]
    [=[mysmb_game_process_whirlpools(game);]=]
    [=[mysmb_objects_step_flagpole(game);]=]
    [=[(void)mysmb_game_run_timer(game);]=]
    [=[mysmb_area_step_palette_rotation(game);]=]
    [=[mysmb_game_cycle_player_palette(game);]=]
    [=[game->ram[MYSMB_FRAME_PREVIOUS_A_B_BUTTONS] =]=]
    [=[game->ram[MYSMB_FRAME_PLAYER_LEFT_RIGHT_BUTTONS] = 0U;]=]
    [=[mysmb_game_step_area_parser(game);]=]
)

ordered(engine_slots.c
    [=[mysmb_fireball_step(game);]=]
    [=[for (slot = 0U; slot < 6U; ++slot)]=]
    [=[game->ram[0x0008U] = slot;]=]
    [=[mysmb_enemy_core_step_slot(game, source, slot);]=]
    [=[mysmb_objects_step_floatey_number(game, slot);]=]
    [=[game->ram[0x0008U] = 1U;]=]
    [=[mysmb_objects_step_block(game, 1U);]=]
    [=[game->ram[0x0008U] = 0U;]=]
    [=[mysmb_objects_step_block(game, 0U);]=]
)

ordered(engine_tail.c
    [=[y_difference = (mysmb_u8)(game->ram[0x00b5U] - 2U);]=]
    [=[if ((y_difference & 0x80U) != 0U)]=]
    [=[mysmb_player_reset_palette(game);]=]
    [=[mysmb_game_get_area_music(game);]=]
    [=[mysmb_player_cycle_palette(game, color);]=]
    [=[if (game->ram[0x0773U] == 6U) return;]=]
    [=[if (game->ram[0x071fU] == 0U)]=]
    [=[game->ram[0x073dU] = difference;]=]
    [=[game->ram[0x0340U] = 0U;]=]
    [=[(void)mysmb_area_parser_task_step(game);]=]
)

message(STATUS "dispatcher static contract: passed")
