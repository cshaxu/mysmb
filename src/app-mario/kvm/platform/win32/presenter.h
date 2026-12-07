#ifndef MYSMB_WIN32_PRESENTER_H
#define MYSMB_WIN32_PRESENTER_H
#include "win32/console_acquisition.h"

struct mysmb_win32_presenter {
    struct mygames_win32_text_console console;
    struct mygames_win32_console_acquisition acquisition;
    unsigned char text_mode,switching,text_failed;
};

int mysmb_win32_presenter_complete(struct mysmb_win32_presenter *presenter,HWND window);
int mysmb_win32_presenter_toggle(struct mysmb_win32_presenter *presenter,HWND window,int activate);
void mysmb_win32_presenter_show_text(struct mysmb_win32_presenter *presenter,int show);
int mysmb_win32_presenter_ready_to_close(struct mysmb_win32_presenter *presenter);
void mysmb_win32_presenter_close(struct mysmb_win32_presenter *presenter);
#endif
