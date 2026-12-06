#include <windows.h>
#include <stdio.h>
#include <string.h>
#include "win32/launch.h"

static int run_child(const char *image,const char *mode,DWORD flags)
{
    char command[1024];
    STARTUPINFOA startup;
    PROCESS_INFORMATION child;
    DWORD result=1U;
    sprintf(command,"\"%s\" %s",image,mode);
    ZeroMemory(&startup,sizeof(startup));startup.cb=sizeof(startup);
    ZeroMemory(&child,sizeof(child));
    if(!CreateProcessA(image,command,NULL,NULL,FALSE,flags,NULL,NULL,&startup,&child))return 4;
    if(WaitForSingleObject(child.hProcess,10000U)==WAIT_OBJECT_0)
        (void)GetExitCodeProcess(child.hProcess,&result);
    else {
        TerminateProcess(child.hProcess,6U);
        WaitForSingleObject(child.hProcess,1000U);
        result=6U;
    }
    CloseHandle(child.hThread);CloseHandle(child.hProcess);
    if(result!=0U)fprintf(stderr,"%s (%lu) failed with %lu\n",mode,
        (unsigned long)flags,(unsigned long)result);
    return result!=0U;
}

int main(int count,char **arguments)
{
    char image[MAX_PATH];
    DWORD ids[8];
    if(count==2) {
        /* The private-desktop product probe checks its launch decision here.
         * Keep these modes distinct from the self-spawn ownership cases. */
        if(!strcmp(arguments[1],"text") || !strcmp(arguments[1],"graphics")) {
            enum mygames_win32_console_attachment attachment=mygames_win32_console_acquire(0);
            int expect_borrowed=!strcmp(arguments[1],"text");
            return (attachment==MYGAMES_WIN32_CONSOLE_BORROWED)==expect_borrowed?0:14;
        }
        if(!strcmp(arguments[1],"owned")) {
            if(mygames_win32_console_acquire(0)!=MYGAMES_WIN32_CONSOLE_UNATTACHED ||
                GetConsoleProcessList(ids,8U)!=0U)return 7;
            if(mygames_win32_console_acquire(1)!=MYGAMES_WIN32_CONSOLE_OWNED ||
                GetConsoleProcessList(ids,8U)!=1U)return 8;
        } else {
            /* The child's arbitrary launcher must be found and retained, with
             * either inherited, absent or unrelated initial attachment. */
            if(mygames_win32_console_acquire(0)!=MYGAMES_WIN32_CONSOLE_BORROWED ||
                GetConsoleProcessList(ids,8U)!=2U)return 9;
            if(mygames_win32_console_acquire(1)!=MYGAMES_WIN32_CONSOLE_BORROWED ||
                GetConsoleProcessList(ids,8U)!=2U)return 10;
        }
        return FreeConsole()?0:11;
    }
    FreeConsole();
    if(!GetModuleFileNameA(NULL,image,sizeof(image)))return 2;
    if(!AllocConsole())return 3;
    if(run_child(image,"borrowed",0U) || run_child(image,"borrowed",DETACHED_PROCESS) ||
        run_child(image,"borrowed",CREATE_NEW_CONSOLE))return 12;
    if(!FreeConsole())return 13;
    return run_child(image,"owned",CREATE_NEW_CONSOLE);
}
