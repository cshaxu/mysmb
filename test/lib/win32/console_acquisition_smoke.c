#include "win32/console_acquisition.h"

static HANDLE entered,release_worker;
static LONG opens,closes;
static int fail_open;
static int correct_profile;
static HWND expected_owner;

/* A controlled backend makes the in-flight interval deterministic. The
 * private-desktop suites exercise actual owned/borrowed console behavior. */
int mygames_win32_text_console_open_profile(struct mygames_win32_text_console *console,
    HWND owner,unsigned short rows,const char *title)
{
    InterlockedIncrement(&opens);
    correct_profile=owner==expected_owner && rows==25U && title && title[0]=='T';
    SetEvent(entered);
    if(WaitForSingleObject(release_worker,5000U)!=WAIT_OBJECT_0 || fail_open)return 0;
    console->opened=1U;
    return 1;
}

void mygames_win32_text_console_close(struct mygames_win32_text_console *console)
{
    if(console->opened) {
        console->opened=0U;
        InterlockedIncrement(&closes);
    }
}

int main(void)
{
    static struct mygames_win32_console_acquisition job;
    static struct mygames_win32_text_console destination;
    expected_owner=(HWND)(UINT_PTR)1U;
    entered=CreateEvent(NULL,TRUE,FALSE,NULL);
    release_worker=CreateEvent(NULL,TRUE,FALSE,NULL);
    if(!entered || !release_worker)return 1;
    if(mygames_win32_console_acquisition_begin(&job,NULL,25U,"Test") ||
        mygames_win32_console_acquisition_finish(&job,&destination))return 2;
    if(!mygames_win32_console_acquisition_begin(&job,expected_owner,25U,"Test") ||
        WaitForSingleObject(entered,2000U)!=WAIT_OBJECT_0)return 3;
    if(mygames_win32_console_acquisition_begin(&job,expected_owner,25U,"Duplicate") ||
        mygames_win32_console_acquisition_finish(&job,NULL) || opens!=1)return 4;
    SetEvent(release_worker);
    if(WaitForSingleObject(job.thread,2000U)!=WAIT_OBJECT_0 ||
        mygames_win32_console_acquisition_finish(&job,NULL)!=1 || closes!=1 ||
        job.thread || !correct_profile)return 5;
    if(!mygames_win32_console_acquisition_begin(&job,expected_owner,25U,"Test") ||
        WaitForSingleObject(job.thread,2000U)!=WAIT_OBJECT_0 ||
        mygames_win32_console_acquisition_finish(&job,&destination)!=1 ||
        !destination.opened || closes!=1 ||
        mygames_win32_console_acquisition_finish(&job,NULL))return 6;
    mygames_win32_text_console_close(&destination);
    fail_open=1;
    if(!mygames_win32_console_acquisition_begin(&job,expected_owner,25U,"Test") ||
        WaitForSingleObject(job.thread,2000U)!=WAIT_OBJECT_0 ||
        mygames_win32_console_acquisition_finish(&job,&destination)!=-1 ||
        destination.opened || job.thread || opens!=3 || closes!=2)return 7;
    CloseHandle(release_worker);
    CloseHandle(entered);
    return 0;
}
