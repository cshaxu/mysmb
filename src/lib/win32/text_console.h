#ifndef MYGAMES_WIN32_TEXT_CONSOLE_H
#define MYGAMES_WIN32_TEXT_CONSOLE_H
#include <windows.h>
#include "kvm/video.h"
#include "kvm/pointer.h"
#include "win32/input.h"
#include "win32/text_console_policy.h"
struct mygames_win32_vt_input {
    struct mygames_kvm_text_cell cells[4000];
    unsigned long colors[16];
    unsigned short width,height;
    unsigned char source_colors;
};
struct mygames_win32_text_console {
    struct mygames_kvm_pointer pointer;
    HANDLE input,output;
    HANDLE shell_output;
    DWORD shell_input_mode;
    WCHAR *shell_title;
    WINDOWPLACEMENT shell_placement;
    CONSOLE_SCREEN_BUFFER_INFO shell_info;
    HWND window;
    unsigned char opened,borrowed,mode_saved,focused,suspended,window_usable,vt_output,font_changed,geometry_usable;
    CONSOLE_FONT_INFOEX shell_font,effective_font;
    COORD observed_view;
    unsigned short output_failures;
    DWORD fit_changed_at;
    WCHAR *terminal_output;
    unsigned short geometry_pending;
    unsigned short rows;
    unsigned char colors_valid;
    unsigned long colors[16];
    unsigned char fallback_colors[16];
    size_t vt_count;
    union {
        CHAR_INFO indexed[4000];
        struct mygames_win32_vt_input vt;
    } text;
};
int mygames_win32_text_console_open(struct mygames_win32_text_console *console,
    HWND owner);
int mygames_win32_text_console_open_profile(struct mygames_win32_text_console *console,
    HWND owner,unsigned short rows,const char *title);
void mygames_win32_text_console_close(struct mygames_win32_text_console *console);
/* A normal presenter switch retains the already-open console session. */
int mygames_win32_text_console_suspend(struct mygames_win32_text_console *console);
int mygames_win32_text_console_resume(struct mygames_win32_text_console *console);
int mygames_win32_text_console_present(struct mygames_win32_text_console *console,
    const struct mygames_kvm_text_frame *frame);
typedef void (*mygames_win32_console_sink)(void *context,
    const struct mygames_kvm_input_event *event);
/* Consume one native record and deliver its ordered events synchronously.
 * The event is borrowed for the call. The sink must not re-enter dispatch or
 * change the console lifecycle. An ignored record still counts as consumed. */
int mygames_win32_text_console_dispatch(struct mygames_win32_text_console *console,
    struct mygames_win32_input *keys,mygames_win32_console_sink sink,void *context);
#endif
