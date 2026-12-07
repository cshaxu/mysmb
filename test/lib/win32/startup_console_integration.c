#include "private_desktop.h"
#include <wchar.h>

static FILE *receipt;
static unsigned rows;

static int classic_command(wchar_t *line, const wchar_t *script)
{
    wchar_t windows[MAX_PATH];
    UINT length = GetWindowsDirectoryW(windows, MAX_PATH);
    BOOL wow64 = FALSE;
    if (!length || length >= MAX_PATH || !IsWow64Process(GetCurrentProcess(), &wow64)) return 0;
    return swprintf(line, 8192, L"\"%ls\\%ls\\conhost.exe\" cmd.exe /d /c \"\"%ls\"\"",
        windows, wow64 ? L"Sysnative" : L"System32", script) > 0;
}

static void route(const char *name)
{
    fprintf(receipt, "%s{\"route\":\"%s\",\"exitCode\":0}", rows++ ? ",\n" : "\n", name);
    fflush(receipt);
    puts(name);
}

static int devices(test_desktop *host, const wchar_t *exe, const wchar_t *output)
{
    wchar_t line[8192], marker[4096], script[4096], status[4096];
    FILE *command;
    swprintf(line, 8192, L"\"%ls\"", exe);
    if (!test_completed(test_start(host, line, output, CREATE_NEW_CONSOLE, SW_HIDE))) return 0;
    route("neutral-window/Console/mouse/capture/dirty-pixels");
    swprintf(marker, 4096, L"%ls/neutral-classic.ok", output);
    swprintf(script, 4096, L"%ls/neutral-classic.cmd", output);
    swprintf(status, 4096, L"%ls/neutral-classic-exit.txt", output);
    DeleteFileW(marker);
    DeleteFileW(status);
    command = _wfopen(script, L"w");
    if (!command) return 0;
    fwprintf(command, L"@echo off\n\"%ls\" classic\necho %%errorlevel%% >\"%ls\"\n", exe, status);
    fclose(command);
    if (!classic_command(line, script) ||
        !test_completed(test_start(host, line, output, CREATE_NEW_CONSOLE, SW_HIDE)) ||
        !test_file(marker, 2000) || !test_status_zero(status)) return 0;
    route("neutral-classic-Console/scrolled-mouse-origin");
    return 1;
}

static int parent_routes(test_desktop *host, const wchar_t *parent, const wchar_t *transition,
                         const wchar_t *output)
{
    wchar_t line[8192], marker[4096], script[4096], folder[4096];
    FILE *command;
    unsigned i;
    const wchar_t *names[] = { L"borrowed-null", L"borrowed-foreign", L"owned-null", L"owned-foreign" };
    const char *labels[] = { "borrowed-null/event-input/Tab/one-instance", "borrowed-foreign/event-input/Tab/one-instance",
        "owned-null/input/snapshot/focus/Unicode/recovery", "owned-foreign/input/snapshot/focus/Unicode/recovery" };
    if (parent) {
        swprintf(line, 8192, L"cmd.exe /d /c \"\"%ls\" \"%ls/parent-diagnostic.txt\"\"", parent, output);
        if (!test_completed(test_start(host, line, output, CREATE_NEW_CONSOLE, SW_HIDE))) return 0;
        route("borrowed-buffer/settings/Tab/error-restore");
        swprintf(script, 4096, L"%ls/parent-max.cmd", output);
        swprintf(marker, 4096, L"%ls/parent-max-exit.txt", output);
        DeleteFileW(marker);
        command = _wfopen(script, L"w");
        if (!command) return 0;
        fwprintf(command, L"@echo off\n\"%ls\" \"%ls/parent-max-diagnostic.txt\" maximized\n"
            L"echo %%errorlevel%% >\"%ls\"\n", parent, output, marker);
        fclose(command);
        if (!classic_command(line, script) ||
            !test_completed(test_start(host, line, output, CREATE_NEW_CONSOLE, SW_HIDE)) ||
            !test_file(marker, 2000) || !test_status_zero(marker)) return 0;
        route("maximized-parent/settings/error-restore");
    }
    if (!transition) return parent == NULL;
    for (i = parent ? 0 : 2; i < 4; i++) {
        swprintf(folder, 4096, L"%ls/%ls", output, names[i]);
        CreateDirectoryW(folder, NULL);
        swprintf(marker, 4096, L"%ls/root-result.txt", folder);
        DeleteFileW(marker);
        if (i < 2)
            swprintf(line, 8192, L"cmd.exe /d /c start \"\" /wait /b \"%ls\" borrowed \"%ls\"", transition, folder);
        else
            swprintf(line, 8192, L"cmd.exe /d /c \"\"%ls\" \"%ls\"\"", transition, folder);
        if (!test_completed(test_start(host, line, folder, i < 2 ? CREATE_NEW_CONSOLE : DETACHED_PROCESS, SW_HIDE)) ||
            !test_file(marker, 2000) || !test_status_zero(marker)) {
            fprintf(stderr, "%s: lifecycle fixture failed (see root-result.txt)\n", labels[i]);
            return 0;
        }
        route(labels[i]);
    }
    return 1;
}

static void invocation(wchar_t *line, unsigned source, const wchar_t *exe, const wchar_t *arg)
{
    if (source == 2 || source == 3)
        swprintf(line, 8192, L"cmd.exe /d /c start \"\" /wait \"%ls\" %ls", exe, arg);
    else if (source >= 4)
        swprintf(line, 8192, L"%ls.exe -NoProfile -Command \"& '%ls' %ls; exit $LASTEXITCODE\"",
            source == 4 ? L"powershell" : L"pwsh", exe, arg);
    else
        swprintf(line, 8192, L"\"%ls\" %ls", exe, arg);
}

static int startups(test_desktop *host, const wchar_t *product, const wchar_t *policy,
                    const wchar_t *output, int borrowed)
{
    wchar_t line[8192], found[MAX_PATH];
    const char *names[] = { "other", "other-console", "cmd-detached", "cmd", "powershell", "pwsh" };
    unsigned source;
    unsigned count = SearchPathW(NULL, L"pwsh.exe", NULL, MAX_PATH, found, NULL) ? 6 : 5;
    FreeConsole();
    for (source = 0; source < count; source++) {
        DWORD flags = source == 2 ? DETACHED_PROCESS : source == 0 ? 0 : CREATE_NEW_CONSOLE;
        HANDLE process, child;
        HWND root, console;
        int text = source >= 3;
        invocation(line, source, policy, text ? L"text" : L"graphics");
        if (!test_completed(test_start(host, line, output, flags, SW_HIDE))) return 0;
        invocation(line, source, product, L"");
        process = test_start(host, line, output, flags, SW_HIDE);
        if (!process) return 0;
        root = test_wait_window(host, L"MySMBWindow", NULL, 0, 8000);
        if (!root || !test_message(root, WM_NULL, 0)) return 0;
        console = text ? test_wait_window(host, L"ConsoleWindowClass", L"MySMB", 0, 8000) :
            test_find(host, L"ConsoleWindowClass", L"MySMB", 0);
        if ((console != NULL) != text) return 0;
        child = test_child(host, root);
        if (!child) return 0;
        if (console && !borrowed) {
            UINT state = GetMenuState(GetSystemMenu(console, FALSE), SC_CLOSE, MF_BYCOMMAND);
            if (state == (UINT)-1 || (state & (MF_GRAYED | MF_DISABLED)) ||
                !PostMessageW(console, WM_SYSCOMMAND, SC_CLOSE, 0)) return 0;
        } else if (!PostMessageW(root, WM_CLOSE, 0, 0)) return 0;
        if (!test_completed(child) || !test_completed(process)) return 0;
        fprintf(receipt, "%s{\"source\":\"%s\",\"presenter\":\"%s\",\"close\":\"%s\",\"exitCode\":0}",
            rows++ ? ",\n" : "\n", names[source], text ? "text" : "graphics",
            console && !borrowed ? "console" : "root");
        fflush(receipt);
    }
    return 1;
}

static int interactive(test_desktop *host, const wchar_t *product, const wchar_t *output)
{
    wchar_t line[8192], returned[4096], usable[4096];
    HANDLE shell, child, input = INVALID_HANDLE_VALUE;
    HWND console, root;
    int result = 0;
    shell = test_start(host, L"cmd.exe /d /q /k", output, CREATE_NEW_CONSOLE, SW_HIDE);
    if (!shell || !test_attach(GetProcessId(shell), 4000)) goto cleanup;
    console = test_wait_window(host, L"ConsoleWindowClass", NULL, 0, 5000);
    input = test_console_device(L"CONIN$");
    if (!console || input == INVALID_HANDLE_VALUE) goto cleanup;
    swprintf(returned, 4096, L"%ls/cmd-returned.txt", output);
    swprintf(usable, 4096, L"%ls/cmd-usable.txt", output);
    DeleteFileW(returned);
    DeleteFileW(usable);
    swprintf(line, 8192, L"\"%ls\" & echo RETURNED>\"%ls\"", product, returned);
    if (!test_line(input, line)) goto cleanup;
    root = test_wait_window(host, L"MySMBWindow", NULL, 0, 8000);
    if (!root || test_wait_window(host, L"ConsoleWindowClass", L"MySMB", 0, 8000) != console ||
        test_count(host, L"ConsoleWindowClass") != 1 ||
        test_file(returned, 0)) goto cleanup;
    child = test_child(host, root);
    if (!child || !test_key(input, VK_TAB, 15, 0, 1) || !test_wait_visibility(root, 1, 4000)) goto cleanup;
    if (!PostMessageW(root, WM_ACTIVATEAPP, TRUE, 0) || !PostMessageW(root, WM_SETFOCUS, 0, 0) ||
        !PostMessageW(root, WM_KEYUP, VK_TAB, 0) || !PostMessageW(root, WM_KEYDOWN, VK_TAB, 0) ||
        !test_wait_visibility(root, 0, 4000)) goto cleanup;
    Sleep(100);
    if (test_file(returned, 0) || !test_key(input, VK_TAB, 15, 0, 0) ||
        !test_key(input, VK_ESCAPE, 1, 0, 1) || !test_completed(child) || !test_file(returned, 4000)) goto cleanup;
    swprintf(line, 8192, L"echo USABLE>\"%ls\"", usable);
    if (!test_line(input, line) || !test_file(usable, 4000) || !test_line(input, L"exit") || !test_completed(shell)) goto cleanup;
    route("interactive-CMD/CONIN-Tab/window-Tab/CONIN-Escape/wait/prompt");
    result = 1;
cleanup:
    if (input != INVALID_HANDLE_VALUE) CloseHandle(input);
    FreeConsole();
    return result;
}

int wmain(int argc, wchar_t **argv)
{
    const wchar_t *output = test_arg(argc, argv, L"--output");
    const wchar_t *product = test_arg(argc, argv, L"--product");
    const wchar_t *policy = test_arg(argc, argv, L"--policy");
    const wchar_t *device = test_arg(argc, argv, L"--devices");
    const wchar_t *parent = test_arg(argc, argv, L"--parent");
    const wchar_t *transition = test_arg(argc, argv, L"--switch");
    int devices_only = test_has_arg(argc, argv, L"--devices-only");
    test_desktop host;
    HDESK original;
    wchar_t progress[4096], success[4096], rows_path[4096];
    FILE *source;
    int character;
    int passed;
    if (!test_output_path(output) || (devices_only ? !device || product || policy || parent || transition : !product || !policy))
        return 64;
    if (!test_open(&host, L"mygames-startup")) return 65;
    original = GetThreadDesktop(GetCurrentThreadId());
    if (!SetThreadDesktop(host.desktop)) { test_close(&host); return 66; }
    swprintf(progress, 4096, L"%ls/startup-close-progress.json", output);
    swprintf(success, 4096, L"%ls/startup-close.json", output);
    swprintf(rows_path, 4096, L"%ls/startup-close-rows.tmp", output);
    DeleteFileW(success);
    receipt = _wfopen(rows_path, L"w");
    if (!receipt) { SetThreadDesktop(original); test_close(&host); return 66; }
    fputc('[', receipt);
    passed = !device || devices(&host, device, output);
    if (passed && !devices_only) {
        int lifecycle = parent_routes(&host, parent, transition, output);
        int launch = startups(&host, product, policy, output, parent != NULL);
        passed = interactive(&host, product, output) && launch && lifecycle;
    }
    fputs("\n]\n", receipt);
    fclose(receipt);
    source = _wfopen(rows_path, L"r");
    receipt = _wfopen(progress, L"w");
    if (!source || !receipt) passed = 0;
    else {
        fputs("{\"completedRoutes\":", receipt);
        while ((character = fgetc(source)) != EOF) fputc(character, receipt);
        fputs("}\n", receipt);
    }
    if (source) fclose(source);
    if (receipt) fclose(receipt);
    if (passed && !CopyFileW(rows_path, success, FALSE)) passed = 0;
    DeleteFileW(rows_path);
    SetThreadDesktop(original);
    test_close(&host);
    if (!passed) fprintf(stderr, "Private desktop probe failed after %u complete routes (Win32 %lu)\n",
        rows, (unsigned long)GetLastError());
    return passed ? 0 : 1;
}
