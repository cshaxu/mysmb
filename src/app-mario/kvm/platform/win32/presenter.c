#include "platform/win32/presenter.h"

void mysmb_win32_presenter_show_text(struct mysmb_win32_presenter *presenter,int show)
{
    if(presenter->console.window_usable) {
        ShowWindow(presenter->console.window,show);
        SetForegroundWindow(presenter->console.window);
    }
}

static void activate_text(struct mysmb_win32_presenter *presenter,HWND window)
{
    presenter->text_mode=1U;
    ShowWindow(window,SW_HIDE);
    mysmb_win32_presenter_show_text(presenter,SW_SHOW);
}

int mysmb_win32_presenter_complete(struct mysmb_win32_presenter *presenter,HWND window)
{
    int result=mygames_win32_console_acquisition_finish(
        &presenter->acquisition,&presenter->console);
    if(!result)return 0;
    if(result>0)activate_text(presenter,window);
    presenter->switching=0U;
    presenter->text_failed=0U;
    return 1;
}

int mysmb_win32_presenter_toggle(struct mysmb_win32_presenter *presenter,HWND window,int activate)
{
    struct mygames_win32_text_console *console=&presenter->console;
    presenter->switching=1U;
    if(!presenter->text_mode) {
        if(console->opened && !mygames_win32_text_console_resume(console))
            mygames_win32_text_console_close(console);
        if(activate && !console->opened) {
            presenter->switching=(unsigned char)mygames_win32_console_acquisition_begin(
                &presenter->acquisition,window,25U,"MySMB");
            return 0;
        }
        if(console->opened ||
            mygames_win32_text_console_open_profile(console,window,25U,"MySMB")) {
            if(activate)activate_text(presenter,window);
            else presenter->text_mode=1U;
        }
    } else {
        presenter->text_mode=0U;
        /* A borrowed parent remains available for the next text transition. */
        if(presenter->text_failed || !console->borrowed ||
            !mygames_win32_text_console_suspend(console))
            mygames_win32_text_console_close(console);
        if(activate) {
            ShowWindow(window,SW_SHOW);
            SetForegroundWindow(window);
        }
    }
    presenter->switching=0U;
    presenter->text_failed=0U;
    return 1;
}

int mysmb_win32_presenter_ready_to_close(struct mysmb_win32_presenter *presenter)
{
    (void)mygames_win32_console_acquisition_finish(&presenter->acquisition,NULL);
    return presenter->acquisition.thread==NULL;
}

void mysmb_win32_presenter_close(struct mysmb_win32_presenter *presenter)
{
    mygames_win32_text_console_close(&presenter->console);
}
