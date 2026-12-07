#ifndef MYSMB_CORE_AUDIO_INTERNAL_H
#define MYSMB_CORE_AUDIO_INTERNAL_H
#include "core/audio.h"

enum {
    MYSMB_RAM_SQUARE1_BUFFER = 0x00f1U,
    MYSMB_RAM_SQUARE2_BUFFER = 0x00f2U,
    MYSMB_RAM_AREA_MUSIC_BUFFER = 0x00f4U,
    MYSMB_RAM_AREA_MUSIC_QUEUE = 0x00fbU,
    MYSMB_RAM_EVENT_MUSIC_QUEUE = 0x00fcU
};

void mysmb_audio_write_apu(struct mysmb_game *game, mysmb_u8 index,
    mysmb_u8 value);
mysmb_u8 mysmb_audio_read_cpu(const struct mysmb_game *game, mysmb_u16 address);
void mysmb_audio_step_music(struct mysmb_game *game);
void mysmb_audio_run_music_stream(struct mysmb_game *game);
#endif
