#include "core/audio/internal.h"

enum {
    MYSMB_RAM_EVENT_MUSIC_BUFFER = 0x07b1U,
    MYSMB_RAM_AREA_MUSIC_ALT = 0x07c5U,
    MYSMB_EVENT_DEATH_MUSIC = 0x01U,
    MYSMB_ROM_MUSIC_HEADER_DATA = 0x790dU,
    MYSMB_RAM_MUSIC_LENGTH_OFFSET = 0x00f0U,
    MYSMB_RAM_MUSIC_OFFSET_SQUARE2 = 0x00f7U,
    MYSMB_RAM_MUSIC_OFFSET_SQUARE1 = 0x00f8U,
    MYSMB_RAM_MUSIC_OFFSET_TRIANGLE = 0x00f9U,
    MYSMB_RAM_MUSIC_OFFSET_NOISE = 0x07b0U,
    MYSMB_RAM_NOISE_LOOPBACK_OFFSET = 0x07c1U,
    MYSMB_RAM_NOTE_LENGTH_TABLE_ADDER = 0x07c4U,
    MYSMB_RAM_GROUND_MUSIC_HEADER_OFFSET = 0x07c7U,
    MYSMB_RAM_ALT_REGISTER_CONTENT = 0x07caU,
    MYSMB_RAM_SQUARE2_NOTE_LENGTH = 0x07b3U,
    MYSMB_RAM_SQUARE2_NOTE_COUNTER = 0x07b4U,
    MYSMB_RAM_SQUARE2_ENVELOPE = 0x07b5U,
    MYSMB_RAM_SQUARE1_NOTE_COUNTER = 0x07b6U,
    MYSMB_RAM_SQUARE1_ENVELOPE = 0x07b7U,
    MYSMB_RAM_TRIANGLE_NOTE_BUFFER = 0x07b8U,
    MYSMB_RAM_TRIANGLE_NOTE_COUNTER = 0x07b9U,
    MYSMB_RAM_NOISE_BEAT_COUNTER = 0x07baU
};

static mysmb_u8 mysmb_audio_step_square2_music(struct mysmb_game *game);
static void mysmb_audio_handle_area_music_loop(struct mysmb_game *game,
                                                mysmb_u8 area);
static void mysmb_audio_load_event_music(struct mysmb_game *game,
                                         mysmb_u8 event);

/* ROM HandleSquare2Music's death-event stream.  The existing audio command
 * model owns presentation elsewhere, but PlayerHole observes EventMusicBuffer
 * as real gameplay state.  Advance the original Square 2 length stream until
 * its terminator clears that buffer, exactly as EndOfMusicData does. */
/* ROM LoadHeader.  MusicHeaderOffsetData is deliberately one byte before
 * MusicHeaderData, so callers supply the source Y value after its initial
 * increment and bit scan. */
mysmb_u8 mysmb_audio_load_music_header(struct mysmb_game *game,
                                       mysmb_u8 selector)
{
    mysmb_u16 table_offset;
    mysmb_u16 header_offset;

    if (game->area_prg == 0) return 0U;
    table_offset = (mysmb_u16)(MYSMB_ROM_MUSIC_HEADER_DATA - 1U + selector);
    if (table_offset >= game->area_prg_size) return 0U;
    header_offset = (mysmb_u16)(MYSMB_ROM_MUSIC_HEADER_DATA +
                                 game->area_prg[table_offset]);
    if (header_offset >= game->area_prg_size ||
        (mysmb_u16)(game->area_prg_size - header_offset) < 6U) return 0U;
    game->ram[MYSMB_RAM_MUSIC_LENGTH_OFFSET] = game->area_prg[header_offset];
    game->ram[0x00f5U] = game->area_prg[(mysmb_u16)(header_offset + 1U)];
    game->ram[0x00f6U] = game->area_prg[(mysmb_u16)(header_offset + 2U)];
    game->ram[MYSMB_RAM_MUSIC_OFFSET_TRIANGLE] =
        game->area_prg[(mysmb_u16)(header_offset + 3U)];
    game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE1] =
        game->area_prg[(mysmb_u16)(header_offset + 4U)];
    game->ram[MYSMB_RAM_MUSIC_OFFSET_NOISE] =
        game->area_prg[(mysmb_u16)(header_offset + 5U)];
    game->ram[MYSMB_RAM_NOISE_LOOPBACK_OFFSET] =
        game->ram[MYSMB_RAM_MUSIC_OFFSET_NOISE];
    game->ram[MYSMB_RAM_SQUARE2_NOTE_COUNTER] = 1U;
    game->ram[MYSMB_RAM_SQUARE1_NOTE_COUNTER] = 1U;
    game->ram[MYSMB_RAM_TRIANGLE_NOTE_COUNTER] = 1U;
    game->ram[MYSMB_RAM_NOISE_BEAT_COUNTER] = 1U;
    game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE2] = 0U;
    game->ram[MYSMB_RAM_ALT_REGISTER_CONTENT] = 0U;
    mysmb_audio_write_apu(game, 21U, 0x0bU);
    mysmb_audio_write_apu(game, 21U, 0x0fU);
    return 1U;
}

/* ROM FindEventMusicHeader.  Y is incremented before each LSR, including
 * the first bit test.  The caller only supplies nonzero music masks. */
static mysmb_u8 mysmb_audio_find_header_selector(mysmb_u8 music,
                                                   mysmb_u8 base)
{
    mysmb_u8 selector;
    mysmb_u8 carry;

    selector = base;
    do {
        carry = (mysmb_u8)(music & 1U);
        music >>= 1U;
        selector++;
    } while (carry == 0U && music != 0U);
    return selector;
}
/* ROM LoadControlRegs.  Callers reach this helper only after SetFreq has
 * returned nonzero; it supplies A plus the fixed X/Y control-register pair. */
static mysmb_u8 mysmb_audio_envelope_control(const struct mysmb_game *game)
{
    if ((game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] & 0x08U) != 0U) return 4U;
    if ((game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] & 0x7dU) == 0U) return 0x28U;
    return 8U;
}

/* ROM ProcessLengthData.  This helper belongs to the later shared-music
 * helper chain, but S4 calls it at exactly the source call boundary. */
static mysmb_u8 mysmb_audio_music_length_index(const struct mysmb_game *game,
                                               mysmb_u8 data)
{
    mysmb_u16 sum;

    sum = (mysmb_u16)((data & 7U) +
        game->ram[MYSMB_RAM_MUSIC_LENGTH_OFFSET]);
    /* CLC precedes only the first ADC. Its carry enters the second ADC. */
    return (mysmb_u8)((mysmb_u8)sum +
        game->ram[MYSMB_RAM_NOTE_LENGTH_TABLE_ADDER] + (sum >> 8U));
}

mysmb_u8 mysmb_audio_process_music_length(struct mysmb_game *game,
                                          mysmb_u8 data)
{
    mysmb_u8 index;

    index = mysmb_audio_music_length_index(game, data);
    return mysmb_audio_read_cpu(game,
        (mysmb_u16)(0xff66UL + index));
}

/* ROM LoadEnvelopeData.  The owner-local tables remain bound through the
 * common CPU-address reader; S8 owns independent completion credit. */
mysmb_u8 mysmb_audio_load_music_envelope(const struct mysmb_game *game,
                                         mysmb_u8 index)
{
    if ((game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] & 0x08U) != 0U)
        return mysmb_audio_read_cpu(game, (mysmb_u16)(0xff96UL + index));
    if ((game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] & 0x7dU) == 0U)
        return mysmb_audio_read_cpu(game, (mysmb_u16)(0xffa2UL + index));
    return mysmb_audio_read_cpu(game, (mysmb_u16)(0xff9aUL + index));
}

/* ROM EndOfMusicData.  Return nonzero only for the source RTS that ends this
 * SoundEngine invocation.  A loop branch reaches LoadHeader, which falls
 * directly back into HandleSquare2Music in the same invocation. */
static mysmb_u8 mysmb_audio_end_square2_music(struct mysmb_game *game)
{
    mysmb_u8 area;
    mysmb_u8 event;

    event = game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER];
    if (event == 0x40U) {
        area = game->ram[MYSMB_RAM_AREA_MUSIC_ALT];
        if (area != 0U) {
            mysmb_audio_handle_area_music_loop(game, area);
            return 0U;
        }
    }
    if ((event & 0x04U) != 0U) {
        /* NotTRO's AND #VictoryMusic supplies A to the tail transfer. */
        mysmb_audio_load_event_music(game, (mysmb_u8)(event & 0x04U));
        return 0U;
    }
    area = (mysmb_u8)(game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] & 0x5fU);
    if (area != 0U) {
        mysmb_audio_handle_area_music_loop(game, area);
        return 0U;
    }
    game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] = 0U;
    game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] = 0U;
    mysmb_audio_write_apu(game, 8U, 0U);
    mysmb_audio_write_apu(game, 0U, 0x90U);
    mysmb_audio_write_apu(game, 4U, 0x90U);
    return 1U;
}

/* ROM HandleSquare2Music through NoDecEnv1.  MusicData is a source CPU
 * pointer, so every fetch goes through the shared owner-ROM reader. */
static mysmb_u8 mysmb_audio_step_square2_music(struct mysmb_game *game)
{
    mysmb_u16 music_data;
    mysmb_u8 offset;
    mysmb_u8 data;
    mysmb_u8 control_x;
    mysmb_u8 control_y;
    mysmb_u8 envelope;

    /* LoadHeader falls through into this label.  The loop is required for
     * EndOfMusicData's JMP routes: after a new header is loaded, its note
     * counter is one and the source immediately parses its first byte. */
    for (;;) {
        game->ram[MYSMB_RAM_SQUARE2_NOTE_COUNTER]--;
        if (game->ram[MYSMB_RAM_SQUARE2_NOTE_COUNTER] != 0U) break;
        music_data = (mysmb_u16)(((mysmb_u16)game->ram[0x00f6U] << 8U) |
                                  game->ram[0x00f5U]);
        offset = game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE2];
        game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE2]++;
        data = mysmb_audio_read_cpu(game, (mysmb_u16)(music_data + offset));
        if (data == 0U) {
            if (mysmb_audio_end_square2_music(game) != 0U) return 1U;
            continue;
        }
        if ((data & 0x80U) != 0U) {
            game->ram[MYSMB_RAM_SQUARE2_NOTE_LENGTH] =
                mysmb_audio_process_music_length(game, data);
            offset = game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE2];
            game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE2]++;
            data = mysmb_audio_read_cpu(game, (mysmb_u16)(music_data + offset));
        }
        if (game->ram[MYSMB_RAM_SQUARE2_BUFFER] == 0U) {
            control_x = 4U;
            control_y = data;
            if (mysmb_audio_set_freq_sq2(game, data) == 0U) {
                envelope = 0U;
            }
            else {
                envelope = mysmb_audio_envelope_control(game);
                control_x = 0x82U;
                control_y = 0x7fU;
            }
            game->ram[MYSMB_RAM_SQUARE2_ENVELOPE] = envelope;
            mysmb_audio_dump_sq2_regs(game, control_x, control_y);
        }
        game->ram[MYSMB_RAM_SQUARE2_NOTE_COUNTER] =
            game->ram[MYSMB_RAM_SQUARE2_NOTE_LENGTH];
        break;
    }
    if (game->ram[MYSMB_RAM_SQUARE2_BUFFER] != 0U ||
        (game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] & 0x91U) != 0U)
        return 0U;
    /* Source keeps Y at the pre-decrement envelope offset.  DEC changes
     * only memory, then LoadEnvelopeData indexes with the preserved Y. */
    envelope = game->ram[MYSMB_RAM_SQUARE2_ENVELOPE];
    if (envelope != 0U)
        game->ram[MYSMB_RAM_SQUARE2_ENVELOPE]--;
    mysmb_audio_write_apu(game, 4U,
        mysmb_audio_load_music_envelope(game, envelope));
    mysmb_audio_write_apu(game, 5U, 0x7fU);
    return 0U;
}

/* ROM HandleTriangleMusic through LoadTriCtrlReg. */
static void mysmb_audio_step_triangle_music(struct mysmb_game *game)
{
    mysmb_u16 music_data;
    mysmb_u8 offset;
    mysmb_u8 data;
    mysmb_u8 length;
    mysmb_u8 control;

    game->ram[MYSMB_RAM_TRIANGLE_NOTE_COUNTER]--;
    if (game->ram[MYSMB_RAM_TRIANGLE_NOTE_COUNTER] != 0U) return;
    music_data = (mysmb_u16)(((mysmb_u16)game->ram[0x00f6U] << 8U) |
                              game->ram[0x00f5U]);
    offset = game->ram[MYSMB_RAM_MUSIC_OFFSET_TRIANGLE];
    game->ram[MYSMB_RAM_MUSIC_OFFSET_TRIANGLE]++;
    data = mysmb_audio_read_cpu(game, (mysmb_u16)(music_data + offset));
    if (data == 0U) {
        mysmb_audio_write_apu(game, 8U, 0U);
        return;
    }
    if ((data & 0x80U) != 0U) {
        game->ram[MYSMB_RAM_TRIANGLE_NOTE_BUFFER] =
            mysmb_audio_process_music_length(game, data);
        mysmb_audio_write_apu(game, 8U, 0x1fU);
        offset = game->ram[MYSMB_RAM_MUSIC_OFFSET_TRIANGLE];
        game->ram[MYSMB_RAM_MUSIC_OFFSET_TRIANGLE]++;
        data = mysmb_audio_read_cpu(game, (mysmb_u16)(music_data + offset));
        if (data == 0U) {
            mysmb_audio_write_apu(game, 8U, 0U);
            return;
        }
    }
    (void)mysmb_audio_set_freq_tri(game, data);
    game->ram[MYSMB_RAM_TRIANGLE_NOTE_COUNTER] =
        game->ram[MYSMB_RAM_TRIANGLE_NOTE_BUFFER];
    if ((game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] & 0x6eU) == 0U &&
        (game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] & 0x0aU) == 0U)
        return;
    length = game->ram[MYSMB_RAM_TRIANGLE_NOTE_BUFFER];
    if (length >= 0x12U) control = 0xffU;
    else if ((game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] & 0x08U) != 0U)
        control = 0x0fU;
    else control = 0x1fU;
    mysmb_audio_write_apu(game, 8U, control);
}
/* ROM HandleSquare1Music through DoAltLoad.  Square 1 encodes its three-bit
 * duration selector in bits 0, 7 and 6, unlike Square 2 and Triangle which
 * use the low three bits directly. */
static void mysmb_audio_step_square1_music(struct mysmb_game *game)
{
    mysmb_u16 music_data;
    mysmb_u8 offset;
    mysmb_u8 data;
    mysmb_u8 control_x;
    mysmb_u8 control_y;
    mysmb_u8 envelope;
    mysmb_u8 length_index;

    /* HandleSquare1Music enters Triangle directly when this header supplies
     * no Square1 stream.  This is independent of the active music buffers. */
    if (game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE1] == 0U) return;
    game->ram[MYSMB_RAM_SQUARE1_NOTE_COUNTER]--;
    if (game->ram[MYSMB_RAM_SQUARE1_NOTE_COUNTER] == 0U) {
        music_data = (mysmb_u16)(((mysmb_u16)game->ram[0x00f6U] << 8U) |
                                  game->ram[0x00f5U]);
        offset = game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE1];
        game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE1]++;
        data = mysmb_audio_read_cpu(game, (mysmb_u16)(music_data + offset));
        while (data == 0U) {
            /* FetchSqu1MusicData's null bytes are audible control changes,
             * not merely an in-memory loop marker. */
            mysmb_audio_write_apu(game, 0U, 0x83U);
            mysmb_audio_write_apu(game, 1U, 0x94U);
            game->ram[MYSMB_RAM_ALT_REGISTER_CONTENT] = 0x94U;
            offset = game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE1];
            game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE1]++;
            data = mysmb_audio_read_cpu(game, (mysmb_u16)(music_data + offset));
        }
        /* AlternateLengthHandler: carry starts with original bit zero, then
         * three ROLs turn bits 0/7/6 into the length-table selector. */
        length_index = (mysmb_u8)(((data & 1U) << 2U) |
            ((data & 0x80U) >> 6U) | ((data & 0x40U) >> 6U));
        game->ram[MYSMB_RAM_SQUARE1_NOTE_COUNTER] =
            mysmb_audio_process_music_length(game, length_index);
        if (game->ram[MYSMB_RAM_SQUARE1_BUFFER] == 0U) {
            control_x = 0U;
            control_y = (mysmb_u8)(data & 0x3eU);
            if (mysmb_audio_set_freq_squ1(game, control_y) != 0U) {
                envelope = mysmb_audio_envelope_control(game);
                control_x = 0x82U;
                control_y = 0x7fU;
            }
            else {
                envelope = 0U;
            }
            game->ram[MYSMB_RAM_SQUARE1_ENVELOPE] = envelope;
            mysmb_audio_dump_squ1_regs(game, control_x, control_y);
        }
    }
    /* MiscSqu1MusicTasks branches around every tail write while a Square1
     * effect owns the channel. */
    if (game->ram[MYSMB_RAM_SQUARE1_BUFFER] != 0U) return;
    if ((game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] & 0x91U) == 0U) {
        /* As with Square2, DEC changes memory only: LoadEnvelopeData indexes
         * with the pre-decrement Y value. */
        envelope = game->ram[MYSMB_RAM_SQUARE1_ENVELOPE];
        if (envelope != 0U)
            game->ram[MYSMB_RAM_SQUARE1_ENVELOPE]--;
        mysmb_audio_write_apu(game, 0U,
            mysmb_audio_load_music_envelope(game, envelope));
    }
    /* DeathMAltReg / DoAltLoad run both after a normal envelope load and on
     * the death/D4 branch. */
    control_y = game->ram[MYSMB_RAM_ALT_REGISTER_CONTENT];
    if (control_y == 0U) control_y = 0x7fU;
    mysmb_audio_write_apu(game, 1U, control_y);
}
/* ROM HandleNoiseMusic through ExitMusicHandler.  The AlternateLengthHandler
 * call is an S8-owned dependency; its source-visible A/Y result is retained
 * here because NoiseBeatHandler immediately consumes it. */
static void mysmb_audio_step_noise_music(struct mysmb_game *game)
{
    mysmb_u16 music_data;
    mysmb_u8 offset;
    mysmb_u8 data;
    mysmb_u8 beat;
    mysmb_u8 table_index;
    mysmb_u8 x;
    mysmb_u8 y;

    if ((game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] & 0xf3U) == 0U) return;
    game->ram[MYSMB_RAM_NOISE_BEAT_COUNTER]--;
    if (game->ram[MYSMB_RAM_NOISE_BEAT_COUNTER] != 0U) return;

    music_data = (mysmb_u16)(((mysmb_u16)game->ram[0x00f6U] << 8U) |
                              game->ram[0x00f5U]);
    for (;;) {
        offset = game->ram[MYSMB_RAM_MUSIC_OFFSET_NOISE];
        game->ram[MYSMB_RAM_MUSIC_OFFSET_NOISE]++;
        data = mysmb_audio_read_cpu(game, (mysmb_u16)(music_data + offset));
        if (data != 0U) break;
        game->ram[MYSMB_RAM_MUSIC_OFFSET_NOISE] =
            game->ram[MYSMB_RAM_NOISE_LOOPBACK_OFFSET];
        /* Source BNE FetchNoiseBeatData tests the restored offset.
         * Zero falls into NoiseBeatHandler with A still zero. */
        if (game->ram[MYSMB_RAM_MUSIC_OFFSET_NOISE] == 0U) break;
    }

    /* AlternateLengthHandler preserves the original byte in X, rotates bits
     * 0/7/6 into A, and ProcessLengthData leaves the lookup index in Y. */
    x = data;
    table_index = (mysmb_u8)(((data & 1U) << 2U) |
        ((data & 0x80U) >> 6U) | ((data & 0x40U) >> 6U));
    y = mysmb_audio_music_length_index(game, table_index);
    game->ram[MYSMB_RAM_NOISE_BEAT_COUNTER] =
        mysmb_audio_read_cpu(game, (mysmb_u16)(0xff66UL + y));

    beat = (mysmb_u8)(x & 0x3eU);
    if (beat == 0U) {
        mysmb_audio_write_apu(game, 12U, 0x10U);
        mysmb_audio_write_apu(game, 14U, x);
        mysmb_audio_write_apu(game, 15U, y);
        return;
    }
    if (beat == 0x30U) {
        mysmb_audio_write_apu(game, 12U, 0x1cU);
        mysmb_audio_write_apu(game, 14U, 0x03U);
        mysmb_audio_write_apu(game, 15U, 0x58U);
        return;
    }
    if (beat == 0x20U) {
        mysmb_audio_write_apu(game, 12U, 0x1cU);
        mysmb_audio_write_apu(game, 14U, 0x0cU);
        mysmb_audio_write_apu(game, 15U, 0x18U);
        return;
    }
    if ((beat & 0x10U) == 0U) {
        mysmb_audio_write_apu(game, 12U, 0x10U);
        mysmb_audio_write_apu(game, 14U, x);
        mysmb_audio_write_apu(game, 15U, y);
        return;
    }
    mysmb_audio_write_apu(game, 12U, 0x1cU);
    mysmb_audio_write_apu(game, 14U, 0x03U);
    mysmb_audio_write_apu(game, 15U, 0x18U);
}
/* ROM ContinueMusic is an unconditional jump to HandleSquare2Music.  Keeping
 * this entry explicit prevents queue/header work from being mistaken for the
 * already-active music-stream handoff. */
static mysmb_u8 mysmb_audio_continue_music(struct mysmb_game *game)
{
    return mysmb_audio_step_square2_music(game);
}

/* ROM StopSquare1Sfx and StopSquare2Sfx.  The first owns Square1's buffer;
 * the second only cycles the master control register. */
static void mysmb_audio_stop_square1_sfx(struct mysmb_game *game)
{
    game->ram[MYSMB_RAM_SQUARE1_BUFFER] = 0U;
    mysmb_audio_write_apu(game, 21U, 0x0eU);
    mysmb_audio_write_apu(game, 21U, 0x0fU);
}

static void mysmb_audio_stop_square2_sfx(struct mysmb_game *game)
{
    mysmb_audio_write_apu(game, 21U, 0x0dU);
    mysmb_audio_write_apu(game, 21U, 0x0fU);
}

/* ROM GMLoopB -> HandleAreaMusicLoopB.  The loop counter is itself the
 * LoadHeader selector for ground music. */
static void mysmb_audio_handle_area_music_loop(struct mysmb_game *game,
                                                mysmb_u8 area)
{
    game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] = 0U;
    game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] = area;
    if (area != 1U) {
        /* FindAreaMusicHeader's residual store precedes the shared bit scan.
         * LoadHeader subsequently initializes the offset back to zero. */
        game->ram[MYSMB_RAM_MUSIC_OFFSET_SQUARE2] = 8U;
        (void)mysmb_audio_load_music_header(game,
            mysmb_audio_find_header_selector(area, 8U));
        return;
    }
    for (;;) {
        game->ram[MYSMB_RAM_GROUND_MUSIC_HEADER_OFFSET]++;
        if (game->ram[MYSMB_RAM_GROUND_MUSIC_HEADER_OFFSET] != 0x32U)
            break;
        /* LDY #$11 -> GMLoopB stores the reset, then re-enters the
         * ground path which increments it again before LoadHeader. */
        game->ram[MYSMB_RAM_GROUND_MUSIC_HEADER_OFFSET] = 0x11U;
    }
    (void)mysmb_audio_load_music_header(game,
        game->ram[MYSMB_RAM_GROUND_MUSIC_HEADER_OFFSET]);
}

/* ROM LoadEventMusic -> NoStopSfx -> FindEventMusicHeader -> LoadHeader. */
static void mysmb_audio_load_event_music(struct mysmb_game *game,
                                         mysmb_u8 event)
{
    game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] = event;
    if (event == MYSMB_EVENT_DEATH_MUSIC) {
        mysmb_audio_stop_square1_sfx(game);
        mysmb_audio_stop_square2_sfx(game);
    }
    game->ram[MYSMB_RAM_AREA_MUSIC_ALT] =
        game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER];
    game->ram[MYSMB_RAM_NOTE_LENGTH_TABLE_ADDER] =
        event == 0x40U ? 8U : 0U;
    game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] = 0U;
    (void)mysmb_audio_load_music_header(game,
        mysmb_audio_find_header_selector(event, 0U));
}

/* ROM LoadAreaMusic -> NoStop1 -> GMLoopB. */
static void mysmb_audio_load_area_music(struct mysmb_game *game,
                                        mysmb_u8 area)
{
    if (area == 4U) mysmb_audio_stop_square1_sfx(game);
    game->ram[MYSMB_RAM_GROUND_MUSIC_HEADER_OFFSET] = 0x10U;
    mysmb_audio_handle_area_music_loop(game, area);
}

void mysmb_audio_select_music(struct mysmb_game *game)
{
    mysmb_u8 event;
    mysmb_u8 area;

    event = game->ram[MYSMB_RAM_EVENT_MUSIC_QUEUE];
    area = game->ram[MYSMB_RAM_AREA_MUSIC_QUEUE];
    if (event != 0U) {
        mysmb_audio_load_event_music(game, event);
    }
    else if (area != 0U) {
        mysmb_audio_load_area_music(game, area);
    }
}

void mysmb_audio_run_music_stream(struct mysmb_game *game)
{
    if (mysmb_audio_continue_music(game) != 0U) return;
    mysmb_audio_step_square1_music(game);
    mysmb_audio_step_triangle_music(game);
    mysmb_audio_step_noise_music(game);
}

void mysmb_audio_step_music(struct mysmb_game *game)
{
    mysmb_audio_select_music(game);
    /* SoundEngine leaves the music-channel tasks once both queues and both
     * active music buffers are clear.  This also retains final envelopes. */
    if (game->ram[MYSMB_RAM_EVENT_MUSIC_BUFFER] == 0U &&
        game->ram[MYSMB_RAM_AREA_MUSIC_BUFFER] == 0U) return;
    mysmb_audio_run_music_stream(game);
}
