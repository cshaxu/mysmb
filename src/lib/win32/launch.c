#include <windows.h>
#include <tlhelp32.h>
#include "win32/launch.h"

static DWORD parent_process_id(void)
{
    HANDLE snapshot;
    PROCESSENTRY32 entry;
    DWORD parent=0U,current=GetCurrentProcessId();
    snapshot=CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS,0U);
    if(snapshot==INVALID_HANDLE_VALUE)return 0U;
    ZeroMemory(&entry,sizeof(entry));entry.dwSize=sizeof(entry);
    if(Process32First(snapshot,&entry))do {
        if(entry.th32ProcessID==current) {
            parent=entry.th32ParentProcessID;break;
        }
    } while(Process32Next(snapshot,&entry));
    CloseHandle(snapshot);
    return parent;
}

enum mygames_win32_console_attachment mygames_win32_console_acquire(int allow_owned)
{
    DWORD parent=parent_process_id(), local[64],count,i;
    count=GetConsoleProcessList(local,64U);
    if(count!=0U) {
        DWORD *ids=local, capacity=64U;
        if(count>capacity) {
            SIZE_T bytes=(SIZE_T)count*sizeof(*ids);
            if(bytes/sizeof(*ids)!=count)return MYGAMES_WIN32_CONSOLE_UNATTACHED;
            capacity=count;
            ids=(DWORD *)HeapAlloc(GetProcessHeap(),0U,bytes);
            if(!ids)return MYGAMES_WIN32_CONSOLE_UNATTACHED;
            count=GetConsoleProcessList(ids,capacity);
            if(count==0U || count>capacity) {
                HeapFree(GetProcessHeap(),0U,ids);
                return MYGAMES_WIN32_CONSOLE_UNATTACHED;
            }
        }
        for(i=0U;i<count && ids[i]!=parent;++i){}
        if(ids!=local)HeapFree(GetProcessHeap(),0U,ids);
        if(i<count)return MYGAMES_WIN32_CONSOLE_BORROWED;
        if(!FreeConsole())return MYGAMES_WIN32_CONSOLE_UNATTACHED;
    }
    if(parent && AttachConsole(parent))return MYGAMES_WIN32_CONSOLE_BORROWED;
    if(allow_owned && AllocConsole())return MYGAMES_WIN32_CONSOLE_OWNED;
    return MYGAMES_WIN32_CONSOLE_UNATTACHED;
}
