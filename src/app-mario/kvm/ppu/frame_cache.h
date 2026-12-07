#ifndef MYSMB_PPU_FRAME_CACHE_H
#define MYSMB_PPU_FRAME_CACHE_H
#include "ppu/frame.h"

static mygames_kvm_u8 mysmb_ppu_pattern(const struct mysmb_ppu_state *state,
                                   mygames_kvm_u16 offset)
{
    if (state->chr_data == 0 || offset >= state->chr_data_size) return 0U;
    return state->chr_data[offset];
}

void mysmb_ppu_frame_cache_prepare(const struct mysmb_ppu_state *state,
    struct mysmb_ppu_frame_workspace *workspace);
#endif
