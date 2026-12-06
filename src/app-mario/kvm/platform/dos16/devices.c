#include "io/video.h"
#include "io/color.h"
#include "platform/dos16/devices.h"
#include "platform/dos16/keyboard.h"
#include "dos16/host.h"
#include "dos16/vga.h"
#include "dos16/text_cells.h"
#include "platform/dos16/dos_audio.h"
#include "dos16/pcm.h"
#include "kvm/color.h"
#include "io/pacing.h"
#include <dos.h>
#include <conio.h>
#include <string.h>

static struct mysmb_dos16_keyboard keyboard;
static struct mygames_dos16_video_state old_video;
static unsigned char video_ready;
/* App-owned DOS policy. Other hosts retain their existing bindings. */
static struct mysmb_io_pacing pacing;
static struct mysmb_io_pacing publication;
/* On-time ticks compose normally. Catch-up ticks preserve game/audio/input
 * timing while suppressing stale images. A separate publication clock
 * prevents indefinite suppression when every tick is late. */
static unsigned char present_due=1U;
static unsigned char turbo;
static unsigned char opened;
static unsigned char text_mode;
static unsigned short text_rows=25U;
static mygames_kvm_u8 palette_shadow[MYSMB_VIDEO_PALETTE_COLORS],palette_valid;

static void keyboard_scan(void *context,mygames_kvm_u8 scan)
{
    mysmb_dos16_keyboard_scan((struct mysmb_dos16_keyboard *)context,scan);
}

/* Independent native256x240 timing:25.175MHz,800dots/525lines,approximately
 * 60Hz. VGA repeats each stored row twice;chain4 exposes61440linear bytes.
 * BIOS13h supplies initial graphics/attribute state;restore uses original mode. */


static int try_mode(mygames_kvm_u8 text)
{
    unsigned short i;
    palette_valid=0U;
    if(text)return mygames_dos16_text_mode(text_rows);
    if(!mygames_dos16_vga_bios_mode(0x13U))return 0;
    mygames_dos16_vga_native();
    for(i=0U;i<64U;++i)
        mygames_dos16_vga_color((unsigned char)i,mysmb_io_color_rgb((mygames_kvm_u8)i));
    return 1;
}
int mysmb_dos16_devices_mode(mygames_kvm_u8 text)
{
    if(!opened || !video_ready)return 0;
    text=(mygames_kvm_u8)(text!=0U);
    if(text==text_mode)return 1;
    if(try_mode(text)) {
        text_mode=text;
        present_due=1U;
        return 1;
    }
    /* A failed BIOS setup may already have changed the physical mode. */
    video_ready=(unsigned char)try_mode(text_mode);
    return 0;
}
void mysmb_dos16_devices_palette(const mygames_kvm_u8 MYGAMES_KVM_FAR *palette)
{
    unsigned short i;
    if(!video_ready || text_mode || !palette)return;
    for(i=0U;i<MYSMB_VIDEO_PALETTE_COLORS;++i){
        if(palette_valid && palette_shadow[i]==palette[i])continue;
        mygames_dos16_vga_color((unsigned char)i,mysmb_io_color_rgb(palette[i]));
        palette_shadow[i]=palette[i];
    }
    palette_valid=1U;
}
int mysmb_dos16_devices_open(void)
{
    if(opened)return video_ready;
    mygames_dos16_video_capture(&old_video);
    if(!try_mode(0U)) {mygames_dos16_video_restore(&old_video);return 0;}
    text_mode=0U;video_ready=1U;
    mysmb_dos16_keyboard_initialize(&keyboard);
    if(!mygames_dos16_keyboard_open(keyboard_scan,&keyboard)) {
        mygames_dos16_video_restore(&old_video);video_ready=0U;return 0;
    }
    mysmb_io_pacing_initialize(&pacing,mygames_dos16_clock_stamp(),19886UL);
    /* At most100ms of voluntary video suppression. Slow composition may
     * exceed this interval; it is a progress bound, not an FPS guarantee. */
    mysmb_io_pacing_initialize(&publication,pacing.last,119318UL);
    /* Audio is independent of graphics/text mode.  An absent Sound Blaster is
     * nonfatal; S3 will make a prepared device audible. */
    (void)mysmb_dos16_audio_dos_open();
    present_due=1U;
    opened=1U;
    return 1;
}

int mysmb_dos16_devices_close(void)
{
    if (opened==0U) return 1;
    if(!mysmb_dos16_audio_dos_close())return 0;
    mygames_dos16_keyboard_close();
    mygames_dos16_video_restore(&old_video);opened=video_ready=text_mode=0U;
    return 1;
}

void mysmb_dos16_devices_input(struct mysmb_io_input *input)
{
    _disable();
    mysmb_dos16_keyboard_input(&keyboard,input);
    if(!video_ready)input->requests|=MYSMB_IO_REQUEST_EXIT;
    _enable();
}

/* All validated plane transfers contain a multiple of four bytes.
 * USE16 addressing, DWORD operands only; original DOS segment ABI retained. */



int mysmb_dos16_devices_present_band(const struct mygames_kvm_video_band *band)
{
    unsigned char far *video;
    if(!video_ready || text_mode || !mygames_kvm_band_valid(band,240U) ||
        band->width!=256U || band->stride!=256U || band->rows>16U)return 0;
    video=mygames_dos16_vga_memory();
    /* A composition root may have written this exact logical band directly
     * to the chain-4 aperture. Keep the same synchronous ownership and
     * validation contract without copying it onto itself. */
    if(band->pixels==video+band->first*256U)return 1;
    /* Chain4 handles the plane selector/address from each CPU byte address.
     * Every band fits both segments;last source pixel is A000:EFFF. */
    mygames_dos16_copy_dwords(video+band->first*256U,band->pixels,band->rows*256U);
    return 1;
}
mygames_kvm_u8 MYGAMES_KVM_FAR *mysmb_dos16_devices_direct_band(mygames_kvm_u16 first,
    mygames_kvm_u16 rows)
{
    if(!video_ready || text_mode || !rows || first>=240U || rows>16U ||
        rows>240U-first)return 0;
    return mygames_dos16_vga_memory()+first*256U;
}
void mysmb_dos16_devices_text(const struct mysmb_io_text_frame MYGAMES_KVM_FAR *frame)
{
    volatile unsigned short far *video;
    struct mygames_kvm_text_frame view;
    if(!video_ready || !text_mode || !frame)return;
    if(text_rows!=MYSMB_IO_TEXT_FRAME_ROWS(frame)) {
        text_rows=(unsigned short)MYSMB_IO_TEXT_FRAME_ROWS(frame);
        if(!try_mode(1U))return;
    }
    video=mygames_dos16_text_memory();
    mysmb_text_frame_view(frame,&view);
    mygames_dos16_text_cells(&view,video);
}

void mysmb_dos16_devices_wait(void)
{
    unsigned long now,elapsed;
    /* Only turbo retains missed logical deadlines. Normal mode waits for
     * each presentation and discards debt accumulated during composition. */
    now=mygames_dos16_clock_stamp();
    mygames_dos16_pcm_dos_service(now);
    mysmb_io_pacing_finish_frame(&pacing,now,turbo!=0U);
    now=mygames_dos16_clock_stamp();
    elapsed=(now-pacing.last)&0xffffffffUL;
    if(elapsed<=0x7fffffffUL) {present_due=0U;return;}
    do {
        now=mygames_dos16_clock_stamp();
        elapsed=(now-pacing.last)&0xffffffffUL;
    } while(elapsed>0x7fffffffUL);
    present_due=1U;
}
void mysmb_dos16_devices_set_turbo(int enabled)
{turbo=(unsigned char)(enabled!=0);}
int mysmb_dos16_devices_should_present(void)
{
    return mysmb_io_pacing_video_due(&publication,
        mygames_dos16_clock_stamp(),!turbo || present_due!=0U);
}
void mysmb_dos16_devices_after_load(void)
{
    palette_valid=0U;
    /* A load may have taken long enough for physical DSP state to be lost;
     * this probe never changes game audio state or video presentation. */
    mysmb_dos16_audio_dos_after_load();
    _disable();mysmb_dos16_keyboard_after_load(&keyboard);_enable();
    mysmb_io_pacing_initialize(&pacing,mygames_dos16_clock_stamp(),19886UL);present_due=1U;
}
void mysmb_dos16_devices_resume_clock(void)
{mysmb_io_pacing_initialize(&pacing,mygames_dos16_clock_stamp(),19886UL);present_due=1U;}

mygames_kvm_u8 mysmb_dos16_devices_audio(const struct mysmb_io_audio_frame *frame)
{
    return mysmb_dos16_audio_dos_submit(frame);
}
