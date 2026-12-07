#include "core/audio/internal.h"

enum {
    MYSMB_RAM_NOISE_BUFFER = 0x00f3U,
    MYSMB_RAM_PAUSE_BUFFER = 0x07b2U,
    MYSMB_RAM_SQUARE1_LENGTH = 0x07bbU,
    MYSMB_RAM_SQUARE2_LENGTH = 0x07bdU,
    MYSMB_RAM_SFX_SECONDARY = 0x07beU,
    MYSMB_RAM_NOISE_LENGTH = 0x07bfU,
    MYSMB_RAM_PAUSE_MODE = 0x07c6U,
    MYSMB_RAM_PAUSE_QUEUE = 0x00faU,
    MYSMB_RAM_NOISE_QUEUE = 0x00fdU,
    MYSMB_RAM_SQUARE2_QUEUE = 0x00feU,
    MYSMB_RAM_SQUARE1_QUEUE = 0x00ffU,
    MYSMB_RAM_OPERATING_MODE = 0x0770U,
    MYSMB_SFX_EXTRA_LIFE = 0x40U,
    MYSMB_ROM_BRICK_SHATTER_FREQ_DATA = 0x762bU,
    MYSMB_ROM_BOWSER_FLAME_ENV_DATA = 0x7fcaU,
    MYSMB_ROM_BRICK_SHATTER_ENV_DATA = 0x7feaU,
    MYSMB_RAM_DAC_COUNTER = 0x07c0U
};

static mysmb_u8 mysmb_audio_first_square1(mysmb_u8 queue)
{
    if ((queue & 0x80U) != 0U) return 0x80U;
    if ((queue & 0x01U) != 0U) return 0x01U;
    if ((queue & 0x02U) != 0U) return 0x02U;
    if ((queue & 0x04U) != 0U) return 0x04U;
    if ((queue & 0x08U) != 0U) return 0x08U;
    if ((queue & 0x10U) != 0U) return 0x10U;
    if ((queue & 0x20U) != 0U) return 0x20U;
    return 0x40U;
}

static void mysmb_audio_square2_play_coin_timer(struct mysmb_game *game,
                                                  mysmb_u8 timer);
static void mysmb_audio_square2_continue_coin_timer(struct mysmb_game *game);
static void mysmb_audio_square2_play_blast(struct mysmb_game *game);
static void mysmb_audio_square2_continue_blast(struct mysmb_game *game);
static void mysmb_audio_square2_play_power_up(struct mysmb_game *game);
static void mysmb_audio_square2_continue_power_up(struct mysmb_game *game);
static void mysmb_audio_square2_decrement(struct mysmb_game *game);
static void mysmb_audio_square2_play_bowser_fall(struct mysmb_game *game);
static void mysmb_audio_square2_continue_bowser_fall(struct mysmb_game *game);
static void mysmb_audio_square2_play_extra_life(struct mysmb_game *game);
static void mysmb_audio_square2_continue_extra_life(struct mysmb_game *game);
static void mysmb_audio_square2_play_grow_item(struct mysmb_game *game,
                                                mysmb_u8 length);
static void mysmb_audio_square2_continue_grow_item(struct mysmb_game *game);

static void mysmb_audio_step_square1(struct mysmb_game *game)
{
    mysmb_u8 queue;
    mysmb_u8 effect;
    mysmb_u8 length;

    queue = game->ram[MYSMB_RAM_SQUARE1_QUEUE];
    if (queue != 0U) {
        /* Square1SfxHandler stores the unshifted queue in its buffer,
         * then shifts the live queue once for each lower-priority test. */
        game->ram[MYSMB_RAM_SQUARE1_BUFFER] = queue;
        if ((queue & 0x80U) != 0U) effect = 0x80U;
        else {
            effect = 0U;
            for (length = 0U; length < 7U; ++length) {
                effect = (mysmb_u8)(1U << length);
                game->ram[MYSMB_RAM_SQUARE1_QUEUE] >>= 1U;
                if ((queue & effect) != 0U) break;
            }
        }
        if (effect == 0x80U || effect == 0x01U)
            mysmb_audio_square1_play_jump(game,
                                           effect == 0x80U ? 1U : 0U);
        else if (effect == 0x02U || effect == 0x20U)
            mysmb_audio_square1_play_throw(game,
                                            effect == 0x20U ? 1U : 0U);
        else if (effect == 0x40U)
            mysmb_audio_square1_play_flagpole(game);
        else if (effect == 0x04U) {
            game->ram[MYSMB_RAM_SQUARE1_LENGTH] = 0x0eU;
            (void)mysmb_audio_play_squ1_sfx(game, 0x26U, 0x9eU, 0x9cU);
        }
        else if (effect == 0x08U) {
            game->ram[MYSMB_RAM_SQUARE1_LENGTH] = 0x0eU;
            (void)mysmb_audio_play_squ1_sfx(game, 0x28U, 0x9fU, 0xcbU);
        }
        else if (effect == 0x10U)
            game->ram[MYSMB_RAM_SQUARE1_LENGTH] = 0x2fU;
    }
    if (game->ram[MYSMB_RAM_SQUARE1_BUFFER] == 0U) return;
    effect = mysmb_audio_first_square1(game->ram[MYSMB_RAM_SQUARE1_BUFFER]);
    if (effect == 0x80U || effect == 0x01U)
        mysmb_audio_square1_continue_jump(game);
    else if (effect == 0x02U || effect == 0x20U)
        mysmb_audio_square1_continue_throw(game);
    else if (effect == 0x04U) {
        length = game->ram[MYSMB_RAM_SQUARE1_LENGTH];
        mysmb_audio_write_apu(game, 0U,
                               mysmb_audio_swim_stomp_envelope(game, length));
        if (length == 0x06U) mysmb_audio_write_apu(game, 2U, 0x9eU);
    }
    else if (effect == 0x08U && queue == 0U) {
        length = game->ram[MYSMB_RAM_SQUARE1_LENGTH];
        if (length == 0x08U) mysmb_audio_write_apu(game, 2U, 0xa0U);
        mysmb_audio_write_apu(game, 0U, length == 0x08U ? 0x9fU : 0x90U);
    }
    else if (effect == 0x10U) {
        length = game->ram[MYSMB_RAM_SQUARE1_LENGTH];
        if ((length & 0x0bU) == 0x08U)
            (void)mysmb_audio_play_squ1_sfx(game, 0x44U, 0x9aU, 0x91U);
    }
    game->ram[MYSMB_RAM_SQUARE1_LENGTH]--;
    if (game->ram[MYSMB_RAM_SQUARE1_LENGTH] == 0U) {
        game->ram[MYSMB_RAM_SQUARE1_BUFFER] = 0U;
        mysmb_audio_write_apu(game, 21U, 0x0eU);
        mysmb_audio_write_apu(game, 21U, 0x0fU);
    }
}

static void mysmb_audio_step_square2(struct mysmb_game *game)
{
    mysmb_u8 queue;
    mysmb_u8 buffer;

    /* ROM Square2SfxHandler checks an active 1-up before it reads the queue.
     * ContinueExtraLife owns the whole current invocation, including the
     * source's divide-by-eight decision and decrement trampoline. */
    buffer = game->ram[MYSMB_RAM_SQUARE2_BUFFER];
    if ((buffer & MYSMB_SFX_EXTRA_LIFE) != 0U) {
        mysmb_audio_square2_continue_extra_life(game);
        return;
    }

    queue = game->ram[MYSMB_RAM_SQUARE2_QUEUE];
    if (queue != 0U) {
        game->ram[MYSMB_RAM_SQUARE2_BUFFER] = queue;
        if ((queue & 0x80U) != 0U) {
            mysmb_audio_square2_play_bowser_fall(game);
            return;
        }
        else if ((queue & 1U) != 0U) {
            game->ram[MYSMB_RAM_SQUARE2_QUEUE] = (mysmb_u8)(queue >> 1U);
            mysmb_audio_square2_play_coin_timer(game, 0U);
        }
        else {
            queue >>= 1U;
            game->ram[MYSMB_RAM_SQUARE2_QUEUE] = queue;
            if ((queue & 1U) != 0U) {
                game->ram[MYSMB_RAM_SQUARE2_QUEUE] = (mysmb_u8)(queue >> 1U);
                mysmb_audio_square2_play_grow_item(game, 0x10U);
                return;
            }
            else {
                queue >>= 1U;
                game->ram[MYSMB_RAM_SQUARE2_QUEUE] = queue;
                if ((queue & 1U) != 0U) {
                    game->ram[MYSMB_RAM_SQUARE2_QUEUE] = (mysmb_u8)(queue >> 1U);
                    mysmb_audio_square2_play_grow_item(game, 0x20U);
                    return;
                }
                else {
                    queue >>= 1U;
                    game->ram[MYSMB_RAM_SQUARE2_QUEUE] = queue;
                    if ((queue & 1U) != 0U) {
                        game->ram[MYSMB_RAM_SQUARE2_QUEUE] =
                            (mysmb_u8)(queue >> 1U);
                        mysmb_audio_square2_play_blast(game);
                    }
                    else {
                        queue >>= 1U;
                        game->ram[MYSMB_RAM_SQUARE2_QUEUE] = queue;
                        if ((queue & 1U) != 0U) {
                            game->ram[MYSMB_RAM_SQUARE2_QUEUE] =
                                (mysmb_u8)(queue >> 1U);
                            mysmb_audio_square2_play_coin_timer(game, 1U);
                        }
                        else {
                            queue >>= 1U;
                            game->ram[MYSMB_RAM_SQUARE2_QUEUE] = queue;
                            if ((queue & 1U) != 0U) {
                                game->ram[MYSMB_RAM_SQUARE2_QUEUE] =
                                    (mysmb_u8)(queue >> 1U);
                                mysmb_audio_square2_play_power_up(game);
                            }
                            else {
                                queue >>= 1U;
                                game->ram[MYSMB_RAM_SQUARE2_QUEUE] = queue;
                                if ((queue & 1U) != 0U) {
                                    game->ram[MYSMB_RAM_SQUARE2_QUEUE] =
                                        (mysmb_u8)(queue >> 1U);
                                    mysmb_audio_square2_play_extra_life(game);
                                    return;
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    /* CheckSfx2Buffer performs LSR on A only.  The buffer retains the
     * original unshifted queue, so these masks encode the same branch order
     * without mutating game RAM. */
    buffer = game->ram[MYSMB_RAM_SQUARE2_BUFFER];
    if (buffer == 0U) return;
    if ((buffer & 0x80U) != 0U)
        mysmb_audio_square2_continue_bowser_fall(game);
    else if ((buffer & 0x01U) != 0U)
        mysmb_audio_square2_continue_coin_timer(game);
    else if ((buffer & 0x02U) != 0U || (buffer & 0x04U) != 0U)
        mysmb_audio_square2_continue_grow_item(game);
    else if ((buffer & 0x08U) != 0U)
        mysmb_audio_square2_continue_blast(game);
    else if ((buffer & 0x10U) != 0U)
        mysmb_audio_square2_continue_coin_timer(game);
    else if ((buffer & 0x20U) != 0U)
        mysmb_audio_square2_continue_power_up(game);
    else
        mysmb_audio_square2_continue_extra_life(game);
}

/* ROM BrickShatterFreqData and its paired source table.  The bytes remain in
 * the owner-local PRG binding: these helpers only preserve table,Y access. */
static mysmb_u8 mysmb_audio_brick_shatter_frequency(
    const struct mysmb_game *game, mysmb_u8 index)
{
    return mysmb_audio_read_cpu(game, (mysmb_u16)(0x8000UL +
        MYSMB_ROM_BRICK_SHATTER_FREQ_DATA + index));
}

static mysmb_u8 mysmb_audio_brick_shatter_envelope(
    const struct mysmb_game *game, mysmb_u8 index)
{
    return mysmb_audio_read_cpu(game, (mysmb_u16)(0x8000UL +
        MYSMB_ROM_BRICK_SHATTER_ENV_DATA + index));
}

/* ROM BowserFlameEnvData-1,Y.  The -1 is deliberate: ContinueBowserFlame
 * divides the remaining length first, then indexes the preceding byte. */
static mysmb_u8 mysmb_audio_bowser_flame_envelope(
    const struct mysmb_game *game, mysmb_u8 index)
{
    return mysmb_audio_read_cpu(game, (mysmb_u16)(0x7fffUL +
        MYSMB_ROM_BOWSER_FLAME_ENV_DATA + index));
}

/* ROM PlayNoiseSfx writes the noise envelope, period and length in order. */
static void mysmb_audio_play_noise_sfx(struct mysmb_game *game, mysmb_u8 a,
                                       mysmb_u8 x)
{
    mysmb_audio_write_apu(game, 12U, a);
    mysmb_audio_write_apu(game, 14U, x);
    mysmb_audio_write_apu(game, 15U, 0x18U);
}

/* ROM DecrementSfx3Length -> ExSfx3.  The terminal branch mutes noise and
 * clears only NoiseSoundBuffer; queue clearing remains SoundEngine's tail. */
static void mysmb_audio_decrement_noise_length(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_NOISE_LENGTH]--;
    if (game->ram[MYSMB_RAM_NOISE_LENGTH] != 0U) return;
    mysmb_audio_write_apu(game, 12U, 0xf0U);
    game->ram[MYSMB_RAM_NOISE_BUFFER] = 0U;
}

/* ROM PlayBrickShatter falls through ContinueBrickShatter. */
static void mysmb_audio_continue_brick_shatter(struct mysmb_game *game)
{
    mysmb_u8 length;
    mysmb_u8 index;

    length = game->ram[MYSMB_RAM_NOISE_LENGTH];
    if ((length & 1U) != 0U) {
        index = (mysmb_u8)(length >> 1U);
        mysmb_audio_play_noise_sfx(game,
            mysmb_audio_brick_shatter_envelope(game, index),
            mysmb_audio_brick_shatter_frequency(game, index));
    }
    mysmb_audio_decrement_noise_length(game);
}

static void mysmb_audio_play_brick_shatter(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_NOISE_LENGTH] = 0x20U;
    mysmb_audio_continue_brick_shatter(game);
}

/* ROM PlayBowserFlame falls through ContinueBowserFlame. */
static void mysmb_audio_continue_bowser_flame(struct mysmb_game *game)
{
    mysmb_u8 index;
    mysmb_u8 envelope;

    index = (mysmb_u8)(game->ram[MYSMB_RAM_NOISE_LENGTH] >> 1U);
    envelope = mysmb_audio_bowser_flame_envelope(game, index);
    /* ROM BNE PlayNoiseSfx tests the table result.  Zero falls through
     * ContinueMusic directly, without MusicHandler's queue selection. */
    if (envelope == 0U) {
        mysmb_audio_run_music_stream(game);
        return;
    }
    mysmb_audio_play_noise_sfx(game, envelope, 0x0fU);
    mysmb_audio_decrement_noise_length(game);
}

static void mysmb_audio_play_bowser_flame(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_NOISE_LENGTH] = 0x40U;
    mysmb_audio_continue_bowser_flame(game);
}

/* ROM NoiseSfxHandler -> CheckNoiseBuffer.  Queue shifts mutate $fd just as
 * 6502 LSR does; buffer tests shift A only and leave $f3 unmodified. */
static void mysmb_audio_step_noise(struct mysmb_game *game)
{
    mysmb_u8 queue;
    mysmb_u8 buffer;

    queue = game->ram[MYSMB_RAM_NOISE_QUEUE];
    if (queue != 0U) {
        game->ram[MYSMB_RAM_NOISE_BUFFER] = queue;
        queue >>= 1U;
        game->ram[MYSMB_RAM_NOISE_QUEUE] = queue;
        if ((game->ram[MYSMB_RAM_NOISE_BUFFER] & 1U) != 0U) {
            mysmb_audio_play_brick_shatter(game);
            return;
        }
        if ((queue & 1U) != 0U) {
            game->ram[MYSMB_RAM_NOISE_QUEUE] = (mysmb_u8)(queue >> 1U);
            mysmb_audio_play_bowser_flame(game);
            return;
        }
        game->ram[MYSMB_RAM_NOISE_QUEUE] = (mysmb_u8)(queue >> 1U);
    }
    buffer = game->ram[MYSMB_RAM_NOISE_BUFFER];
    if (buffer == 0U) return;
    if ((buffer & 1U) != 0U)
        mysmb_audio_continue_brick_shatter(game);
    else if ((buffer & 2U) != 0U)
        mysmb_audio_continue_bowser_flame(game);
}

/* ROM SwimStompEnvelopeData-1,Y, where Y is the remaining effect length.
 * S4's ContinueSwimStomp will consume this owner-ROM binding. */
mysmb_u8 mysmb_audio_swim_stomp_envelope(const struct mysmb_game *game,
                                          mysmb_u8 length)
{
    return mysmb_audio_read_cpu(game,
        (mysmb_u16)(0xf3b0UL + length));
}

/* ROM PlayFlagpoleSlide -> FPS2nd -> DmpJpFPS. */
void mysmb_audio_square1_play_flagpole(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_SQUARE1_LENGTH] = 0x40U;
    (void)mysmb_audio_set_freq_squ1(game, 0x62U);
    mysmb_audio_dump_squ1_regs(game, 0x99U, 0xbcU);
}

/* ROM PlaySmallJump/PlayBigJump -> JumpRegContents. The original then
 * falls through ContinueSndJump and S4's decrement tail in this frame. */
void mysmb_audio_square1_play_jump(struct mysmb_game *game, mysmb_u8 small)
{
    (void)mysmb_audio_play_squ1_sfx(game,
        small != 0U ? 0x26U : 0x18U, 0x82U, 0xa7U);
    game->ram[MYSMB_RAM_SQUARE1_LENGTH] = 0x28U;
}

/* ROM ContinueSndJump -> N2Prt, with FPS2nd's shared third phase. */
void mysmb_audio_square1_continue_jump(struct mysmb_game *game)
{
    mysmb_u8 length;

    length = game->ram[MYSMB_RAM_SQUARE1_LENGTH];
    if (length == 0x25U)
        mysmb_audio_dump_squ1_regs(game, 0x5fU, 0xf6U);
    else if (length == 0x20U)
        mysmb_audio_dump_squ1_regs(game, 0x48U, 0xbcU);
}

/* ROM PlayFireballThrow/PlayBump -> Fthrow. Both share frequency $0c. */
void mysmb_audio_square1_play_throw(struct mysmb_game *game,
                                     mysmb_u8 fireball)
{
    game->ram[MYSMB_RAM_SQUARE1_LENGTH] =
        fireball != 0U ? 0x05U : 0x0aU;
    (void)mysmb_audio_play_squ1_sfx(game, 0x0cU, 0x9eU,
                                     fireball != 0U ? 0x99U : 0x93U);
}

/* ROM ContinueBumpThrow -> DecJpFPS. The S4 tail decrements afterward. */
void mysmb_audio_square1_continue_throw(struct mysmb_game *game)
{
    if (game->ram[MYSMB_RAM_SQUARE1_LENGTH] == 0x06U)
        mysmb_audio_write_apu(game, 1U, 0xbbU);
}

/* S5 table accessors preserve the source's table-1,Y addressing.  The
 * owner ROM remains the only source of the frequency bytes. */
mysmb_u8 mysmb_audio_square2_extra_life_freq(const struct mysmb_game *game,
                                               mysmb_u8 index)
{
    return mysmb_audio_read_cpu(game, (mysmb_u16)(0xf4d3UL + index));
}

mysmb_u8 mysmb_audio_square2_power_up_freq(const struct mysmb_game *game,
                                            mysmb_u8 index)
{
    return mysmb_audio_read_cpu(game, (mysmb_u16)(0xf4d9UL + index));
}

mysmb_u8 mysmb_audio_square2_grow_vine_freq(const struct mysmb_game *game,
                                             mysmb_u8 index)
{
    return mysmb_audio_read_cpu(game, (mysmb_u16)(0xf4f8UL + index));
}

/* ROM JumpToDecLength2 is the unconditional entry into this shared tail. */
static void mysmb_audio_square2_jump_to_decrement(struct mysmb_game *game)
{
    mysmb_audio_square2_decrement(game);
}

/* ROM PBFRegs -> EL_LRegs -> LoadSqu2Regs.  Bowser fall and the earlier
 * blast path share the same control-register load; this entry supplies the
 * Bowser-specific A/Y pair and preserves LoadSqu2Regs' decrement fallthrough. */
static void mysmb_audio_square2_load_bowser_regs(struct mysmb_game *game,
                                                  mysmb_u8 frequency,
                                                  mysmb_u8 control)
{
    (void)mysmb_audio_play_sq2_sfx(game, frequency, 0x9fU, control);
    mysmb_audio_square2_decrement(game);
}

/* ROM PlayBowserFall -> BlstSJp -> PBFRegs -> EL_LRegs. */
static void mysmb_audio_square2_play_bowser_fall(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_SQUARE2_LENGTH] = 0x38U;
    mysmb_audio_square2_load_bowser_regs(game, 0x18U, 0xc4U);
}

/* ROM ContinueBowserFall changes its tone only at remaining length $08. */
static void mysmb_audio_square2_continue_bowser_fall(struct mysmb_game *game)
{
    if (game->ram[MYSMB_RAM_SQUARE2_LENGTH] != 0x08U) {
        mysmb_audio_square2_jump_to_decrement(game);
        return;
    }
    mysmb_audio_square2_load_bowser_regs(game, 0x5aU, 0xa4U);
}

/* ROM PlayExtraLife -> ContinueExtraLife -> DivLLoop.  Three logical shifts
 * determine whether the remaining length is divisible by eight.  Any set bit
 * takes JumpToDecLength2; otherwise table-1,Y is loaded before the shared
 * LoadSqu2Regs/decrement tail. */
static void mysmb_audio_square2_continue_extra_life(struct mysmb_game *game)
{
    mysmb_u8 length;
    mysmb_u8 index;

    length = game->ram[MYSMB_RAM_SQUARE2_LENGTH];
    if ((length & 7U) != 0U) {
        mysmb_audio_square2_jump_to_decrement(game);
        return;
    }
    index = (mysmb_u8)(length >> 3U);
    (void)mysmb_audio_play_sq2_sfx(game,
        mysmb_audio_square2_extra_life_freq(game, index), 0x82U, 0x7fU);
    mysmb_audio_square2_decrement(game);
}

static void mysmb_audio_square2_play_extra_life(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_SQUARE2_LENGTH] = 0x30U;
    mysmb_audio_square2_continue_extra_life(game);
}

/* ROM PlayGrowPowerUp/PlayGrowVine -> GrowItemRegs. */
static void mysmb_audio_square2_play_grow_item(struct mysmb_game *game,
                                                mysmb_u8 length)
{
    game->ram[MYSMB_RAM_SQUARE2_LENGTH] = length;
    mysmb_audio_write_apu(game, 5U, 0x7fU);
    game->ram[MYSMB_RAM_SFX_SECONDARY] = 0U;
    mysmb_audio_square2_continue_grow_item(game);
}

/* ROM ContinueGrowItems uses its separate counter: it never decrements the
 * usual length.  Equality jumps to EmptySfx2Buffer; otherwise it writes the
 * control register directly and calls SetFreq_Squ2 with PUp_VGrow_FreqData,Y. */
static void mysmb_audio_square2_continue_grow_item(struct mysmb_game *game)
{
    mysmb_u8 index;

    game->ram[MYSMB_RAM_SFX_SECONDARY]++;
    index = (mysmb_u8)(game->ram[MYSMB_RAM_SFX_SECONDARY] >> 1U);
    if (index == game->ram[MYSMB_RAM_SQUARE2_LENGTH]) {
        game->ram[MYSMB_RAM_SQUARE2_BUFFER] = 0U;
        mysmb_audio_write_apu(game, 21U, 0x0dU);
        mysmb_audio_write_apu(game, 21U, 0x0fU);
        return;
    }
    mysmb_audio_write_apu(game, 4U, 0x9dU);
    (void)mysmb_audio_set_freq_sq2(game,
        mysmb_audio_square2_grow_vine_freq(game, index));
}

/* ROM PlayCoinGrab/PlayTimerTick -> CGrab_TTickRegL. */
static void mysmb_audio_square2_play_coin_timer(struct mysmb_game *game,
                                                  mysmb_u8 timer)
{
    game->ram[MYSMB_RAM_SQUARE2_LENGTH] = timer != 0U ? 0x06U : 0x35U;
    (void)mysmb_audio_play_sq2_sfx(game, 0x42U,
        timer != 0U ? 0x98U : 0x8dU, 0x7fU);
}

/* ROM ContinueCGrabTTick -> N2Tone -> DecrementSfx2Length. */
static void mysmb_audio_square2_continue_coin_timer(struct mysmb_game *game)
{
    if (game->ram[MYSMB_RAM_SQUARE2_LENGTH] == 0x30U)
        mysmb_audio_write_apu(game, 6U, 0x54U);
    mysmb_audio_square2_decrement(game);
}

/* ROM PlayBlast -> SBlasJ -> BlstSJp. */
static void mysmb_audio_square2_play_blast(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_SQUARE2_LENGTH] = 0x20U;
    (void)mysmb_audio_play_sq2_sfx(game, 0x5eU, 0x9fU, 0x94U);
}

/* ROM ContinueBlast selects its second tone only at length $18. */
static void mysmb_audio_square2_continue_blast(struct mysmb_game *game)
{
    if (game->ram[MYSMB_RAM_SQUARE2_LENGTH] == 0x18U)
        (void)mysmb_audio_play_sq2_sfx(game, 0x18U, 0x9fU, 0x93U);
    mysmb_audio_square2_decrement(game);
}

/* ROM PlayPowerUpGrab falls through ContinuePowerUpGrab. */
static void mysmb_audio_square2_play_power_up(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_SQUARE2_LENGTH] = 0x36U;
}

/* ROM ContinuePowerUpGrab changes pitch on even remaining lengths only. */
static void mysmb_audio_square2_continue_power_up(struct mysmb_game *game)
{
    mysmb_u8 length;
    mysmb_u8 index;

    length = game->ram[MYSMB_RAM_SQUARE2_LENGTH];
    if ((length & 1U) == 0U) {
        index = (mysmb_u8)(length >> 1U);
        (void)mysmb_audio_play_sq2_sfx(game,
            mysmb_audio_square2_power_up_freq(game, index), 0x5dU, 0x7fU);
    }
    mysmb_audio_square2_decrement(game);
}

/* ROM DecrementSfx2Length -> EmptySfx2Buffer -> StopSquare2Sfx. */
static void mysmb_audio_square2_decrement(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_SQUARE2_LENGTH]--;
    if (game->ram[MYSMB_RAM_SQUARE2_LENGTH] != 0U) return;
    game->ram[MYSMB_RAM_SQUARE2_BUFFER] = 0U;
    mysmb_audio_write_apu(game, 21U, 0x0dU);
    mysmb_audio_write_apu(game, 21U, 0x0fU);
}

static void mysmb_audio_pause_tone(struct mysmb_game *game, mysmb_u8 tone)
{

    mysmb_audio_play_squ1_sfx(game, tone, 0x84U, 0x7fU);
}

void mysmb_audio_step(struct mysmb_game *game)
{
    mysmb_u8 old_dac;
    mysmb_u8 pause_length;
    mysmb_u8 pause_started;

    game->apu_write_count = 0U;
    if (game->ram[MYSMB_RAM_OPERATING_MODE] == 0U) {
        mysmb_audio_write_apu(game, 21U, 0U);
        return;
    }
    mysmb_audio_write_apu(game, 23U, 0xffU);
    mysmb_audio_write_apu(game, 21U, 0x0fU);
    pause_started = 0U;
    if (game->ram[MYSMB_RAM_PAUSE_MODE] != 0U ||
        game->ram[MYSMB_RAM_PAUSE_QUEUE] == 1U) {
        if (game->ram[MYSMB_RAM_PAUSE_BUFFER] == 0U &&
            game->ram[MYSMB_RAM_PAUSE_QUEUE] != 0U) {
            game->ram[MYSMB_RAM_PAUSE_BUFFER] = game->ram[MYSMB_RAM_PAUSE_QUEUE];
            game->ram[MYSMB_RAM_PAUSE_MODE] = game->ram[MYSMB_RAM_PAUSE_QUEUE];
            mysmb_audio_write_apu(game, 21U, 0U);
            game->ram[MYSMB_RAM_SQUARE1_BUFFER] = 0U;
            game->ram[MYSMB_RAM_SQUARE2_BUFFER] = 0U;
            game->ram[MYSMB_RAM_NOISE_BUFFER] = 0U;
            mysmb_audio_write_apu(game, 21U, 0x0fU);
            game->ram[MYSMB_RAM_SQUARE1_LENGTH] = 0x2aU;
            pause_started = 1U;
        }
        if (game->ram[MYSMB_RAM_PAUSE_BUFFER] != 0U) {
            pause_length = game->ram[MYSMB_RAM_SQUARE1_LENGTH];
            if (pause_length == 0x24U || pause_length == 0x18U)
                mysmb_audio_pause_tone(game, 0x64U);
            else if (pause_started != 0U || pause_length == 0x1eU)
                mysmb_audio_pause_tone(game, 0x44U);
            game->ram[MYSMB_RAM_SQUARE1_LENGTH]--;
            if (game->ram[MYSMB_RAM_SQUARE1_LENGTH] == 0U) {
                mysmb_audio_write_apu(game, 21U, 0U);
                if (game->ram[MYSMB_RAM_PAUSE_BUFFER] == 2U) {
                    game->ram[MYSMB_RAM_PAUSE_MODE] = 0U;
                }
                game->ram[MYSMB_RAM_PAUSE_BUFFER] = 0U;
            }
        }
    }
    else {
        mysmb_audio_step_square1(game);
        mysmb_audio_step_square2(game);
        mysmb_audio_step_noise(game);
        mysmb_audio_step_music(game);
        game->ram[MYSMB_RAM_AREA_MUSIC_QUEUE] = 0U;
        game->ram[MYSMB_RAM_EVENT_MUSIC_QUEUE] = 0U;
    }
    game->ram[MYSMB_RAM_SQUARE1_QUEUE] = 0U;
    game->ram[MYSMB_RAM_SQUARE2_QUEUE] = 0U;
    game->ram[MYSMB_RAM_NOISE_QUEUE] = 0U;
    game->ram[MYSMB_RAM_PAUSE_QUEUE] = 0U;
    /* ROM SoundEngine's final DAC_Counter update follows queue clearing. */
    old_dac = game->ram[MYSMB_RAM_DAC_COUNTER];
    if ((game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] & 3U) != 0U) {
        game->ram[MYSMB_RAM_DAC_COUNTER]++;
        if (old_dac >= 0x30U && old_dac != 0U)
            game->ram[MYSMB_RAM_DAC_COUNTER]--;
    }
    else if (old_dac != 0U) {
        game->ram[MYSMB_RAM_DAC_COUNTER]--;
    }
    mysmb_audio_write_apu(game, 17U, old_dac);
}
