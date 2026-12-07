#include "private_desktop.h"
#include <wchar.h>

static void track(test_desktop *host, HANDLE process)
{
    if (host->count < sizeof(host->processes) / sizeof(host->processes[0]))
        host->processes[host->count++] = process;
}

int test_open(test_desktop *host, const wchar_t *prefix)
{
    ZeroMemory(host, sizeof(*host));
    swprintf(host->name, 80, L"%ls-%lu", prefix, (unsigned long)GetCurrentProcessId());
    host->desktop = CreateDesktopW(host->name, NULL, NULL, 0, 0x1ff, NULL);
    return host->desktop != NULL;
}

void test_close(test_desktop *host)
{
    while (host->count > 0) {
        HANDLE process = host->processes[--host->count];
        if (WaitForSingleObject(process, 0) == WAIT_TIMEOUT) {
            TerminateProcess(process, 99);
            WaitForSingleObject(process, 2000);
        }
        CloseHandle(process);
    }
    if (host->desktop)
        CloseDesktop(host->desktop);
}

HANDLE test_start(test_desktop *host, const wchar_t *command, const wchar_t *output, DWORD flags, WORD show)
{
    STARTUPINFOW startup;
    PROCESS_INFORMATION process;
    wchar_t desktop[100];
    wchar_t line[8192];
    if (wcslen(command) >= sizeof(line) / sizeof(line[0]))
        return NULL;
    ZeroMemory(&startup, sizeof(startup));
    swprintf(desktop, 100, L"WinSta0\\%ls", host->name);
    wcscpy(line, command);
    startup.cb = sizeof(startup);
    startup.lpDesktop = desktop;
    startup.dwFlags = STARTF_USESHOWWINDOW;
    startup.wShowWindow = show;
    if (!CreateProcessW(NULL, line, NULL, NULL, FALSE, flags, NULL, output, &startup, &process))
        return NULL;
    track(host, process.hProcess);
    CloseHandle(process.hThread);
    return process.hProcess;
}

HANDLE test_child(test_desktop *host, HWND hwnd)
{
    HANDLE handle;
    DWORD pid = 0;
    GetWindowThreadProcessId(hwnd, &pid);
    handle = OpenProcess(SYNCHRONIZE | PROCESS_QUERY_LIMITED_INFORMATION | PROCESS_TERMINATE, FALSE, pid);
    if (handle) track(host, handle);
    return handle;
}

int test_completed(HANDLE process)
{
    DWORD code;
    return process && WaitForSingleObject(process, 8000) == WAIT_OBJECT_0 &&
        GetExitCodeProcess(process, &code) && code == 0;
}

static BOOL CALLBACK find_window(HWND hwnd, LPARAM context)
{
    test_window *query = (test_window *)context;
    wchar_t kind[80], title[256];
    DWORD pid = 0;
    if (!GetClassNameW(hwnd, kind, 80)) return TRUE;
    if (wcscmp(query->kind, kind) != 0) return TRUE;
    if (query->title) {
        if (!GetWindowTextW(hwnd, title, 256)) return TRUE;
        if (wcscmp(query->title, title) != 0) return TRUE;
    }
    GetWindowThreadProcessId(hwnd, &pid);
    if (query->pid && pid != query->pid) return TRUE;
    if (!query->hwnd) query->hwnd = hwnd;
    query->count++;
    return TRUE;
}

HWND test_find(test_desktop *host, const wchar_t *kind, const wchar_t *title, DWORD pid)
{
    test_window query;
    query.kind = kind;
    query.title = title;
    query.pid = pid;
    query.hwnd = NULL;
    query.count = 0;
    EnumDesktopWindows(host->desktop, find_window, (LPARAM)&query);
    return query.hwnd;
}

unsigned test_count(test_desktop *host, const wchar_t *kind)
{
    test_window query = { kind, NULL, 0, NULL, 0 };
    EnumDesktopWindows(host->desktop, find_window, (LPARAM)&query);
    return query.count;
}

HWND test_wait_window(test_desktop *host, const wchar_t *kind, const wchar_t *title, DWORD pid, DWORD timeout)
{
    DWORD start = GetTickCount();
    HWND hwnd;
    do {
        hwnd = test_find(host, kind, title, pid);
        if (hwnd) return hwnd;
        Sleep(20);
    } while (GetTickCount() - start < timeout);
    return NULL;
}

int test_wait_visibility(HWND hwnd, int visible, DWORD timeout)
{
    DWORD start = GetTickCount();
    do {
        if ((IsWindowVisible(hwnd) != FALSE) == visible) return 1;
        Sleep(20);
    } while (GetTickCount() - start < timeout);
    return 0;
}

int test_message(HWND hwnd, UINT message, WPARAM key)
{
    DWORD_PTR result;
    return SendMessageTimeoutW(hwnd, message, key, 0, SMTO_ABORTIFHUNG | SMTO_BLOCK, 1500, &result) != 0;
}

HANDLE test_console_device(const wchar_t *name)
{
    return CreateFileW(name, GENERIC_READ | GENERIC_WRITE, FILE_SHARE_READ | FILE_SHARE_WRITE,
                       NULL, OPEN_EXISTING, 0, NULL);
}

int test_attach(DWORD pid, DWORD timeout)
{
    DWORD start = GetTickCount();
    FreeConsole();
    do {
        if (AttachConsole(pid)) return 1;
        Sleep(20);
    } while (GetTickCount() - start < timeout);
    return 0;
}

int test_key(HANDLE input, WORD vk, WORD scan, wchar_t value, int down)
{
    INPUT_RECORD record;
    DWORD written;
    ZeroMemory(&record, sizeof(record));
    record.EventType = KEY_EVENT;
    record.Event.KeyEvent.bKeyDown = down != 0;
    record.Event.KeyEvent.wRepeatCount = 1;
    record.Event.KeyEvent.wVirtualKeyCode = vk;
    record.Event.KeyEvent.wVirtualScanCode = scan;
    record.Event.KeyEvent.uChar.UnicodeChar = value;
    return WriteConsoleInputW(input, &record, 1, &written) && written == 1;
}

int test_line(HANDLE input, const wchar_t *text)
{
    while (*text) {
        if (!test_key(input, 0, 0, *text, 1) || !test_key(input, 0, 0, *text, 0)) return 0;
        text++;
    }
    return test_key(input, VK_RETURN, 0, L'\r', 1) && test_key(input, VK_RETURN, 0, L'\r', 0);
}

int test_file(const wchar_t *file, DWORD timeout)
{
    DWORD start = GetTickCount();
    do {
        if (GetFileAttributesW(file) != INVALID_FILE_ATTRIBUTES) return 1;
        if (!timeout) return 0;
        Sleep(20);
    } while (GetTickCount() - start < timeout);
    return 0;
}

int test_status_zero(const wchar_t *file)
{
    int result = -1;
    FILE *input = _wfopen(file, L"r");
    if (input) {
        if (fscanf(input, "%d", &result) != 1) result = -1;
        fclose(input);
    }
    return result == 0;
}

FILE *test_output(const wchar_t *directory, const wchar_t *name, const wchar_t *mode)
{
    wchar_t path[4096];
    swprintf(path, 4096, L"%ls/%ls", directory, name);
    return _wfopen(path, mode);
}

const wchar_t *test_arg(int argc, wchar_t **argv, const wchar_t *name)
{
    int i;
    for (i = 1; i + 1 < argc; i++)
        if (!wcscmp(argv[i], name)) return argv[i + 1];
    return NULL;
}

int test_has_arg(int argc, wchar_t **argv, const wchar_t *name)
{
    int i;
    for (i = 1; i < argc; i++)
        if (!wcscmp(argv[i], name)) return 1;
    return 0;
}

int test_output_path(const wchar_t *directory)
{
    wchar_t absolute[4096];
    wchar_t *component;
    DWORD length;
    if (!directory) return 0;
    length = GetFullPathNameW(directory, 4096, absolute, NULL);
    if (!length || length >= 4096) return 0;
    component = wcsstr(absolute, L"\\build\\");
    if (!component) return 0;
    return GetFileAttributesW(absolute) != INVALID_FILE_ATTRIBUTES || CreateDirectoryW(absolute, NULL);
}
