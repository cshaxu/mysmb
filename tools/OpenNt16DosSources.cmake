# The order is part of the legacy archive grouping and executable layout.
set(dos_sources
    core/whirlpool.c core/cannon.c core/timer.c core/jumpspring.c core/vine.c core/hammer.c
    core/coin.c core/misc.c core/score.c core/power_up_init.c core/power_up.c core/blocks/head.c
    core/blocks/bump.c core/blocks/chunks.c core/blocks/lifetime.c core/blocks/replacement.c
    core/enemy/lifecycle.c core/enemy/normal.c core/enemy/special_callers.c
    core/enemy/platform_callers.c core/enemy/podoboo.c core/enemy/hammer_bro.c core/enemy/paratroopa.c
    core/enemy/x_counter.c core/enemy/green_paratroopa.c core/enemy/bloober.c core/enemy/bullet_bill.c
    core/enemy/swimming_cheep.c core/enemy/firebar.c core/enemy/flying_cheep.c core/enemy/lakitu.c
    core/enemy/bowser.c core/enemy/bowser_flame.c core/enemy/fireworks.c core/enemy/star_flag.c
    core/enemy/piranha.c core/enemy/balance_platform.c core/enemy/platform.c core/enemy/actor_slots.c
    core/world/fireball_enemy.c core/world/fireball_hit.c core/world/hammer_collision.c
    core/world/powerup_collision.c core/world/player_enemy_collision.c core/world/enemy_collision.c
    core/enemy/platform_collision.c core/enemy/platform_position.c core/oam/fireworks_gfx.c
    core/enemy/firebar_children.c core/enemy/distance.c core/enemy/background.c
    core/enemy/jump_terrain.c core/enemy/side_collision.c core/area/block_buffer.c
    core/area/area_data.c kvm/ppu/state.c core/boot.c core/dispatcher.c core/engine.c
    core/engine_slots.c core/engine_tail.c core/frame_root.c core/title_modes.c core/terminal_modes.c
    core/game.c core/audio.c core/audio/music.c core/audio/registers.c core/area.c
    core/area/object_dispatch.c core/area/output.c core/area/block_metatile.c core/enemy/stream.c
    core/enemy/group.c core/enemy/init.c core/enemy/init_targets.c core/enemy/loop.c core/enemy/core.c
    core/enemy/dispatch_targets.c core/enemy/movement.c core/enemy/frenzy.c core/player.c
    core/player/terrain.c core/player/terrain_metatiles.c core/player/climbing.c
    core/player/pipe_entry.c core/player/impede.c core/world/metatiles.c core/player_control.c
    core/player_transition.c core/player_modes.c core/player_end_level.c core/player_movement.c
    core/scroll.c core/entry.c core/objects.c core/fireball/fireball_spawn.c
    core/fireball/fireball_core.c core/world/movement.c core/world/gravity.c core/world/collision.c
    core/world/block_buffer.c core/world/bounding_box.c core/world/geometry.c core/bridge.c
    core/oam/bullet_bill_gfx.c core/oam/hammer_gfx.c core/oam/firebar_gfx.c core/oam/vine_gfx.c
    core/oam/sprite_stacker.c core/oam/sprite_dump.c core/enemy_bounds.c core/oam/power_up_gfx.c
    core/oam/object_position.c core/oam/sprite_row.c core/oam/enemy_offscreen.c core/oam/sprite_draw.c
    core/oam/block_offscreen.c core/oam/player_gfx.c core/oam/fireball_gfx.c core/oam/block_gfx.c
    core/oam/goomba_gfx.c core/fireball/bubble.c core/oam/piranha_gfx.c core/oam/cheep_gfx.c
    core/oam/bloober_gfx.c core/oam/podoboo_gfx.c core/oam/normal_enemy_gfx.c core/oam/spiny_gfx.c
    core/oam/hammer_bro_gfx.c core/oam/bowser_gfx.c core/oam/bowser_flame_gfx.c core/endgame_objects.c
    core/oam/flagpole_gfx.c core/oam/small_platform_gfx.c kvm/ppu/frame.c kvm/ppu/frame_cache.c
    core/status.c core/observation.c kvm/text/observer_snapshot.c kvm/text/elements.c
    kvm/text/compact_elements.c kvm/text/layout.c kvm/text/actor_scene.c kvm/text/background_scene.c
    kvm/text/caption_scene.c kvm/text/scene.c kvm/app/runtime_options.c kvm/io/color.c
    kvm/app/game_io.c kvm/app/game_snapshot.c kvm/io/palette_pairs.c kvm/io/palette_expand.c
    kvm/io/scale.c kvm/io/pacing.c kvm/io/control.c kvm/io/snapshot.c kvm/io/snapshot_store.c
    kvm/io/snapshot_keys.c kvm/io/file/snapshot_files.c kvm/platform/dos16/keyboard.c
    kvm/io/audio_renderer.c kvm/platform/dos16/dos_audio_dos.c kvm/platform/dos16/devices.c
    kvm/io/file/executable_path.c kvm/io/planar_frame.c kvm/platform/dos16/planar_row.c
    kvm/platform/dos16/palette_expand.c kvm/platform/dos16/nibble_expand.c
    kvm/platform/dos16/slot_copy.c kvm/platform/dos16/dos16_root.c kvm/platform/dos16/main_dos16.c
)

set(safe_render_sources
    kvm/ppu/frame.c kvm/ppu/frame_cache.c kvm/io/planar_frame.c kvm/io/palette_pairs.c
    kvm/io/palette_expand.c kvm/platform/dos16/palette_expand.c kvm/platform/dos16/nibble_expand.c
    kvm/platform/dos16/slot_copy.c kvm/platform/dos16/planar_row.c
)
