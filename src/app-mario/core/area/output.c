#include "core/area.h"
#include "core/status.h"

enum {
    MYSMB_AREA_WATER_PALETTE = 0x0ca4U,
    MYSMB_AREA_GROUND_PALETTE = 0x0cc8U,
    MYSMB_AREA_UNDERGROUND_PALETTE = 0x0cecU,
    MYSMB_AREA_CASTLE_PALETTE = 0x0d10U,
    MYSMB_AREA_DAY_SNOW_PALETTE = 0x0d34U,
    MYSMB_AREA_NIGHT_SNOW_PALETTE = 0x0d3cU,
    MYSMB_AREA_MUSHROOM_PALETTE = 0x0d44U,
    MYSMB_AREA_BOWSER_PALETTE = 0x0d4cU,
    MYSMB_AREA_MARIO_THANKS = 0x0d54U,
    MYSMB_AREA_LUIGI_THANKS = 0x0d68U,
    MYSMB_AREA_RETAINER_SAVED = 0x0d7cU,
    MYSMB_AREA_PRINCESS_SAVED1 = 0x0da8U,
    MYSMB_AREA_PRINCESS_SAVED2 = 0x0dbfU,
    MYSMB_AREA_WORLD_SELECT1 = 0x0ddeU,
    MYSMB_AREA_WORLD_SELECT2 = 0x0defU,
    MYSMB_AREA_COLOR_ROTATE_PALETTE = 0x09c3U,
    MYSMB_AREA_PALETTE3_DATA = 0x09d1U,
    MYSMB_AREA_GAME_TEXT = 0x0752U,
    MYSMB_AREA_GAME_TEXT_OFFSETS = 0x07feU,
    MYSMB_AREA_LUIGI_NAME = 0x07edU,
    MYSMB_AREA_WARP_ZONE_NUMBERS = 0x07f2U,
    MYSMB_AREA_BACKGROUND_COLORS = 0x05cfU,
    MYSMB_AREA_PLAYER_COLORS = 0x05d7U,
    MYSMB_AREA_TYPE = 0x074eU,
    MYSMB_AREA_BACKGROUND_COLOR = 0x0744U,
    MYSMB_AREA_COLOR_ROTATE_OFFSET = 0x06d4U,
    MYSMB_AREA_FRAME_COUNTER = 0x0009U,
    MYSMB_AREA_VRAM_BUFFER1_OFFSET = 0x0300U,
    MYSMB_AREA_VRAM_BUFFER1 = 0x0301U,
    MYSMB_AREA_CURRENT_PLAYER = 0x0753U,
    MYSMB_AREA_WORLD_NUMBER = 0x075fU,
    MYSMB_AREA_LEVEL_NUMBER = 0x075cU
};

/* Translation of ROM $89e1-$8a38 (ColorRotation).  The original leaves the
 * completed command in VRAM_Buffer1 for the following NMI UpdateScreen;
 * this function therefore queues data and does not change the palette. */
void mysmb_area_step_palette_rotation(struct mysmb_game *game)
{
    mysmb_u8 buffer_offset;
    mysmb_u8 palette_offset;
    mysmb_u8 rotation_offset;
    mysmb_u8 area_type;
    mysmb_u8 source_offset;

    if ((game->ram[MYSMB_AREA_FRAME_COUNTER] & 7U) != 0U) return;
    buffer_offset = game->ram[MYSMB_AREA_VRAM_BUFFER1_OFFSET];
    if (buffer_offset >= 0x31U || game->area_prg == 0) return;
    area_type = game->ram[MYSMB_AREA_TYPE];
    if (area_type >= 4U || game->area_prg_size <= MYSMB_AREA_PALETTE3_DATA +
        (mysmb_u16)area_type * 4U + 3U) return;
    rotation_offset = game->ram[MYSMB_AREA_COLOR_ROTATE_OFFSET];
    if (rotation_offset >= 6U || game->area_prg_size <=
        MYSMB_AREA_COLOR_ROTATE_PALETTE + rotation_offset) return;
    /* ROM GetBlankPal copies the complete eight-byte command from $89c9. */
    source_offset = 0U;
    do {
        game->ram[(mysmb_u16)(MYSMB_AREA_VRAM_BUFFER1 + buffer_offset)] =
            game->area_prg[MYSMB_AREA_COLOR_ROTATE_PALETTE + 6U + source_offset];
        buffer_offset++;
        source_offset++;
    } while (source_offset != 8U);

    /* ROM GetAreaPal then overwrites positions +3 through +6.  X advances
     * while each store remains indexed by the original buffer position. */
    buffer_offset = game->ram[MYSMB_AREA_VRAM_BUFFER1_OFFSET];
    palette_offset = (mysmb_u8)(area_type * 4U);
    game->ram[0x0000U] = 3U;
    do {
        game->ram[(mysmb_u16)(MYSMB_AREA_VRAM_BUFFER1 + buffer_offset + 3U)] =
            game->area_prg[MYSMB_AREA_PALETTE3_DATA + palette_offset];
        palette_offset++;
        buffer_offset++;
        game->ram[0x0000U] = (mysmb_u8)(game->ram[0x0000U] - 1U);
    } while ((game->ram[0x0000U] & 0x80U) == 0U);
    buffer_offset = game->ram[MYSMB_AREA_VRAM_BUFFER1_OFFSET];
    game->ram[(mysmb_u16)(MYSMB_AREA_VRAM_BUFFER1 + buffer_offset + 4U)] =
        game->area_prg[MYSMB_AREA_COLOR_ROTATE_PALETTE + rotation_offset];
    game->ram[MYSMB_AREA_VRAM_BUFFER1_OFFSET] =
        (mysmb_u8)(buffer_offset + 7U);
    rotation_offset++;
    game->ram[MYSMB_AREA_COLOR_ROTATE_OFFSET] =
        rotation_offset < 6U ? rotation_offset : 0U;
}

/* Translation of ROM $8752-$882e (TopStatusBarLine/WriteGameText).  The
 * status-text stream is ROM-owned data but remains local through area_prg.
 * Score and coin placeholders retain their source tiles until their number
 * writers are translated; this routine owns only the fixed command stream. */
mysmb_u8 mysmb_area_queue_top_status_line(struct mysmb_game *game)
{
    /* WriteTopStatusLine loads selector zero and enters WriteGameText; retain
     * its shared player-name branch instead of duplicating only the data loop. */
    return mysmb_area_queue_game_text(game, 0U);
}

/* StatusBarData through NoTopSc are owned by status.c; these retained area
 * entry points preserve their source callers without duplicating the chain. */
mysmb_u8 mysmb_area_queue_bottom_status_line(struct mysmb_game *game)
{ return mysmb_status_queue_bottom_line(game); }

mysmb_u8 mysmb_area_queue_timer_status(struct mysmb_game *game)
{ return mysmb_status_queue_timer(game); }

mysmb_u8 mysmb_area_queue_score_coin_status(struct mysmb_game *game)
{ return mysmb_status_queue_score_coin(game); }

mysmb_u8 mysmb_area_queue_title_score(struct mysmb_game *game)
{ return mysmb_status_queue_title_score(game); }

/* Translation of WriteGameText.  The selector chooses a ROM-authored command
 * stream; mutable numbers occupy the exact byte offsets patched by the ROM. */
mysmb_u8 mysmb_area_queue_game_text(struct mysmb_game *game, mysmb_u8 selector)
{
    mysmb_u8 offset_index;
    mysmb_u16 source;
    mysmb_u8 text_index;
    mysmb_u8 offset;
    mysmb_u8 index;
    mysmb_u8 name_player;

    if (game->area_prg == 0 ||
        game->area_prg_size <= MYSMB_AREA_GAME_TEXT_OFFSETS + 9U) return 0U;
    /* ASL/TAY wrap before CPY chooses the offset, including high selectors. */
    offset_index = (mysmb_u8)(selector << 1U);
    if (offset_index >= 4U) {
        if (offset_index >= 8U) offset_index = 8U;
        if (game->ram[0x077aU] == 0U) offset_index++;
    }
    text_index = game->area_prg[MYSMB_AREA_GAME_TEXT_OFFSETS + offset_index];
    offset = 0U;
    do {
        source = (mysmb_u16)(MYSMB_AREA_GAME_TEXT + text_index);
        if (source >= game->area_prg_size) return 0U;
        if (game->area_prg[source] == 0xffU) break;
        game->ram[(mysmb_u16)(MYSMB_AREA_VRAM_BUFFER1 + offset)] =
            game->area_prg[source];
        text_index++;
        offset++;
    } while (offset != 0U);
    game->ram[(mysmb_u16)(MYSMB_AREA_VRAM_BUFFER1 + offset)] = 0U;
    if (selector == 1U) {
        mysmb_u8 lives;

        /* EndGameText adds one as a byte, then subtracts ten once. */
        lives = (mysmb_u8)(game->ram[0x075aU] + 1U);
        if (lives >= 10U) {
            lives = (mysmb_u8)(lives - 10U);
            game->ram[MYSMB_AREA_VRAM_BUFFER1 + 7U] = 0x9fU;
        }
        game->ram[MYSMB_AREA_VRAM_BUFFER1 + 8U] = lives;
        game->ram[MYSMB_AREA_VRAM_BUFFER1 + 19U] =
            (mysmb_u8)(game->ram[MYSMB_AREA_WORLD_NUMBER] + 1U);
        game->ram[MYSMB_AREA_VRAM_BUFFER1 + 21U] =
            (mysmb_u8)(game->ram[MYSMB_AREA_LEVEL_NUMBER] + 1U);
    }
    if (selector != 1U && selector < 4U && game->ram[0x077aU] != 0U) {
        name_player = game->ram[MYSMB_AREA_CURRENT_PLAYER];
        if (selector == 2U && game->ram[0x0770U] != 3U)
            name_player ^= 1U;
        /* LSR tests only bit zero; NameLoop writes descending indices. */
        if ((name_player & 1U) != 0U) {
            if (game->area_prg_size <= MYSMB_AREA_LUIGI_NAME + 4U) return 0U;
            index = 5U;
            do {
                index--;
                game->ram[MYSMB_AREA_VRAM_BUFFER1 + 3U + index] =
                    game->area_prg[MYSMB_AREA_LUIGI_NAME + index];
            } while (index != 0U);
        }
    }
    if (selector >= 4U) {
        text_index = (mysmb_u8)((selector - 4U) << 2U);
        for (index = 0U; index < 3U; ++index) {
            source = (mysmb_u16)(MYSMB_AREA_WARP_ZONE_NUMBERS + text_index);
            if (source >= game->area_prg_size) return 0U;
            game->ram[MYSMB_AREA_VRAM_BUFFER1 + 27U + (mysmb_u16)index * 4U] =
                game->area_prg[source];
            text_index++;
        }
        /* SetVRAMOffset changes $0300, not the previously copied terminator. */
        game->ram[MYSMB_AREA_VRAM_BUFFER1_OFFSET] = 0x2cU;
    }
    return 1U;
}

/* Translation of GetPlayerColors.  The original writes one `$3f10`, length
 * four command into VRAM_Buffer1 and leaves the terminator just after it. */
mysmb_u8 mysmb_area_queue_player_palette(struct mysmb_game *game)
{
    mysmb_u8 offset;
    mysmb_u8 color_offset;
    mysmb_u8 background_index;
    mysmb_u8 cursor;

    offset = game->ram[MYSMB_AREA_VRAM_BUFFER1_OFFSET];
    if (game->area_prg == 0 ||
        game->area_prg_size <= MYSMB_AREA_PLAYER_COLORS + 11U) return 0U;
    color_offset = game->ram[MYSMB_AREA_CURRENT_PLAYER] == 0U ? 0U : 4U;
    if (game->ram[0x0756U] == 2U) color_offset = 8U;
    background_index = game->ram[MYSMB_AREA_BACKGROUND_COLOR] != 0U ?
        game->ram[MYSMB_AREA_BACKGROUND_COLOR] : game->ram[MYSMB_AREA_TYPE];
    if (game->area_prg_size <=
        MYSMB_AREA_BACKGROUND_COLORS + background_index) return 0U;
    /* Original ClrGetLoop stores four colors before overwriting their first
     * byte with the background color and then writing the command header.
     * Its X wraps as a byte, but the absolute +3 operand stays outside X. */
    cursor = offset;
    game->ram[0U] = 3U;
    do {
        game->ram[MYSMB_AREA_VRAM_BUFFER1 + 3U + cursor] =
            game->area_prg[MYSMB_AREA_PLAYER_COLORS + color_offset];
        color_offset++;
        cursor++;
        game->ram[0U]--;
    } while (game->ram[0U] < 0x80U);
    game->ram[MYSMB_AREA_VRAM_BUFFER1 + 3U + offset] =
        game->area_prg[MYSMB_AREA_BACKGROUND_COLORS + background_index];
    game->ram[MYSMB_AREA_VRAM_BUFFER1 + offset] = 0x3fU;
    game->ram[MYSMB_AREA_VRAM_BUFFER1 + 1U + offset] = 0x10U;
    game->ram[MYSMB_AREA_VRAM_BUFFER1 + 2U + offset] = 4U;
    game->ram[MYSMB_AREA_VRAM_BUFFER1 + 7U + offset] = 0U;
    game->ram[MYSMB_AREA_VRAM_BUFFER1_OFFSET] = (mysmb_u8)(offset + 7U);
    return 1U;
}

/* The main game path uses this after a player-state update.  It avoids
 * host-invented timing by emitting the same command only when the canonical
 * PPU palette still differs from the ROM-selected four bytes. */
mysmb_u8 mysmb_area_sync_player_palette(struct mysmb_game *game)
{
    mysmb_u8 color_offset;
    mysmb_u8 background_index;

    if (game->area_prg == 0 || game->area_prg_size <= MYSMB_AREA_PLAYER_COLORS + 11U)
        return 0U;
    color_offset = game->ram[MYSMB_AREA_CURRENT_PLAYER] == 0U ? 0U : 4U;
    if (game->ram[0x0756U] == 2U) color_offset = 8U;
    background_index = game->ram[MYSMB_AREA_BACKGROUND_COLOR] != 0U ?
        game->ram[MYSMB_AREA_BACKGROUND_COLOR] : game->ram[MYSMB_AREA_TYPE];
    if (game->area_prg_size <=
        MYSMB_AREA_BACKGROUND_COLORS + background_index) return 0U;
    if (game->ppu.palette[0U] ==
        game->area_prg[MYSMB_AREA_BACKGROUND_COLORS + background_index] &&
        game->ppu.palette[0x11U] == game->area_prg[MYSMB_AREA_PLAYER_COLORS + color_offset + 1U] &&
        game->ppu.palette[0x12U] == game->area_prg[MYSMB_AREA_PLAYER_COLORS + color_offset + 2U] &&
        game->ppu.palette[0x13U] == game->area_prg[MYSMB_AREA_PLAYER_COLORS + color_offset + 3U])
        return 0U;
    return mysmb_area_queue_player_palette(game);
}

/* ROM $85c5 SetVRAMAddr_A selects one of the four static area palette streams.
 * The bound owner-local PRG is the source; no palette bytes enter tracked C. */
mysmb_u8 mysmb_area_apply_palette(struct mysmb_game *game, mysmb_u8 area_type)
{
    static const mysmb_u16 palette_offsets[4] = {
        MYSMB_AREA_WATER_PALETTE, MYSMB_AREA_GROUND_PALETTE,
        MYSMB_AREA_UNDERGROUND_PALETTE, MYSMB_AREA_CASTLE_PALETTE
    };
    mysmb_u16 offset;

    if (game->area_prg == 0 || area_type >= 4U) return 0U;
    offset = palette_offsets[area_type];
    if (offset >= game->area_prg_size) return 0U;
    return mysmb_game_apply_vram_commands(game, &game->area_prg[offset],
        (mysmb_u16)(game->area_prg_size - offset));
}

mysmb_u8 mysmb_area_apply_special_palette(struct mysmb_game *game,
                                          mysmb_u8 address_control)
{
    mysmb_u16 offset;

    if (address_control == 8U) offset = MYSMB_AREA_BOWSER_PALETTE;
    else if (address_control == 9U) offset = MYSMB_AREA_DAY_SNOW_PALETTE;
    else if (address_control == 10U) offset = MYSMB_AREA_NIGHT_SNOW_PALETTE;
    else if (address_control == 11U) offset = MYSMB_AREA_MUSHROOM_PALETTE;
    else return 0U;
    if (game->area_prg == 0 || offset >= game->area_prg_size) return 0U;
    return mysmb_game_apply_vram_commands(game, &game->area_prg[offset],
                                          (mysmb_u16)(game->area_prg_size - offset));
}

/* ROM $805a VRAM_AddrTable entries 12--18.  The NMI owns their transfer;
 * these streams remain in the admitted owner-local PRG. */
mysmb_u8 mysmb_area_apply_message(struct mysmb_game *game,
                                  mysmb_u8 address_control)
{
    static const mysmb_u16 message_offsets[7] = {
        MYSMB_AREA_MARIO_THANKS, MYSMB_AREA_LUIGI_THANKS,
        MYSMB_AREA_RETAINER_SAVED, MYSMB_AREA_PRINCESS_SAVED1,
        MYSMB_AREA_PRINCESS_SAVED2, MYSMB_AREA_WORLD_SELECT1,
        MYSMB_AREA_WORLD_SELECT2
    };
    mysmb_u16 offset;

    if (address_control < 12U || address_control > 18U) return 0U;
    offset = message_offsets[(mysmb_u8)(address_control - 12U)];
    if (game->area_prg == 0 || offset >= game->area_prg_size) return 0U;
    return mysmb_game_apply_vram_commands(game, &game->area_prg[offset],
                                          (mysmb_u16)(game->area_prg_size - offset));
}
