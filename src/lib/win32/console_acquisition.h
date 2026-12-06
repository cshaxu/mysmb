#ifndef MYGAMES_WIN32_CONSOLE_ACQUISITION_H
#define MYGAMES_WIN32_CONSOLE_ACQUISITION_H
#include "win32/text_console.h"

struct mygames_win32_console_acquisition {
    HANDLE thread;
    HDESK desktop;
    HWND owner;
    unsigned short rows;
    const char *title;
    struct mygames_win32_text_console result;
};

/* Zero-initialize before first use. Keep the owner window and title alive
 * until finish retires the worker. The root owns process console access
 * before and after the worker, and must keep pumping while it is pending. */
int mygames_win32_console_acquisition_begin(struct mygames_win32_console_acquisition *job,
    HWND owner,unsigned short rows,const char *title);
/* Return 0 while idle or pending, -1 for failed acquisition, 1 for success.
 * A NULL target disposes of a late result. A target must be closed. */
int mygames_win32_console_acquisition_finish(struct mygames_win32_console_acquisition *job,
    struct mygames_win32_text_console *target);
#endif
