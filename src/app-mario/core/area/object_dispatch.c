#include "core/area.h"
#include "core/area/object_dispatch.h"
#include "core/player.h"
#include "core/enemy/init.h"
#include "core/objects.h"
#include "core/frame_root.h"

enum {
    MYSMB_AREA_CANNON_OFFSET = 0x046aU,
    MYSMB_AREA_CANNON_PAGE = 0x046bU,
    MYSMB_AREA_CANNON_X = 0x0471U,
    MYSMB_AREA_CANNON_Y = 0x0477U,
    MYSMB_AREA_OBJECT_OFFSET = 0x0008U,
    MYSMB_AREA_CURRENT_PAGE = 0x0725U,
    MYSMB_AREA_OBJECT_LENGTH = 0x0730U,
    MYSMB_AREA_SCROLL_LOCK = 0x0723U,
    MYSMB_AREA_TYPE = 0x074eU,
    MYSMB_AREA_DATA_LOW = 0x00e7U,
    MYSMB_AREA_DATA_HIGH = 0x00e8U,
    MYSMB_WORLD_NUMBER = 0x075fU,
    MYSMB_AREA_NUMBER = 0x0760U,
    MYSMB_AREA_TERRAIN = 0x0727U,
    MYSMB_AREA_STYLE = 0x0733U,
    MYSMB_AREA_FOREGROUND = 0x0741U,
    MYSMB_AREA_BACKGROUND = 0x0742U,
    MYSMB_AREA_CLOUD_OVERRIDE = 0x0743U,
    MYSMB_AREA_BACKGROUND_COLOR = 0x0744U,
    MYSMB_AREA_WORLD_NUMBER = 0x075fU,
    MYSMB_AREA_CURRENT_COLUMN = 0x0726U,
    MYSMB_AREA_HIDDEN_1UP_FLAG = 0x075dU,
    MYSMB_AREA_METATILE_BUFFER = 0x06a1U,
    MYSMB_AREA_VRAM_ADDRESS_CONTROL = 0x0773U,
    MYSMB_AREA_OBJECT_OFFSET_BUFFER = 0x072dU,
    MYSMB_AREA_STAIRCASE_CONTROL = 0x0734U,
    MYSMB_AREA_OBJECT_HEIGHT = 0x0735U,
    MYSMB_AREA_MUSHROOM_HALF_LENGTH = 0x0736U,
    MYSMB_AREA_WARP_ZONE_CONTROL = 0x06d6U,
    MYSMB_AREA_ENEMY_FRENZY_QUEUE = 0x06cdU,
    MYSMB_ENEMY_FLAG = 0x000fU,
    MYSMB_ENEMY_ID = 0x0016U,
    MYSMB_ENEMY_PAGE = 0x006eU,
    MYSMB_ENEMY_X = 0x0087U,
    MYSMB_ENEMY_Y_HIGH = 0x00b6U,
    MYSMB_ENEMY_Y = 0x00cfU
};

static mysmb_u8 mysmb_area_render_under_part(struct mysmb_game *game,
                                         mysmb_u8 row,
                                         mysmb_u8 height,
                                         mysmb_u8 metatile);
static void mysmb_area_col_obj(struct mysmb_game *game, mysmb_u8 row,
                               mysmb_u8 metatile);
static void mysmb_area_chain_obj(struct mysmb_game *game);
static void mysmb_area_castle_bridge_obj(struct mysmb_game *game,
                                         mysmb_u8 slot);
static void mysmb_area_axe_obj(struct mysmb_game *game);
static void mysmb_area_empty_block(struct mysmb_game *game);

static mysmb_u8 mysmb_area_find_empty_enemy_slot(const struct mysmb_game *game,
                                                  mysmb_u8 *slot)
{
    *slot = 0U;
    while (*slot < 5U && game->ram[MYSMB_ENEMY_FLAG + *slot] != 0U) (*slot)++;
    return *slot < 5U ? 1U : 0U;
}

/* ROM $9bbb-$9bca GetLrgObjAttrib. INY wraps the offset, not the
 * effective address. The low nibble of the first byte belongs to $07. */
mysmb_u8 mysmb_area_get_large_object_attributes(struct mysmb_game *game,
                                                 mysmb_u8 slot)
{
    mysmb_u16 base, first, second;
    mysmb_u8 offset;

    base = (mysmb_u16)(((mysmb_u16)game->ram[MYSMB_AREA_DATA_HIGH] << 8U) |
                       game->ram[MYSMB_AREA_DATA_LOW]);
    base = (mysmb_u16)(base - 0x8000U);
    offset = game->ram[MYSMB_AREA_OBJECT_OFFSET_BUFFER + slot];
    first = (mysmb_u16)(base + offset);
    second = (mysmb_u16)(base + (mysmb_u8)(offset + 1U));
    if (game->area_prg == 0 || first >= game->area_prg_size ||
        second >= game->area_prg_size) return 0U;
    game->ram[7U] = (mysmb_u8)(game->area_prg[first] & 0x0fU);
    return (mysmb_u8)(game->area_prg[second] & 0x0fU);
}

/* ROM $9baf-$9bba ChkLrgObjFixedLength / LenSet. Return original carry. */
mysmb_u8 mysmb_area_check_fixed_length(struct mysmb_game *game,
                                        mysmb_u8 slot, mysmb_u8 length)
{
    if (game->ram[MYSMB_AREA_OBJECT_LENGTH + slot] < 0x80U) return 0U;
    game->ram[MYSMB_AREA_OBJECT_LENGTH + slot] = length;
    return 1U;
}

/* ROM $9bac ChkLrgObjLength retains decoded Y even if the slot is set. */
mysmb_u8 mysmb_area_check_large_length(struct mysmb_game *game,
                                        mysmb_u8 slot, mysmb_u8 *length)
{
    *length = mysmb_area_get_large_object_attributes(game, slot);
    return mysmb_area_check_fixed_length(game, slot, *length);
}

/* ROM $9bcb-$9bd2 GetAreaObjXPosition. */
mysmb_u8 mysmb_area_object_x_position(const struct mysmb_game *game)
{
    return (mysmb_u8)(game->ram[MYSMB_AREA_CURRENT_COLUMN] << 4U);
}

/* ROM $9bd3-$9bdc GetAreaObjYPosition. */
mysmb_u8 mysmb_area_object_y_position(const struct mysmb_game *game)
{
    return (mysmb_u8)((game->ram[7U] << 4U) + 32U);
}

/* ROM $9b7d-$9bab RenderUnderPart. A foreground object may fill downward,
 * but the source preserves ledge centers, palette-three objects, and the
 * mushroom stem/top interaction in the metatile staging column. */
static mysmb_u8 mysmb_area_render_under_part(struct mysmb_game *game,
                                         mysmb_u8 row,
                                         mysmb_u8 height,
                                         mysmb_u8 metatile)
{
    mysmb_u8 existing;

    do {
        /* ROM re-enters RenderUnderPart with the decremented Y value. */
        game->ram[MYSMB_AREA_OBJECT_HEIGHT] = height;
        existing = game->ram[MYSMB_AREA_METATILE_BUFFER + row];
        if (existing == 0U || existing == 0xc0U ||
            (existing != 0x17U && existing != 0x1aU && existing < 0xc0U &&
             (existing != 0x54U || metatile != 0x50U))) {
            game->ram[MYSMB_AREA_METATILE_BUFFER + row] = metatile;
        }
        row++;
        if (row >= 13U) break;
        height = (mysmb_u8)(game->ram[MYSMB_AREA_OBJECT_HEIGHT] - 1U);
    } while (height < 0x80U);
    return row;
}

/* ROM $9b3d HoleMetatiles through $9b73 NoWhirlP. Cannon and whirlpool
 * arrays alias the same RAM; whirlpool registration wraps after five slots. */
static const mysmb_u8 mysmb_area_hole_metatiles[4] = {0x87U, 0U, 0U, 0U};

static void mysmb_area_hole_empty(struct mysmb_game *game, mysmb_u8 slot)
{
    mysmb_u8 length, offset, x;

    if (mysmb_area_check_large_length(game, slot, &length) != 0U) {
        if (game->ram[MYSMB_AREA_TYPE] == 0U) {
            offset = game->ram[MYSMB_AREA_CANNON_OFFSET];
            x = mysmb_area_object_x_position(game);
            game->ram[MYSMB_AREA_CANNON_X + offset] = (mysmb_u8)(x - 16U);
            game->ram[MYSMB_AREA_CANNON_PAGE + offset] =
                (mysmb_u8)(game->ram[MYSMB_AREA_CURRENT_PAGE] - (x < 16U ? 1U : 0U));
            game->ram[MYSMB_AREA_CANNON_Y + offset] =
                (mysmb_u8)((length + 2U) << 4U);
            offset++;
            if (offset >= 5U) offset = 0U;
            /* StrWOffset. */
            game->ram[MYSMB_AREA_CANNON_OFFSET] = offset;
        }
    }
    /* NoWhirlP: drawing is independent of the water/initialization gates. */
    mysmb_area_render_under_part(game, 8U, 15U,
        mysmb_area_hole_metatiles[game->ram[MYSMB_AREA_TYPE]]);
}

/* ROM BulletBillCannon -> SetupCannon -> StrCOffset ($9a69-$9aa4).
 * The top/middle stores are unconditional; only the base uses UnderPart's
 * overlap rules. GetAreaObjYPosition retains the original attribute row. */
static void mysmb_area_setup_cannon(struct mysmb_game *game)
{
    mysmb_u8 slot;

    slot = game->ram[MYSMB_AREA_CANNON_OFFSET];
    game->ram[MYSMB_AREA_CANNON_Y + slot] =
        mysmb_area_object_y_position(game);
    game->ram[MYSMB_AREA_CANNON_PAGE + slot] =
        game->ram[MYSMB_AREA_CURRENT_PAGE];
    game->ram[MYSMB_AREA_CANNON_X + slot] =
        mysmb_area_object_x_position(game);
    slot++;
    if (slot >= 6U) slot = 0U;
    /* StrCOffset: the six-entry cannon/whirlpool ring has one offset. */
    game->ram[MYSMB_AREA_CANNON_OFFSET] = slot;
}

static void mysmb_area_bullet_bill_cannon(struct mysmb_game *game)
{
    mysmb_u8 row;
    mysmb_u8 height;

    height = mysmb_area_get_large_object_attributes(game,
        game->ram[MYSMB_AREA_OBJECT_OFFSET]);
    row = game->ram[7U];
    game->ram[MYSMB_AREA_METATILE_BUFFER + row] = 0x64U;
    row++;
    height--;
    if (height < 0x80U) {
        game->ram[MYSMB_AREA_METATILE_BUFFER + row] = 0x65U;
        row++;
        height--;
        if (height < 0x80U)
            mysmb_area_render_under_part(game, row, height, 0x66U);
    }
    mysmb_area_setup_cannon(game);
}

/* ROM $96f2-$9737 ScrollLockObject_Warp through AreaFrenzy.  These entries
 * are selected from the row-13 JumpEngine after DecodeAreaData has placed
 * the low-six-bit selector in $00. */
/* ROM $9716-$9725 KillEnemies.  Preserve the entry A value in the source
 * scratch byte before loading zero; callers and adjacent area-parser branches
 * may observe $00 after this primitive returns. */
void mysmb_area_kill_enemies(struct mysmb_game *game, mysmb_u8 id)
{
    mysmb_u8 slot;

    game->ram[0x0000U] = id;
    slot = 5U;
    do {
        slot--;
        if (game->ram[MYSMB_ENEMY_ID + slot] == id)
            game->ram[MYSMB_ENEMY_FLAG + slot] = 0U;
    } while (slot != 0U);
}

static void mysmb_area_scroll_lock_warp(struct mysmb_game *game)
{
    mysmb_u8 selector;

    selector = 4U;
    if (game->ram[MYSMB_AREA_WORLD_NUMBER] != 0U) {
        selector++;
        if (game->ram[MYSMB_AREA_TYPE] == 1U) selector++;
    }
    game->ram[MYSMB_AREA_WARP_ZONE_CONTROL] = selector;
    (void)mysmb_area_queue_game_text(game, selector);
    mysmb_area_kill_enemies(game, 13U);
    game->ram[MYSMB_AREA_SCROLL_LOCK] ^= 1U;
}

static void mysmb_area_queue_frenzy(struct mysmb_game *game, mysmb_u8 selector)
{
    static const mysmb_u8 frenzy_ids[3] = { 20U, 23U, 24U };
    mysmb_u8 id;
    mysmb_u8 slot;

    id = frenzy_ids[(mysmb_u8)(selector - 8U)];
    slot = 5U;
    do {
        slot--;
        if (game->ram[MYSMB_ENEMY_ID + slot] == id) {
            id = 0U;
            break;
        }
    } while (slot != 0U);
    game->ram[MYSMB_AREA_ENEMY_FRENZY_QUEUE] = id;
}

/* ROM TreeLedge through MushLExit. Attribute decoding belongs to the
 * original helper; ProcessAreaData owns the post-handler length decrement. */
static void mysmb_area_style_ledge(struct mysmb_game *game, mysmb_u8 slot, mysmb_u8 style)
{
    mysmb_u8 row, length;
    mysmb_u8 object_length, initialized;

    object_length = game->ram[MYSMB_AREA_OBJECT_LENGTH + slot];
    initialized = 0U;
    if (style == 0U) length = mysmb_area_get_large_object_attributes(game, slot);
    else initialized = mysmb_area_check_large_length(game, slot, &length);
    row = game->ram[7U];
    if (style == 0U) {
        if (object_length == 0U) {
            mysmb_area_render_under_part(game, row, 0U, 0x18U);
            return;
        }
        if (object_length >= 0x80U) {
            game->ram[MYSMB_AREA_OBJECT_LENGTH + slot] = length;
            if ((game->ram[MYSMB_AREA_CURRENT_PAGE] |
                 game->ram[MYSMB_AREA_CURRENT_COLUMN]) != 0U) {
                mysmb_area_render_under_part(game, row, 0U, 0x16U);
                return;
            }
        }
        game->ram[MYSMB_AREA_METATILE_BUFFER + row] = 0x17U;
        mysmb_area_render_under_part(game, (mysmb_u8)(row + 1U), 15U, 0x4cU);
        return;
    }

    game->ram[0x0006U] = length;
    if (initialized != 0U) {
        game->ram[MYSMB_AREA_MUSHROOM_HALF_LENGTH + slot] =
            (mysmb_u8)(length >> 1U);
        mysmb_area_render_under_part(game, row, 0U, 0x19U);
        return;
    }
    if (object_length == 0U) {
        mysmb_area_render_under_part(game, row, 0U, 0x1bU);
        return;
    }
    game->ram[0x0006U] = game->ram[MYSMB_AREA_MUSHROOM_HALF_LENGTH + slot];
    game->ram[MYSMB_AREA_METATILE_BUFFER + row] = 0x1aU;
    if (object_length != game->ram[0x0006U]) return;
    game->ram[MYSMB_AREA_METATILE_BUFFER + row + 1U] = 0x4fU;
    mysmb_area_render_under_part(game, (mysmb_u8)(row + 2U), 15U, 0x50U);
}

static void mysmb_area_pulley_rope(struct mysmb_game *game, mysmb_u8 slot)
{
    mysmb_u8 length;
    mysmb_u8 object_length;
    mysmb_u8 metatile;

    object_length = game->ram[MYSMB_AREA_OBJECT_LENGTH + slot];
    if (mysmb_area_check_large_length(game, slot, &length) != 0U) {
        metatile = 0x42U;
    }
    else if (object_length != 0U) {
        metatile = 0x41U;
    }
    else {
        metatile = 0x43U;
    }
    game->ram[MYSMB_AREA_METATILE_BUFFER] = metatile;
}

/* ROM $99bb-$99cc.  The row-15 JumpEngine entries deliberately share the
 * DrawRope tail route.  Keep the two callers distinct: BalancePlatRope
 * clears its lower staging rows before it reloads the decoded low nibble. */
static void mysmb_area_draw_rope(struct mysmb_game *game, mysmb_u8 row,
                                 mysmb_u8 height)
{
    /* DrawRope: LDA #$40; JMP RenderUnderPart. */
    mysmb_area_render_under_part(game, row, height, 0x40U);
}

static void mysmb_area_endless_rope(struct mysmb_game *game)
{
    /* EndlessRope: LDX #$00; LDY #$0f; JMP DrawRope. */
    mysmb_area_draw_rope(game, 0U, 15U);
}

static void mysmb_area_balance_platform_rope(struct mysmb_game *game)
{
    mysmb_u8 height;

    /* BalancePlatRope saves X across the blanking call, then GetLrgObjAttrib
     * supplies the second-byte low nibble in Y before it enters DrawRope
     * with X=$01.  This native route has parameters rather than CPU X/Y, so
     * only the exact RAM-visible effects are represented here. */
    mysmb_area_render_under_part(game, 1U, 15U, 0x44U);
    height = mysmb_area_get_large_object_attributes(game,
        game->ram[MYSMB_AREA_OBJECT_OFFSET]);
    mysmb_area_draw_rope(game, 1U, height);
}

/* ROM $99ee-$99fa CoinMetatileData and RowOfCoins.  The four entries are
 * selected only by AreaType; GetRow remains the separately owned common
 * length/row renderer that this selector tail-calls in the original. */
static const mysmb_u8 mysmb_area_coin_metatile_data[4] = {
    0xc3U, 0xc2U, 0xc2U, 0xc2U
};

/* ROM $99fb-$9a24 C_ObjectRow through ColObj.  The decoder's row-13
 * selector is 2, 3 or 4, so the source deliberately indexes both tables at
 * selector minus two. */
static const mysmb_u8 mysmb_area_c_object_row[3] = { 0x06U, 0x07U, 0x08U };
static const mysmb_u8 mysmb_area_c_object_metatile[3] = {
    0xc5U, 0x0cU, 0x89U
};

/* ROM $9a25/$9a29 SolidBlockMetatiles / BrickMetatiles. */
static const mysmb_u8 mysmb_area_solid_block_metatiles[4] = {
    0x69U, 0x61U, 0x61U, 0x62U
};
static const mysmb_u8 mysmb_area_brick_metatiles[5] = {
    0x22U, 0x51U, 0x52U, 0x52U, 0x88U
};

/* ROM $9a48 DrawRow: reload the attribute row and discard vertical extent.
 * The metatile argument preserves the value held by PHA/PLA in the source. */
static void mysmb_area_draw_row(struct mysmb_game *game, mysmb_u8 metatile)
{
    mysmb_area_render_under_part(game, game->ram[0x0007U], 0U, metatile);
}

/* ROM $9a44 GetRow -> ChkLrgObjLength -> DrawRow. */
static void mysmb_area_get_row(struct mysmb_game *game, mysmb_u8 slot, mysmb_u8 metatile)
{
    mysmb_u8 second;
    (void)mysmb_area_check_large_length(game, slot, &second);
    mysmb_area_draw_row(game, metatile);
}

/* ROM $9a38 DrawBricks retains the caller's selected table index. */
static void mysmb_area_draw_bricks(struct mysmb_game *game, mysmb_u8 slot, mysmb_u8 index)
{
    mysmb_area_get_row(game, slot, mysmb_area_brick_metatiles[index]);
}

/* ROM $9a2e RowOfBricks: only this entry has CloudTypeOverride. */
static void mysmb_area_row_of_bricks(struct mysmb_game *game, mysmb_u8 slot)
{
    mysmb_u8 index;
    index = game->ram[MYSMB_AREA_TYPE];
    if (game->ram[MYSMB_AREA_CLOUD_OVERRIDE] != 0U) index = 4U;
    mysmb_area_draw_bricks(game, slot, index);
}

/* ROM $9a3e RowOfSolidBlocks falls through to GetRow. */
static void mysmb_area_row_of_solid_blocks(struct mysmb_game *game, mysmb_u8 slot)
{
    mysmb_area_get_row(game, slot, mysmb_area_solid_block_metatiles[game->ram[MYSMB_AREA_TYPE]]);
}

/* ROM $9a5f GetRow2 keeps the decoded low-nibble vertical extent. */
static void mysmb_area_get_row2(struct mysmb_game *game, mysmb_u8 metatile)
{
    mysmb_u8 second;
    second = mysmb_area_get_large_object_attributes(game,
        game->ram[MYSMB_AREA_OBJECT_OFFSET]);
    mysmb_area_render_under_part(game, game->ram[7U], second, metatile);
}

/* ROM $9a50 ColumnOfBricks: no cloud override. */
static void mysmb_area_column_of_bricks(struct mysmb_game *game)
{
    mysmb_area_get_row2(game, mysmb_area_brick_metatiles[game->ram[MYSMB_AREA_TYPE]]);
}

/* ROM $9a59 ColumnOfSolidBlocks falls through to GetRow2. */
static void mysmb_area_column_of_solid_blocks(struct mysmb_game *game)
{
    mysmb_area_get_row2(game, mysmb_area_solid_block_metatiles[game->ram[MYSMB_AREA_TYPE]]);
}

static void mysmb_area_row_of_coins(struct mysmb_game *game, mysmb_u8 slot)
{
    /* RowOfCoins: LDY AreaType; LDA CoinMetatileData,Y; JMP GetRow. */
    mysmb_area_get_row(game, slot, mysmb_area_coin_metatile_data[game->ram[MYSMB_AREA_TYPE]]);
}

/* ROM $9a20 ColObj: LDY #$00; JMP RenderUnderPart. */
static void mysmb_area_col_obj(struct mysmb_game *game, mysmb_u8 row,
                               mysmb_u8 metatile)
{
    mysmb_area_render_under_part(game, row, 0U, metatile);
}

/* ROM $9a0e ChainObj: the row-13 decoder selector chooses the paired
 * row/metatile table entries before tail-entering ColObj. */
static void mysmb_area_chain_obj(struct mysmb_game *game)
{
    mysmb_u8 index;

    index = (mysmb_u8)(game->ram[0x0000U] - 2U);
    mysmb_area_col_obj(game, mysmb_area_c_object_row[index],
                        mysmb_area_c_object_metatile[index]);
}

/* ROM $9a01 CastleBridgeObj: LDY #$0c; JSR ChkLrgObjFixedLength;
 * JMP ChainObj.  The generic parser owns the helper's persistent slot and
 * post-handler decrement; this entry supplies its fixed initial length. */
static void mysmb_area_castle_bridge_obj(struct mysmb_game *game,
                                         mysmb_u8 slot)
{
    (void)mysmb_area_check_fixed_length(game, slot, 12U);
    mysmb_area_chain_obj(game);
}

/* ROM $9a09 AxeObj falls through to ChainObj after selecting address
 * control eight. */
static void mysmb_area_axe_obj(struct mysmb_game *game)
{
    game->ram[MYSMB_AREA_VRAM_ADDRESS_CONTROL] = 8U;
    mysmb_area_chain_obj(game);
}

/* ROM $9a19 EmptyBlock obtains the decoded row through GetLrgObjAttrib,
 * loads $c4 and falls into the common one-column ColObj tail. */
static void mysmb_area_empty_block(struct mysmb_game *game)
{
    mysmb_u8 row;
    (void)mysmb_area_get_large_object_attributes(game,
        game->ram[MYSMB_AREA_OBJECT_OFFSET]);
    row = game->ram[7U];
    mysmb_area_col_obj(game, row, 0xc4U);
}

/* ROM $4014-$4091 static object handlers. The caller has already admitted the
 * object to a persistent parser slot and filled the terrain column; these
 * handlers overwrite only its selected metatile rows. */
/* ROM $9b36 GetAreaObjectID -> $9b3c ExitDecBlock. SEC/SBC #0 preserves
 * the decoded byte; the return is also the hidden-disabled exit. */
static mysmb_u8 mysmb_area_get_object_id(const struct mysmb_game *game)
{
    return game->ram[0U];
}

/* ROM $9b2c DrawQBlk: retain the selected tile across row decode, then
 * use DrawRow so existing foreground and height state obey UnderPart. */
static void mysmb_area_draw_question_block(struct mysmb_game *game, mysmb_u8 index)
{
    mysmb_u8 metatile;
    metatile = mysmb_brick_question_metatiles[index];
    (void)mysmb_area_get_large_object_attributes(game,
        game->ram[MYSMB_AREA_OBJECT_OFFSET]);
    mysmb_area_draw_row(game, metatile);
}

/* ROM $9b19 BrickWithItem -> $9b28 BWithL -> DrawQBlk. */
static void mysmb_area_brick_with_item(struct mysmb_game *game)
{
    mysmb_u8 adder;
    game->ram[7U] = mysmb_area_get_object_id(game);
    adder = game->ram[MYSMB_AREA_TYPE] == 1U ? 0U : 5U;
    mysmb_area_draw_question_block(game, (mysmb_u8)(adder + game->ram[7U]));
}

/* ROM $9b01 Hidden1UpBlock, including its ExitDecBlock branch. */
static void mysmb_area_hidden_1up_block(struct mysmb_game *game)
{
    if (game->ram[MYSMB_AREA_HIDDEN_1UP_FLAG] == 0U) return;
    game->ram[MYSMB_AREA_HIDDEN_1UP_FLAG] = 0U;
    mysmb_area_brick_with_item(game);
}

/* ROM $9b0e QuestionBlock. */
static void mysmb_area_question_block(struct mysmb_game *game)
{
    mysmb_area_draw_question_block(game, mysmb_area_get_object_id(game));
}

/* ROM $9b14 BrickWithCoins falls through to BrickWithItem. */
static void mysmb_area_brick_with_coins(struct mysmb_game *game)
{
    game->ram[0x06bcU] = 0U;
    mysmb_area_brick_with_item(game);
}

/* ROM $9ad3-$9b00 Jumpspring. The caller does not branch on allocation
 * carry: a full ordinary pool uses slot five, including flag INC/wrap. */
static void mysmb_area_jumpspring(struct mysmb_game *game)
{
    mysmb_u8 row;
    mysmb_u8 slot;

    (void)mysmb_area_get_large_object_attributes(game,
        game->ram[MYSMB_AREA_OBJECT_OFFSET]);
    row = game->ram[7U];
    (void)mysmb_area_find_empty_enemy_slot(game, &slot);
    game->ram[MYSMB_ENEMY_X + slot] =
        mysmb_area_object_x_position(game);
    game->ram[MYSMB_ENEMY_PAGE + slot] = game->ram[MYSMB_AREA_CURRENT_PAGE];
    game->ram[MYSMB_ENEMY_Y + slot] = mysmb_area_object_y_position(game);
    game->ram[0x58U + slot] = game->ram[MYSMB_ENEMY_Y + slot];
    game->ram[MYSMB_ENEMY_ID + slot] = 0x32U;
    game->ram[MYSMB_ENEMY_Y_HIGH + slot] = 1U;
    game->ram[MYSMB_ENEMY_FLAG + slot]++;
    game->ram[MYSMB_AREA_METATILE_BUFFER + row] = 0x67U;
    game->ram[MYSMB_AREA_METATILE_BUFFER + row + 1U] = 0x68U;
}

/* ROM $9aa5/$9aae: both tables are consumed after the control decrement. */
static const mysmb_u8 mysmb_area_staircase_height[9] = {
    7U, 7U, 6U, 5U, 4U, 3U, 2U, 1U, 0U
};
static const mysmb_u8 mysmb_area_staircase_row[9] = {
    3U, 3U, 4U, 5U, 6U, 7U, 8U, 9U, 10U
};

/* ROM $9ab7 StaircaseObject -> $9ac1 NextStair. */
static void mysmb_area_staircase_object(struct mysmb_game *game, mysmb_u8 slot)
{
    mysmb_u8 second;
    mysmb_u8 index, row, height;

    /* ChkLrgObjLength always decodes the row, including continuation. */
    if (mysmb_area_check_large_length(game, slot, &second) != 0U) {
        game->ram[MYSMB_AREA_STAIRCASE_CONTROL] = 9U;
    }
    /* NextStair: DEC precedes both indexed reads. */
    game->ram[MYSMB_AREA_STAIRCASE_CONTROL]--;
    index = game->ram[MYSMB_AREA_STAIRCASE_CONTROL];
    if (index < 9U) {
        row = mysmb_area_staircase_row[index];
        height = mysmb_area_staircase_height[index];
    } else {
        /* Preserve original adjacent-ROM reads for a nonstandard index;
         * no host out-of-bounds access or invented clamp to the last step. */
        if (game->area_prg == 0 || game->area_prg_size <= 0x1aaeU + index)
            return;
        row = game->area_prg[0x1aaeU + index];
        height = game->area_prg[0x1aa5U + index];
    }
    mysmb_area_render_under_part(game, row, height, 0x61U);
}

/* ROM $98dd VerticalPipeData is shared by vertical and intro pipes. */
static const mysmb_u8 mysmb_area_vertical_pipe_data[8] = {
    0x11U, 0x10U, 0x15U, 0x14U, 0x13U, 0x12U, 0x15U, 0x14U
};

/* Indexed reads retain the original table base even when Y selects adjacent
 * ROM bytes. The bound owner source supplies those bytes without a host
 * array overrun; prefix-only fixtures retain their declared table values. */
static mysmb_u8 mysmb_area_indexed_metatile(const struct mysmb_game *game,
    const mysmb_u8 *prefix, mysmb_u16 count, mysmb_u16 base,
    mysmb_u16 index)
{
    mysmb_u16 address;

    if (index < count) return prefix[index];
    address = (mysmb_u16)(base + index);
    if (game->area_prg == 0 || address >= game->area_prg_size) return 0U;
    return game->area_prg[address];
}

/* ROM $98b3-$98dc RenderSidewaysPipe. Return the source carry decision;
 * UnderPart's returned X, rather than the requested height, selects the lip. */
static mysmb_u8 mysmb_area_render_sideways_pipe(struct mysmb_game *game,
    mysmb_u8 slot, mysmb_u8 height)
{
    static const mysmb_u8 shaft[4] = {0x15U, 0x14U, 0U, 0U};
    static const mysmb_u8 top[4] = {0x15U, 0x1eU, 0x1dU, 0x1cU};
    static const mysmb_u8 bottom[4] = {0x15U, 0x21U, 0x20U, 0x1fU};
    mysmb_u8 row, selector, metatile, skip_blank;

    game->ram[5U] = (mysmb_u8)(height - 2U);
    selector = game->ram[MYSMB_AREA_OBJECT_LENGTH + slot];
    game->ram[6U] = selector;
    row = (mysmb_u8)(game->ram[5U] + 1U);
    metatile = mysmb_area_indexed_metatile(game, shaft, 4U, 0x189fU, selector);
    skip_blank = 1U;
    if (metatile != 0U) {
        row = mysmb_area_render_under_part(game, 0U, game->ram[5U], metatile);
        skip_blank = 0U;
    }
    selector = game->ram[6U];
    game->ram[MYSMB_AREA_METATILE_BUFFER + row] =
        mysmb_area_indexed_metatile(game, top, 4U, 0x18a3U, selector);
    game->ram[MYSMB_AREA_METATILE_BUFFER + 1U + row] =
        mysmb_area_indexed_metatile(game, bottom, 4U, 0x18a7U, selector);
    return skip_blank;
}

/* ROM $9925-$9938 DrawPipe: restore the saved selector, write the top,
 * then tail-enter UnderPart with the byte-decremented vertical extent. */
static void mysmb_area_draw_pipe(struct mysmb_game *game, mysmb_u8 selector)
{
    mysmb_u8 row, height;

    row = game->ram[7U];
    game->ram[MYSMB_AREA_METATILE_BUFFER + row] =
        mysmb_area_indexed_metatile(game, mysmb_area_vertical_pipe_data,
            8U, 0x18ddU, selector);
    row++;
    height = (mysmb_u8)(game->ram[6U] - 1U);
    mysmb_area_render_under_part(game, row, height,
        mysmb_area_indexed_metatile(game, mysmb_area_vertical_pipe_data,
            8U, 0x18ddU, (mysmb_u16)selector + 2U));
}

void mysmb_area_apply_parser_object(struct mysmb_game *game,
                                           mysmb_u8 slot,
                                           mysmb_u8 first,
                                           mysmb_u8 second)
{
    static const mysmb_u8 castle_metatiles[55] = {
        0U,0x45U,0x45U,0x45U,0U, 0U,0x48U,0x47U,0x46U,0U,
        0x45U,0x49U,0x49U,0x49U,0x45U, 0x47U,0x47U,0x4aU,0x47U,0x47U,
        0x47U,0x47U,0x4bU,0x47U,0x47U, 0x49U,0x49U,0x49U,0x49U,0x49U,
        0x47U,0x4aU,0x47U,0x4aU,0x47U, 0x47U,0x4bU,0x47U,0x4bU,0x47U,
        0x47U,0x47U,0x47U,0x47U,0x47U, 0x4aU,0x47U,0x4aU,0x47U,0x4aU,
        0x4bU,0x47U,0x4bU,0x47U,0x4bU
    };
    mysmb_u8 row;
    mysmb_u8 kind;
    mysmb_u8 area_type;
    mysmb_u8 value;
    mysmb_u8 height;

    row = (mysmb_u8)(first & 0x0fU);
    kind = (mysmb_u8)((second & 0x70U) >> 4U);
    if (row == 13U) {
        /* Row 13 has a dedicated low-six-bit object table.  Dynamic flag,
         * victory, and warp state remains outside this static renderer. */
        value = (mysmb_u8)(second & 0x3fU);
        if (value == 0U) {
            (void)mysmb_area_check_fixed_length(game, slot, 3U);
            if (mysmb_area_render_sideways_pipe(game, slot, 10U) == 0U) {
                for (row = 0U; row < 7U; ++row)
                    game->ram[MYSMB_AREA_METATILE_BUFFER + row] = 0U;
                game->ram[MYSMB_AREA_METATILE_BUFFER + 7U] =
                    mysmb_area_indexed_metatile(game,
                        mysmb_area_vertical_pipe_data, 8U, 0x18ddU,
                        game->ram[6U]);
            }
        }
        else if (value == 1U) {
            game->ram[MYSMB_AREA_METATILE_BUFFER] = 0x24U;
            /* FlagpoleObject calls RenderUnderPart for the shaft.  Its
             * overlay policy and final ObjectHeight write are observable by
             * subsequent parser objects, so this cannot be a direct fill. */
            mysmb_area_render_under_part(game, 1U, 8U, 0x25U);
            game->ram[MYSMB_AREA_METATILE_BUFFER + 10U] = 0x61U;
            mysmb_objects_start_flagpole(game,
                game->ram[MYSMB_AREA_CURRENT_PAGE],
                mysmb_area_object_x_position(game));
        }
        else if (value == 2U) mysmb_area_axe_obj(game);
        else if (value == 3U) mysmb_area_chain_obj(game);
        else if (value == 4U) mysmb_area_castle_bridge_obj(game, slot);
        else if (value == 5U) {
            mysmb_area_scroll_lock_warp(game);
        }
        else if (value == 6U || value == 7U) {
            game->ram[MYSMB_AREA_SCROLL_LOCK] ^= 1U;
        }
        else if (value >= 8U && value <= 10U) {
            mysmb_area_queue_frenzy(game, value);
        }
        return;
    }
    if (row == 14U) {
        if ((second & 0x40U) == 0U) {
            game->ram[MYSMB_AREA_TERRAIN] = (mysmb_u8)(second & 0x0fU);
            game->ram[MYSMB_AREA_BACKGROUND] = (mysmb_u8)((second & 0x30U) >> 4U);
        }
        else {
            value = (mysmb_u8)(second & 0x07U);
            if (value >= 4U) {
                game->ram[MYSMB_AREA_BACKGROUND_COLOR] = value;
                game->ram[MYSMB_AREA_FOREGROUND] = 0U;
            }
            else {
                game->ram[MYSMB_AREA_FOREGROUND] = value;
            }
        }
        return;
    }
    area_type = game->ram[MYSMB_AREA_TYPE];
    if (area_type >= 4U) return;
    /* Rows 12-15 select a different JumpEngine table.  In particular, the
     * two question-block rows use selector 6/7 and must not enter the
     * large-object vertical-pipe family. */
    if (row == 12U && kind == 0U) {
        mysmb_area_hole_empty(game, slot);
        return;
    }
    if (row == 12U && kind == 1U) {
        mysmb_area_pulley_rope(game, slot);
        return;
    }
    if (row == 12U && kind == 5U) {
        (void)mysmb_area_check_large_length(game, slot, &height);
        game->ram[MYSMB_AREA_METATILE_BUFFER + 10U] = 0x86U;
        mysmb_area_render_under_part(game, 11U, 1U, 0x87U);
        return;
    }
    if (row == 12U && (kind == 2U || kind == 3U || kind == 4U)) {
        (void)mysmb_area_check_large_length(game, slot, &height);
        row = kind == 2U ? 6U : (kind == 3U ? 7U : 9U);
        game->ram[MYSMB_AREA_METATILE_BUFFER + row] = 0x0bU;
        mysmb_area_render_under_part(game, (mysmb_u8)(row + 1U), 0U, 0x63U);
        return;
    }
    if (row == 12U && (kind == 6U || kind == 7U)) {
        (void)mysmb_area_check_large_length(game, slot, &height);
        game->ram[MYSMB_AREA_METATILE_BUFFER + (kind == 6U ? 3U : 7U)] = 0xc0U;
        return;
    }
    if (row == 15U && kind == 0U) {
        mysmb_area_endless_rope(game);
        return;
    }
    if (row == 15U && kind == 1U) {
        mysmb_area_balance_platform_rope(game);
        return;
    }
    if (row == 15U && kind == 2U) {
        /* ROM CastleObject: GetLrgObjAttrib returns the second-byte low
         * nibble in Y. The following STY $07 intentionally replaces the row
         * saved by that helper, so the render-buffer index is this nibble. */
        height = mysmb_area_get_large_object_attributes(game, slot);
        game->ram[7U] = height;
        (void)mysmb_area_check_fixed_length(game, slot, 4U);
        value = game->ram[MYSMB_AREA_OBJECT_LENGTH + slot];
        row = height;
        game->ram[6U] = 11U;
        do {
            game->ram[MYSMB_AREA_METATILE_BUFFER + row] =
                mysmb_area_indexed_metatile(game, castle_metatiles,
                    55U, 0x17cfU, value);
            row++;
            if (game->ram[6U] != 0U) {
                value = (mysmb_u8)(value + 5U);
                game->ram[6U]--;
            }
        } while (row != 11U);
        if (game->ram[MYSMB_AREA_CURRENT_PAGE] == 0U) return;
        value = game->ram[MYSMB_AREA_OBJECT_LENGTH + slot];
        if (value == 1U || (height == 0U && value == 3U)) {
            game->ram[MYSMB_AREA_METATILE_BUFFER + 10U] = 0x52U;
            return;
        }
        if (value != 2U) return;
        /* ROM GetAreaObjXPosition -> FindEmptyEnemySlot. The source scans
         * slots 0..4 and deliberately continues with slot 5 if all regular
         * slots are occupied. CastleObject then creates StarFlagObject. */
        /* CastleObject calls FindEmptyEnemySlot but intentionally ignores
         * carry: the source continues with slot five when all five regular
         * slots are occupied.  VerticalPipe below takes the same primitive's
         * carry result and branches around its creation path. */
        (void)mysmb_area_find_empty_enemy_slot(game, &value);
        game->ram[MYSMB_ENEMY_X + value] =
            mysmb_area_object_x_position(game);
        game->ram[MYSMB_ENEMY_PAGE + value] =
            game->ram[MYSMB_AREA_CURRENT_PAGE];
        game->ram[MYSMB_ENEMY_Y_HIGH + value] = 1U;
        game->ram[MYSMB_ENEMY_FLAG + value] = 1U;
        game->ram[MYSMB_ENEMY_Y + value] = 0x90U;
        game->ram[MYSMB_ENEMY_ID + value] = 0x31U;
        return;
    }
    if (row == 15U && kind == 3U) {
        mysmb_area_staircase_object(game, slot);
        return;
    }
    if (row == 15U && kind == 4U) {
        (void)mysmb_area_check_fixed_length(game, slot, 3U);
        height = mysmb_area_get_large_object_attributes(game, slot);
        (void)mysmb_area_render_sideways_pipe(game, slot, height);
        return;
    }
    if (row == 15U && kind == 5U) {
        /* FlagBalls_Residual ($3958-$3964) starts at the fixed third
         * metatile row and uses the low nibble as its downward extent. */
        height = mysmb_area_get_large_object_attributes(game, slot);
        mysmb_area_render_under_part(game, 2U, height, 0x6dU);
        return;
    }
    if (kind == 1U) {
        value = game->ram[MYSMB_AREA_STYLE];
        mysmb_game_jump_engine_state(game, 0x9745U, value);
        if (value == 0U) {
            mysmb_area_style_ledge(game, slot, value);
            return;
        }
        if (value == 1U) {
            mysmb_area_style_ledge(game, slot, value);
            return;
        }
        if (value == 2U) {
            mysmb_area_bullet_bill_cannon(game);
        }
        return;
    }
    if (kind == 0U) {
        value = (mysmb_u8)(second & 0x0fU);
        if (value <= 2U) mysmb_area_question_block(game);
        else if (value == 3U) mysmb_area_hidden_1up_block(game);
        else if (value == 7U) mysmb_area_brick_with_coins(game);
        else if (value <= 8U) mysmb_area_brick_with_item(game);
        /* ROM WaterPipe ($986f): small-object selector nine does not use
         * its lower nibble as a length.  GetLrgObjAttrib reloads the row,
         * then writes the two water-pipe metatiles at that row and below. */
        else if (value == 9U) {
            (void)mysmb_area_get_large_object_attributes(game, slot);
            row = game->ram[7U];
            game->ram[MYSMB_AREA_METATILE_BUFFER + row] = 0x6bU;
            game->ram[MYSMB_AREA_METATILE_BUFFER + row + 1U] = 0x6cU;
        }
        else if (value == 10U) mysmb_area_empty_block(game);
        else if (value == 11U) mysmb_area_jumpspring(game);
        return;
    }
    if (kind == 4U) {
        mysmb_area_row_of_coins(game, slot);
        return;
    }
    if (kind == 2U || kind == 3U) {
        if (kind == 2U) mysmb_area_row_of_bricks(game, slot);
        else mysmb_area_row_of_solid_blocks(game, slot);
        return;
    }
    if (kind == 7U) {
        (void)mysmb_area_check_fixed_length(game, slot, 1U);
        height = mysmb_area_get_large_object_attributes(game, slot);
        game->ram[6U] = (mysmb_u8)(height & 7U);
        row = game->ram[7U];
        /* GetPipeHeight preserves the three-bit vertical extent separately,
         * then reloads Y from the fixed one-column length slot.  That slot,
         * not the object height, selects the left/right pipe-table entry. */
        value = game->ram[MYSMB_AREA_OBJECT_LENGTH + slot];
        if ((second & 0x08U) == 0U)
            value = (mysmb_u8)(value + 4U);
        /* ROM VerticalPipe -> WarpPipe spawns once, before DrawPipe, when
         * this is not 1-1 and the fixed two-column object has a free slot. */
        if ((game->ram[MYSMB_AREA_NUMBER] | game->ram[MYSMB_WORLD_NUMBER]) != 0U &&
            game->ram[MYSMB_AREA_OBJECT_LENGTH + slot] != 0U) {
            mysmb_u8 enemy_slot;
            if (mysmb_area_find_empty_enemy_slot(game, &enemy_slot) != 0U) {
                game->ram[MYSMB_ENEMY_X + enemy_slot] =
                    (mysmb_u8)(mysmb_area_object_x_position(game) + 8U);
                game->ram[MYSMB_ENEMY_PAGE + enemy_slot] = game->ram[MYSMB_AREA_CURRENT_PAGE];
                if (game->ram[MYSMB_ENEMY_X + enemy_slot] < 8U) game->ram[MYSMB_ENEMY_PAGE + enemy_slot]++;
                game->ram[MYSMB_ENEMY_Y_HIGH + enemy_slot] = 1U;
                game->ram[MYSMB_ENEMY_FLAG + enemy_slot] = 1U;
                game->ram[MYSMB_ENEMY_Y + enemy_slot] =
                    mysmb_area_object_y_position(game);
                game->ram[MYSMB_ENEMY_ID + enemy_slot] = 13U;
                mysmb_enemy_init_piranha_plant(game, enemy_slot);
            }
        }
        mysmb_area_draw_pipe(game, value);
        return;
    }
    if (kind == 5U) mysmb_area_column_of_bricks(game);
    else if (kind == 6U) mysmb_area_column_of_solid_blocks(game);
}
