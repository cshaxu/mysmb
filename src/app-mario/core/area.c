#include "core/area.h"
#include "core/area/object_dispatch.h"
#include "core/player.h"
#include "core/frame_root.h"

enum {
    MYSMB_AREA_OBJECT_OFFSET = 0x0008U,
    MYSMB_AREA_SCREEN_LEFT_PAGE = 0x071aU,
    MYSMB_AREA_COLUMN_SETS = 0x071eU,
    MYSMB_AREA_NT_HIGH = 0x0720U,
    MYSMB_AREA_NT_LOW = 0x0721U,
    MYSMB_AREA_CURRENT_PAGE = 0x0725U,
    MYSMB_AREA_BACKLOADING = 0x0728U,
    MYSMB_AREA_OBJECT_LENGTH = 0x0730U,
    MYSMB_AREA_TIMERS = 0x0780U,
    MYSMB_AREA_DISABLE_SCREEN = 0x0774U,
    MYSMB_AREA_SCREEN_ROUTINE_TASK = 0x073cU,
    MYSMB_AREA_OPER_MODE_TASK = 0x0772U,
    MYSMB_AREA_BLOCK_COLUMN = 0x06a0U,
    MYSMB_AREA_METATILE_LOW = 0x0b08U,
    MYSMB_AREA_METATILE_HIGH = 0x0b0cU,
    MYSMB_AREA_ALT_ENTRANCE = 0x0752U,
    MYSMB_AREA_HALFWAY_PAGE = 0x075bU,
    MYSMB_AREA_ENTRANCE_PAGE = 0x0751U,
    MYSMB_AREA_TYPE = 0x074eU,
    MYSMB_AREA_DATA_LOW = 0x00e7U,
    MYSMB_AREA_DATA_HIGH = 0x00e8U,
    MYSMB_WORLD_NUMBER = 0x075fU,
    MYSMB_AREA_PLAYER_ENTRANCE = 0x0710U,
    MYSMB_AREA_MUSIC_QUEUE = 0x00fbU,
    MYSMB_AREA_TERRAIN = 0x0727U,
    MYSMB_AREA_FOREGROUND = 0x0741U,
    MYSMB_AREA_BACKGROUND = 0x0742U,
    MYSMB_AREA_CLOUD_OVERRIDE = 0x0743U,
    MYSMB_AREA_LOOP_COMMAND = 0x0745U,
    MYSMB_AREA_WORLD_NUMBER = 0x075fU,
    MYSMB_AREA_LEVEL_NUMBER = 0x075cU,
    MYSMB_AREA_BACKGROUND_SCENE_OFFSETS = 0x12f7U,
    MYSMB_AREA_BACKGROUND_SCENE_DATA = 0x12faU,
    MYSMB_AREA_BACKGROUND_METATILES = 0x138aU,
    MYSMB_AREA_FOREGROUND_SCENE_OFFSETS = 0x13aeU,
    MYSMB_AREA_FOREGROUND_SCENE_DATA = 0x13b1U,
    MYSMB_AREA_TERRAIN_METATILES = 0x13d8U,
    MYSMB_AREA_TERRAIN_RENDER_BITS = 0x13dcU,
    MYSMB_AREA_BLOCK_BUFFER_LOW_BOUNDS = 0x1504U,
    MYSMB_AREA_CURRENT_COLUMN = 0x0726U,
    MYSMB_AREA_PARSER_TASK = 0x071fU,
    MYSMB_AREA_METATILE_BUFFER = 0x06a1U,
    MYSMB_AREA_ATTRIBUTE_BUFFER = 0x03f9U,
    MYSMB_AREA_VRAM_BUFFER2_OFFSET = 0x0340U,
    MYSMB_AREA_VRAM_BUFFER2 = 0x0341U,
    MYSMB_AREA_VRAM_ADDRESS_CONTROL = 0x0773U,
    MYSMB_AREA_PARSER_BEHIND = 0x0729U,
    MYSMB_AREA_OBJECT_PAGE = 0x072aU,
    MYSMB_AREA_OBJECT_PAGE_SELECT = 0x072bU,
    MYSMB_AREA_DATA_OFFSET = 0x072cU,
    MYSMB_AREA_OBJECT_OFFSET_BUFFER = 0x072dU,
    MYSMB_PRIMARY_HARD = 0x076aU,
    MYSMB_SECONDARY_HARD = 0x06ccU
};

/* Translation of ROM InitializeArea within the $92b0 area task route.
 * Header and stream reads are deliberately owned by the following T3 part. */
void mysmb_area_initialize(struct mysmb_game *game)
{
    mysmb_u8 index;
    mysmb_u8 start_page;
    struct mysmb_area_source source;

    mysmb_game_initialize_memory(game, 0x4bU);
    for (index = 0x21U;; --index) {
        game->ram[(mysmb_u16)(MYSMB_AREA_TIMERS + index)] = 0U;
        if (index == 0U) break;
    }
    /* ROM InitializeArea selects the saved halfway page unless an alternate
     * entrance requests the stream's saved entrance page. */
    start_page = game->ram[MYSMB_AREA_HALFWAY_PAGE];
    if (game->ram[MYSMB_AREA_ALT_ENTRANCE] != 0U) {
        start_page = game->ram[MYSMB_AREA_ENTRANCE_PAGE];
    }
    game->ram[MYSMB_AREA_SCREEN_LEFT_PAGE] = start_page;
    game->ram[MYSMB_AREA_CURRENT_PAGE] = start_page;
    game->ram[MYSMB_AREA_BACKLOADING] = start_page;
    mysmb_player_get_screen_position(game);
    game->ram[MYSMB_AREA_NT_HIGH] = (start_page & 1U) != 0U ? 0x24U : 0x20U;
    game->ram[MYSMB_AREA_NT_LOW] = 0x80U;
    /* SetInitNTHigh shifts the parity already selected by StartPage. */
    game->ram[MYSMB_AREA_BLOCK_COLUMN] = (mysmb_u8)((start_page & 1U) << 4U);
    game->ram[MYSMB_AREA_OBJECT_LENGTH]--;
    game->ram[(mysmb_u16)(MYSMB_AREA_OBJECT_LENGTH + 1U)]--;
    game->ram[(mysmb_u16)(MYSMB_AREA_OBJECT_LENGTH + 2U)]--;
    game->ram[MYSMB_AREA_COLUMN_SETS] = 0x0bU;
    /* InitializeArea calls the complete GetAreaDataAddrs before the
     * hard-mode/halfway overrides and final task advance. */
    if (game->area_prg != 0) {
        source.prg = game->area_prg;
        source.prg_size = game->area_prg_size;
        (void)mysmb_area_get_data_addresses(game, &source);
    }
    if (game->ram[MYSMB_PRIMARY_HARD] != 0U ||
        game->ram[MYSMB_WORLD_NUMBER] > 4U ||
        (game->ram[MYSMB_WORLD_NUMBER] == 4U &&
         game->ram[MYSMB_AREA_LEVEL_NUMBER] >= 2U)) {
        game->ram[MYSMB_SECONDARY_HARD]++;
    }
    if (game->ram[MYSMB_AREA_HALFWAY_PAGE] != 0U) {
        game->ram[MYSMB_AREA_PLAYER_ENTRANCE] = 2U;
    }
    game->ram[MYSMB_AREA_MUSIC_QUEUE] = 0x80U;
    game->ram[MYSMB_AREA_DISABLE_SCREEN] = 1U;
    game->ram[MYSMB_AREA_OPER_MODE_TASK]++;
}

void mysmb_game_bind_area_source(struct mysmb_game *game,
                                 const mysmb_u8 *prg, mysmb_u16 prg_size)
{
    game->area_prg = prg;
    game->area_prg_size = prg_size;
}

/* Translation of the RenderSceneryTerrain portion of ROM AreaParserCore
 * ($9404-$9507).  It builds exactly one 13-metatile column, runs the original
 * ProcessAreaData owner over that staging column, then copies its
 * collision-qualified values into the physical 32-column block buffer. */
mysmb_u8 mysmb_area_render_scenery_terrain_column(struct mysmb_game *game)
{
    mysmb_u8 index;
    mysmb_u8 scene;
    mysmb_u8 row;
    mysmb_u8 terrain;
    mysmb_u8 bits;
    mysmb_u8 bound_index;
    mysmb_u8 column;
    mysmb_u8 metatile;
    mysmb_u8 page;
    mysmb_u8 carry;
    mysmb_u16 sum;
    mysmb_u16 source;
    mysmb_u16 address;

    if (game->area_prg == 0 || game->area_prg_size <=
        MYSMB_AREA_BLOCK_BUFFER_LOW_BOUNDS + 3U ||
        game->ram[MYSMB_AREA_TYPE] >= 4U) return 0U;
    /* ClrMTBuf: X descends from $0c through zero in the source. */
    index = 13U;
    while (index != 0U) game->ram[MYSMB_AREA_METATILE_BUFFER + --index] = 0U;

    /* ThirdP/RendBack/SceLoop1: reduce to the three-page scenery phase,
     * select one packed entry, then overlay no more than three rows. */
    scene = game->ram[MYSMB_AREA_BACKGROUND];
    if (scene != 0U && scene <= 3U) {
        page = game->ram[MYSMB_AREA_CURRENT_PAGE];
        while ((mysmb_u8)(page - 3U) < 0x80U) {
            page = (mysmb_u8)(page - 3U);
            if (page >= 0x80U) break;
        }
        carry = (mysmb_u8)((page >> 4U) & 1U);
        sum = (mysmb_u16)((mysmb_u8)(page << 4U) + carry +
            game->area_prg[(mysmb_u16)(MYSMB_AREA_BACKGROUND_SCENE_OFFSETS + scene - 1U)]);
        index = (mysmb_u8)((mysmb_u8)sum + (sum > 0xffU ? 1U : 0U) +
            game->ram[MYSMB_AREA_CURRENT_COLUMN]);
        source = (mysmb_u16)(MYSMB_AREA_BACKGROUND_SCENE_DATA + index);
        if (source < game->area_prg_size) {
            scene = game->area_prg[source];
            if (scene != 0U) {
                game->ram[0U] = (mysmb_u8)((scene & 0x0fU) - 1U);
                index = (mysmb_u8)((mysmb_u8)(game->ram[0U] << 1U) +
                    game->ram[0U] + (game->ram[0U] >> 7U));
                row = (mysmb_u8)(scene >> 4U);
                game->ram[0U] = 3U;
                do {
                    source = (mysmb_u16)(MYSMB_AREA_BACKGROUND_METATILES + index);
                    if (source >= game->area_prg_size) return 0U;
                    game->ram[MYSMB_AREA_METATILE_BUFFER + row] = game->area_prg[source];
                    ++index;
                    ++row;
                    if (row == 11U) break;
                    --game->ram[0U];
                } while (game->ram[0U] != 0U);
            }
        }
    }

    /* RendFore/SceLoop2/NoFore: nonzero foreground bytes replace the
     * existing staged row; zero bytes deliberately leave it intact. */
    scene = game->ram[MYSMB_AREA_FOREGROUND];
    if (scene != 0U && scene <= 3U) {
        source = (mysmb_u16)(MYSMB_AREA_FOREGROUND_SCENE_DATA +
            game->area_prg[(mysmb_u16)(MYSMB_AREA_FOREGROUND_SCENE_OFFSETS + scene - 1U)]);
        for (index = 0U; index < 13U; ++index) {
            if ((mysmb_u16)(source + index) >= game->area_prg_size) return 0U;
            scene = game->area_prg[(mysmb_u16)(source + index)];
            if (scene != 0U) game->ram[MYSMB_AREA_METATILE_BUFFER + index] = scene;
        }
    }

    /* RendTerr/TerMTile/StoreMT/TerrLoop through EndUChk: preserve the
     * source's two-byte, least-significant-bit-first terrain scan. */
    if (game->ram[MYSMB_AREA_TYPE] == 0U && game->ram[MYSMB_AREA_WORLD_NUMBER] == 7U)
        terrain = 0x62U;
    else {
        terrain = game->area_prg[(mysmb_u16)(MYSMB_AREA_TERRAIN_METATILES +
            game->ram[MYSMB_AREA_TYPE])];
        if (game->ram[MYSMB_AREA_CLOUD_OVERRIDE] != 0U) terrain = 0x88U;
    }
    game->ram[7U] = terrain;
    row = 0U;
    index = (mysmb_u8)(game->ram[MYSMB_AREA_TERRAIN] << 1U);
    while (row < 13U) {
        bits = game->area_prg[(mysmb_u16)(MYSMB_AREA_TERRAIN_RENDER_BITS +
            index)];
        game->ram[0U] = bits;
        game->ram[1U] = ++index;
        if (game->ram[MYSMB_AREA_CLOUD_OVERRIDE] != 0U && row != 0U)
            game->ram[0U] &= 0x08U;
        for (carry = 0U; carry < 8U && row < 13U; ++carry) {
            if ((game->ram[0U] & (mysmb_u8)(1U << carry)) != 0U)
                game->ram[MYSMB_AREA_METATILE_BUFFER + row] = game->ram[7U];
            ++row;
            if (row == 13U) break;
            if (game->ram[MYSMB_AREA_TYPE] == 2U && row == 11U)
                game->ram[7U] = 0x54U;
        }
        index = game->ram[1U];
    }
    /* Unit routes may exercise scenery without an admitted area pointer.
     * A loaded area always has a $80-$ff PRG high byte and therefore follows
     * the source's unconditional ProcessAreaData call. */
    if (game->ram[MYSMB_AREA_DATA_HIGH] >= 0x80U &&
        mysmb_area_process_object_state(game) == 0U) return 0U;

    /* RendBBuf/ChkMTLow/StrBlock: ProcessAreaData has changed the staging
     * column, so qualify that resulting value against BlockBuffLowBounds. */
    column = game->ram[MYSMB_AREA_BLOCK_COLUMN];
    address = mysmb_area_get_block_buffer_address(game, column);
    for (row = 0U; row < 13U; ++row) {
        game->ram[0U] = (mysmb_u8)(row * 16U);
        metatile = game->ram[MYSMB_AREA_METATILE_BUFFER + row];
        bound_index = (mysmb_u8)(metatile >> 6U);
        game->ram[(mysmb_u16)(address + (mysmb_u16)row * 16U)] =
            metatile < game->area_prg[(mysmb_u16)(
                MYSMB_AREA_BLOCK_BUFFER_LOW_BOUNDS + bound_index)] ?
            0U : metatile;
    }
    return 1U;
}

/* ROM $88ae-$8969 RenderAreaGraphics.  The original writes two vertical
 * tiles for every metatile into VRAM_Buffer2, then accumulates seven
 * attribute bytes for RenderAttributeTables. */
mysmb_u8 mysmb_area_render_graphics(struct mysmb_game *game)
{
    mysmb_u8 buffer_offset;
    mysmb_u8 row;
    mysmb_u8 metatile;
    mysmb_u8 palette;
    mysmb_u8 side;
    mysmb_u8 attribute_shift;
    mysmb_u16 graphics;
    mysmb_u16 source;

    if (game->area_prg == 0 || game->area_prg_size <= MYSMB_AREA_METATILE_HIGH + 3U)
        return 0U;
    buffer_offset = game->ram[MYSMB_AREA_VRAM_BUFFER2_OFFSET];
    side = (game->ram[MYSMB_AREA_PARSER_TASK] & 1U) != 0U ? 0U : 2U;
    game->ram[5U] = (mysmb_u8)(game->ram[MYSMB_AREA_CURRENT_COLUMN] & 1U);
    game->ram[0U] = buffer_offset;
    game->ram[MYSMB_AREA_VRAM_BUFFER2 + buffer_offset + 1U] = game->ram[MYSMB_AREA_NT_LOW];
    game->ram[MYSMB_AREA_VRAM_BUFFER2 + buffer_offset] = game->ram[MYSMB_AREA_NT_HIGH];
    game->ram[MYSMB_AREA_VRAM_BUFFER2 + buffer_offset + 2U] = 0x9aU;
    game->ram[4U] = 0U;
    for (row = 0U; row < 13U; ++row) {
        game->ram[1U] = row;
        metatile = game->ram[MYSMB_AREA_METATILE_BUFFER + row];
        game->ram[3U] = (mysmb_u8)(metatile & 0xc0U);
        palette = (mysmb_u8)(metatile >> 6U);
        game->ram[6U] = game->area_prg[MYSMB_AREA_METATILE_LOW + palette];
        game->ram[7U] = game->area_prg[MYSMB_AREA_METATILE_HIGH + palette];
        graphics = (mysmb_u16)(game->ram[6U] |
            ((mysmb_u16)game->ram[7U] << 8U));
        if (graphics < 0x8000U) return 0U;
        game->ram[2U] = (mysmb_u8)(metatile << 2U);
        source = (mysmb_u16)(graphics - 0x8000U +
            game->ram[2U] + side);
        if ((mysmb_u16)(source + 1U) >= game->area_prg_size) return 0U;
        /* DrawMTLoop reloads the wrapping byte cursor $00 into X. The
         * absolute-X operand still adds its displacement after that wrap. */
        game->ram[(mysmb_u16)(MYSMB_AREA_VRAM_BUFFER2 + 3U +
            game->ram[0U])] = game->area_prg[source];
        game->ram[(mysmb_u16)(MYSMB_AREA_VRAM_BUFFER2 + 4U +
            game->ram[0U])] = game->area_prg[(mysmb_u16)(source + 1U)];
        attribute_shift = (mysmb_u8)(((row & 1U) << 2U) |
            (game->ram[5U] << 1U));
        game->ram[3U] = (mysmb_u8)(palette << attribute_shift);
        if ((row & 1U) != 0U) game->ram[4U]++;
        game->ram[MYSMB_AREA_ATTRIBUTE_BUFFER + (row >> 1U)] |=
            game->ram[3U];
        game->ram[0U]++;
        game->ram[0U]++;
    }
    buffer_offset = (mysmb_u8)(buffer_offset + 29U);
    game->ram[MYSMB_AREA_VRAM_BUFFER2 + buffer_offset] = 0U;
    game->ram[MYSMB_AREA_VRAM_BUFFER2_OFFSET] = buffer_offset;
    game->ram[MYSMB_AREA_NT_LOW]++;
    if ((game->ram[MYSMB_AREA_NT_LOW] & 0x1fU) == 0U) {
        game->ram[MYSMB_AREA_NT_LOW] = 0x80U;
        game->ram[MYSMB_AREA_NT_HIGH] ^= 0x04U;
    }
    game->ram[MYSMB_AREA_VRAM_ADDRESS_CONTROL] = 6U;
    return 1U;
}

/* ROM $896a-$89c2 RenderAttributeTables through SetVRAMCtrl. */
mysmb_u8 mysmb_area_render_attribute_tables(struct mysmb_game *game)
{
    mysmb_u8 buffer_offset;
    mysmb_u8 row;
    mysmb_u8 low;
    mysmb_u8 high;
    mysmb_u8 borrow;

    buffer_offset = game->ram[MYSMB_AREA_VRAM_BUFFER2_OFFSET];
    low = (mysmb_u8)(game->ram[MYSMB_AREA_NT_LOW] & 0x1fU);
    borrow = low < 4U ? 1U : 0U;
    low = (mysmb_u8)((low - 4U) & 0x1fU);
    game->ram[1U] = low;
    high = game->ram[MYSMB_AREA_NT_HIGH];
    if (borrow != 0U) high ^= 0x04U;
    high = (mysmb_u8)((high & 0x04U) | 0x23U);
    game->ram[0U] = high;
    low = (mysmb_u8)(0xc0U + (game->ram[1U] >> 2U) +
        ((game->ram[1U] & 0x02U) != 0U ? 1U : 0U));
    game->ram[1U] = low;
    for (row = 0U; row < 7U; ++row) {
        /* ROM $8985-$898c reloads the prior attribute low byte and adds
         * eight for each row.  These writes are vertically spaced in the
         * attribute table; advancing by one misaddresses rows two through
         * seven while leaving the first command deceptively correct. */
        low = (mysmb_u8)(low + 8U);
        game->ram[MYSMB_AREA_VRAM_BUFFER2 + buffer_offset] = high;
        game->ram[MYSMB_AREA_VRAM_BUFFER2 + buffer_offset + 1U] = low;
        game->ram[1U] = low;
        /* AttribLoop reads/stores the payload before writing its length.
         * Keep that order when the packet aliases AttributeBuffer. */
        game->ram[MYSMB_AREA_VRAM_BUFFER2 + buffer_offset + 3U] =
            game->ram[MYSMB_AREA_ATTRIBUTE_BUFFER + row];
        game->ram[MYSMB_AREA_VRAM_BUFFER2 + buffer_offset + 2U] = 1U;
        game->ram[MYSMB_AREA_ATTRIBUTE_BUFFER + row] = 0U;
        /* AttribLoop adds operand displacements to the original byte Y,
         * then executes four INY instructions after all command writes. */
        buffer_offset = (mysmb_u8)(buffer_offset + 4U);
    }
    game->ram[MYSMB_AREA_VRAM_BUFFER2 + buffer_offset] = 0U;
    game->ram[MYSMB_AREA_VRAM_BUFFER2_OFFSET] = buffer_offset;
    game->ram[MYSMB_AREA_VRAM_ADDRESS_CONTROL] = 6U;
    return 1U;
}

/* ROM $92b0-$92e8 AreaParserTaskHandler.  The scenery task calls
 * RenderSceneryTerrain, whose source order includes ProcessAreaData before
 * the physical block-buffer write; this handler owns the graphics/attribute
 * cadence around those two output columns. */
mysmb_u8 mysmb_area_parser_task_step(struct mysmb_game *game)
{
    mysmb_u8 task;

    task = game->ram[MYSMB_AREA_PARSER_TASK];
    if (task == 0U) task = 8U;
    game->ram[MYSMB_AREA_PARSER_TASK] = task;
    task--;
    mysmb_game_jump_engine_state(game, 0x92caU, task);
    if (task == 4U || task == 0U) {
        game->ram[MYSMB_AREA_CURRENT_COLUMN]++;
        if ((game->ram[MYSMB_AREA_CURRENT_COLUMN] & 0x0fU) == 0U) {
            game->ram[MYSMB_AREA_CURRENT_COLUMN] = 0U;
            game->ram[MYSMB_AREA_CURRENT_PAGE]++;
        }
        game->ram[MYSMB_AREA_BLOCK_COLUMN] =
            (mysmb_u8)((game->ram[MYSMB_AREA_BLOCK_COLUMN] + 1U) & 0x1fU);
    }
    else if (task == 6U || task == 5U || task == 2U || task == 1U) {
        if (mysmb_area_render_graphics(game) == 0U) return 0U;
    }
    else {
        /* ROM AreaParserCore runs ProcessAreaData before RenderSceneryTerrain
         * while backloading.  RenderSceneryTerrain itself performs the second
         * source call immediately before its block-buffer commit. */
        if (game->ram[MYSMB_AREA_BACKLOADING] != 0U &&
            mysmb_area_process_object_state(game) == 0U) return 0U;
        if (mysmb_area_render_scenery_terrain_column(game) == 0U) return 0U;
    }
    game->ram[MYSMB_AREA_PARSER_TASK] = task;
    if (task == 0U) return mysmb_area_render_attribute_tables(game);
    return 1U;
}

/* ROM $86e6-$86ff AreaParserTaskControl.  One call completes exactly the
 * eight task slots that produce a two-column set.  On the final set, the ROM
 * advances ScreenRoutineTask before it selects VRAM buffer control six. */
mysmb_u8 mysmb_area_parser_task_control(struct mysmb_game *game)
{
    /* ROM $86e6 disables output before every two-column parser set.  The
     * pending buffer is still consumed by the following NMI, but its mask
     * remains in the source's screen-off state until later screen tasks. */
    game->ram[MYSMB_AREA_DISABLE_SCREEN]++;
    do {
        if (mysmb_area_parser_task_step(game) == 0U) return 0U;
    } while (game->ram[MYSMB_AREA_PARSER_TASK] != 0U);
    game->ram[MYSMB_AREA_COLUMN_SETS]--;
    if ((game->ram[MYSMB_AREA_COLUMN_SETS] & 0x80U) != 0U)
        game->ram[MYSMB_AREA_SCREEN_ROUTINE_TASK]++;
    game->ram[MYSMB_AREA_VRAM_ADDRESS_CONTROL] = 6U;
    return 1U;
}

mysmb_u8 mysmb_area_process_object_state(struct mysmb_game *game)
{
    mysmb_u8 slot, first, second, row, offset;
    mysmb_u8 dispatch_offset, object_id, decode_object, run_object;
    mysmb_u16 base, address;

    if (game == 0 || game->area_prg == 0 ||
        game->ram[MYSMB_AREA_DATA_HIGH] < 0x80U) return 0U;
    do {
        slot = 2U;
        for (;;) {
            game->ram[MYSMB_AREA_OBJECT_OFFSET] = slot;
            game->ram[MYSMB_AREA_PARSER_BEHIND] = 0U;
            offset = game->ram[MYSMB_AREA_DATA_OFFSET];
            if (game->ram[MYSMB_AREA_OBJECT_LENGTH + slot] < 0x80U)
                offset = game->ram[MYSMB_AREA_OBJECT_OFFSET_BUFFER + slot];
            base = (mysmb_u16)(((mysmb_u16)(game->ram[MYSMB_AREA_DATA_HIGH] - 0x80U) << 8U) |
                game->ram[MYSMB_AREA_DATA_LOW]);
            address = (mysmb_u16)(base + offset);
            if (address >= game->area_prg_size) return 0U;
            first = game->area_prg[address];
            decode_object = 0U;
            run_object = 0U;
            if (first != 0xfdU) {
                address = (mysmb_u16)(base + (mysmb_u8)(offset + 1U));
                if (address >= game->area_prg_size) return 0U;
                second = game->area_prg[address];
                row = (mysmb_u8)(first & 0x0fU);
                if (game->ram[MYSMB_AREA_OBJECT_LENGTH + slot] < 0x80U) {
                    decode_object = 1U;
                }
                else {
                    if ((second & 0x80U) != 0U &&
                        game->ram[MYSMB_AREA_OBJECT_PAGE_SELECT] == 0U) {
                        game->ram[MYSMB_AREA_OBJECT_PAGE_SELECT]++;
                        game->ram[MYSMB_AREA_OBJECT_PAGE]++;
                    }
                    if (row == 0x0dU && (second & 0x40U) == 0U &&
                        game->ram[MYSMB_AREA_OBJECT_PAGE_SELECT] == 0U) {
                        game->ram[MYSMB_AREA_OBJECT_PAGE] = (mysmb_u8)(second & 0x1fU);
                        game->ram[MYSMB_AREA_OBJECT_PAGE_SELECT]++;
                    }
                    else if ((row == 0x0eU && game->ram[MYSMB_AREA_BACKLOADING] != 0U) ||
                        game->ram[MYSMB_AREA_OBJECT_PAGE] >= game->ram[MYSMB_AREA_CURRENT_PAGE]) {
                        decode_object = 1U;
                    }
                    else {
                        game->ram[MYSMB_AREA_PARSER_BEHIND]++;
                    }
                    if (decode_object == 0U) {
                        game->ram[MYSMB_AREA_DATA_OFFSET]++;
                        game->ram[MYSMB_AREA_DATA_OFFSET]++;
                        game->ram[MYSMB_AREA_OBJECT_PAGE_SELECT] = 0U;
                    }
                }
                if (decode_object != 0U) {
                    /* ChkRow14 writes its addend before any page/column exit.
                     * Row13's LeavePar retains this write but preserves00. */
                    dispatch_offset = row == 0x0fU ? 0x10U :
                        (row == 0x0cU ? 0x08U : 0U);
                    game->ram[7U] = dispatch_offset;
                    if (row == 0x0dU) {
                        dispatch_offset = 0x22U;
                        game->ram[7U] = dispatch_offset;
                    }
                    if (row != 0x0dU || (second & 0x40U) != 0U) {
                        if (row == 0x0eU) {
                            game->ram[7U] = 0U;
                            object_id = 0x2eU;
                        }
                        else if (row == 0x0dU) {
                            if ((second & 0x7fU) == 0x4bU)
                                game->ram[MYSMB_AREA_LOOP_COMMAND]++;
                            object_id = (mysmb_u8)(second & 0x3fU);
                        }
                        else if (row < 0x0cU && (second & 0x70U) == 0U) {
                            dispatch_offset = 0x16U;
                            game->ram[7U] = dispatch_offset;
                            object_id = (mysmb_u8)(second & 0x0fU);
                        }
                        else {
                            if (row < 0x0cU) {
                                game->ram[0U] = (mysmb_u8)(second & 0x70U);
                                if (game->ram[0U] == 0x70U && (second & 8U) != 0U)
                                    game->ram[0U] = 0U;
                                object_id = (mysmb_u8)(game->ram[0U] >> 4U);
                            }
                            else object_id = (mysmb_u8)((second & 0x70U) >> 4U);
                        }
                        game->ram[0U] = object_id;
                        if (game->ram[MYSMB_AREA_OBJECT_LENGTH + slot] < 0x80U) {
                            run_object = 1U;
                        }
                        else if (game->ram[MYSMB_AREA_OBJECT_PAGE] == game->ram[MYSMB_AREA_CURRENT_PAGE]) {
                            if (game->ram[MYSMB_AREA_BACKLOADING] != 0U) {
                                game->ram[MYSMB_AREA_BACKLOADING] = 0U;
                                game->ram[MYSMB_AREA_PARSER_BEHIND] = 0U;
                                game->ram[MYSMB_AREA_OBJECT_OFFSET] = 0U;
                            }
                            else if ((mysmb_u8)(first >> 4U) == game->ram[MYSMB_AREA_CURRENT_COLUMN]) {
                                run_object = 1U;
                            }
                        }
                        else if (row == 0x0eU && game->ram[MYSMB_AREA_BACKLOADING] != 0U) {
                            run_object = 1U;
                        }
                        if (run_object != 0U) {
                            if (game->ram[MYSMB_AREA_OBJECT_LENGTH + slot] >= 0x80U) {
                                game->ram[MYSMB_AREA_OBJECT_OFFSET_BUFFER + slot] = game->ram[MYSMB_AREA_DATA_OFFSET];
                                game->ram[MYSMB_AREA_DATA_OFFSET]++;
                                game->ram[MYSMB_AREA_DATA_OFFSET]++;
                                game->ram[MYSMB_AREA_OBJECT_PAGE_SELECT] = 0U;
                            }
                            mysmb_game_jump_engine_state(game, 0x9666U,
                                (mysmb_u8)(object_id + dispatch_offset));
                            mysmb_area_apply_parser_object(game, slot, first, second);
                        }
                    }
                }
            }
            /* ChkLength reloads ObjectOffset, including InitRear's slot0. */
            slot = game->ram[MYSMB_AREA_OBJECT_OFFSET];
            if (game->ram[MYSMB_AREA_OBJECT_LENGTH + slot] < 0x80U)
                game->ram[MYSMB_AREA_OBJECT_LENGTH + slot]--;
            if (slot == 0U) break;
            slot--;
        }
    } while (game->ram[MYSMB_AREA_PARSER_BEHIND] != 0U ||
        game->ram[MYSMB_AREA_BACKLOADING] != 0U);
    return 1U;
}
