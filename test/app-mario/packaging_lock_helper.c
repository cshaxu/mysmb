#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <wchar.h>

int wmain(int argc, wchar_t **argv)
{
    STARTUPINFOW startup;
    PROCESS_INFORMATION process;
    DWORD code;
    HANDLE file;
    if (argc != 3)
        return 64;
    file = CreateFileW(argv[1], GENERIC_READ, FILE_SHARE_READ, NULL, OPEN_EXISTING, 0, NULL);
    if (file == INVALID_HANDLE_VALUE)
        return 65;
    ZeroMemory(&startup, sizeof(startup));
    startup.cb = sizeof(startup);
    if (!CreateProcessW(NULL, argv[2], NULL, NULL, TRUE, 0, NULL, NULL, &startup, &process)) {
        CloseHandle(file);
        return 66;
    }
    CloseHandle(process.hThread);
    if (WaitForSingleObject(process.hProcess, 15000) != WAIT_OBJECT_0) {
        TerminateProcess(process.hProcess, 67);
        WaitForSingleObject(process.hProcess, 5000);
        code = 67;
    } else if (!GetExitCodeProcess(process.hProcess, &code)) {
        code = 68;
    }
    CloseHandle(process.hProcess);
    CloseHandle(file);
    return (int)code;
}
