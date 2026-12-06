#include "win32/console_acquisition.h"

static DWORD WINAPI acquire_console(void *context)
{
    struct mygames_win32_console_acquisition *job=context;
    if(!job->desktop || !SetThreadDesktop(job->desktop))return 0U;
    return mygames_win32_text_console_open_profile(&job->result,
        job->owner,job->rows,job->title)?1U:0U;
}

int mygames_win32_console_acquisition_begin(struct mygames_win32_console_acquisition *job,
    HWND owner,unsigned short rows,const char *title)
{
    if(job->thread || !owner)return 0;
    job->desktop=GetThreadDesktop(GetCurrentThreadId());
    job->owner=owner;
    job->rows=rows;
    job->title=title;
    ZeroMemory(&job->result,sizeof(job->result));
    job->thread=CreateThread(NULL,0U,acquire_console,job,0U,NULL);
    return job->thread!=NULL;
}

int mygames_win32_console_acquisition_finish(struct mygames_win32_console_acquisition *job,
    struct mygames_win32_text_console *target)
{
    DWORD result=0U;
    if(!job->thread || WaitForSingleObject(job->thread,0U)!=WAIT_OBJECT_0)return 0;
    (void)GetExitCodeThread(job->thread,&result);
    CloseHandle(job->thread);
    job->thread=NULL;
    if(!job->result.opened || result!=1U || !target)
        mygames_win32_text_console_close(&job->result);
    else {
        *target=job->result;
        ZeroMemory(&job->result,sizeof(job->result));
    }
    return result==1U?1:-1;
}
