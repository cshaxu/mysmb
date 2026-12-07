#include "private_desktop.h"
#include <wchar.h>

typedef UINT (WINAPI *window_dpi_fn)(HWND);
typedef BOOL (WINAPI *adjust_dpi_fn)(LPRECT, DWORD, BOOL, DWORD, UINT);
typedef BOOL (WINAPI *dpi_context_fn)(DPI_AWARENESS_CONTEXT);

static int read_content(HANDLE output, SHORT *width, SHORT *height, int *classic)
{
    CONSOLE_SCREEN_BUFFER_INFO info;
    CHAR_INFO cells[80 * 25];
    SMALL_RECT window;
    COORD size, origin = { 0, 0 };
    wchar_t kind[80];
    HWND console = GetConsoleWindow();
    int i;
    if (!GetConsoleScreenBufferInfo(output, &info)) return 0;
    *classic = GetClassNameW(console, kind, 80) && !wcscmp(kind, L"ConsoleWindowClass") &&
        (GetWindowLongW(console, GWL_STYLE) & WS_CAPTION) == WS_CAPTION && GetParent(console) != HWND_MESSAGE;
    if (*classic && (info.dwSize.X != 80 || info.dwSize.Y != 25)) return 0;
    window = info.srWindow;
    size.X = (SHORT)(window.Right - window.Left + 1);
    size.Y = (SHORT)(window.Bottom - window.Top + 1);
    if (size.X > 80) size.X = 80;
    if (size.Y > 25) size.Y = 25;
    if (size.X <= 0 || size.Y <= 0) return 0;
    window.Right = (SHORT)(window.Left + size.X - 1);
    window.Bottom = (SHORT)(window.Top + size.Y - 1);
    if (!ReadConsoleOutputW(output, cells, size, origin, &window)) return 0;
    *width = size.X;
    *height = size.Y;
    for (i = 0; i < size.X * size.Y; i++)
        if (cells[i].Char.UnicodeChar && cells[i].Char.UnicodeChar != L' ') return 1;
    return 0;
}

static int stable_view(HWND hwnd, UINT *dpi, SIZE *actual, SIZE *work, SIZE *requested)
{
    MONITORINFO monitor;
    RECT inner, margins = { 0, 0, 0, 0 };
    int x, y, size;
    DWORD style, extended;
    HMODULE user32 = GetModuleHandleW(L"user32.dll");
    window_dpi_fn window_dpi = (window_dpi_fn)(void *)GetProcAddress(user32, "GetDpiForWindow");
    adjust_dpi_fn adjust_dpi = (adjust_dpi_fn)(void *)GetProcAddress(user32, "AdjustWindowRectExForDpi");
    monitor.cbSize = sizeof(monitor);
    if (!window_dpi || !adjust_dpi) return 0;
    *dpi = window_dpi(hwnd);
    if (!*dpi || !GetClientRect(hwnd, &inner) || !GetMonitorInfoW(MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST), &monitor))
        return 0;
    style = (DWORD)GetWindowLongW(hwnd, GWL_STYLE);
    extended = (DWORD)GetWindowLongW(hwnd, GWL_EXSTYLE);
    if (!adjust_dpi(&margins, style, FALSE, extended, *dpi)) return 0;
    work->cx = monitor.rcWork.right - monitor.rcWork.left;
    work->cy = monitor.rcWork.bottom - monitor.rcWork.top;
    x = (work->cx - margins.right + margins.left) / 16;
    y = (work->cy - margins.bottom + margins.top) / 15;
    size = (int)(32 * *dpi + 48) / 96;
    requested->cx = size * 16;
    requested->cy = size * 15;
    if (x < size) size = x;
    if (y < size) size = y;
    if (size < 1) size = 1;
    actual->cx = size * 16;
    actual->cy = size * 15;
    return inner.right == actual->cx && inner.bottom == actual->cy;
}

static int exercise(test_desktop *host, const wchar_t *product, const wchar_t *output, int pending, FILE *receipt)
{
    wchar_t line[8192];
    HANDLE process, input = INVALID_HANDLE_VALUE, console = INVALID_HANDLE_VALUE;
    HWND hwnd;
    DWORD pid;
    UINT dpi;
    SIZE actual, work, wanted;
    int cycle, result = 0;
    swprintf(line, 8192, L"\"%ls\"", product);
    /* A detached child can still attach to its parent's existing Console. */
    FreeConsole();
    process = test_start(host, line, output, DETACHED_PROCESS, SW_SHOWNORMAL);
    if (!process) goto cleanup;
    pid = GetProcessId(process);
    hwnd = test_wait_window(host, L"MySMBWindow", NULL, pid, 12000);
    if (!hwnd || !test_wait_visibility(hwnd, 1, 12000) || !test_message(hwnd, WM_NULL, 0)) {
        fputs("Graphics window did not become responsive\n", stderr);
        goto cleanup;
    }
    if (!stable_view(hwnd, &dpi, &actual, &work, &wanted)) {
        fputs("Unexpected initial DPI-adjusted client dimensions\n", stderr);
        goto cleanup;
    }
    fprintf(receipt, "{\"route\":\"startup\",\"dpi\":%u,\"client\":[%ld,%ld],\"workArea\":[%ld,%ld],"
        "\"requestedClient\":[%ld,%ld]}", dpi, (long)actual.cx, (long)actual.cy, (long)work.cx, (long)work.cy,
        (long)wanted.cx, (long)wanted.cy);
    if (pending) {
        if (!test_message(hwnd, WM_SETFOCUS, 0) || !test_message(hwnd, WM_KEYDOWN, VK_TAB)) goto cleanup;
        Sleep(50);
        if (!test_message(hwnd, WM_NULL, 0) || !test_message(hwnd, WM_CLOSE, 0) || !test_completed(process)) goto cleanup;
        fputs(",\n{\"route\":\"pending-transfer/root-close\",\"exitCode\":0}", receipt);
        result = 1;
        goto cleanup;
    }
    for (cycle = 0; cycle < 3; cycle++) {
        DWORD start;
        RECT rect;
        SHORT width, height;
        int classic, drawn;
        if (!test_message(hwnd, WM_SETFOCUS, 0) || !test_message(hwnd, WM_KEYDOWN, VK_TAB)) goto cleanup;
        if (!test_wait_visibility(hwnd, 0, 8000)) {
            fprintf(stderr, "Cycle %d: window did not enter text mode\n", cycle);
            goto cleanup;
        }
        if (!test_attach(pid, 4000)) {
            fprintf(stderr, "Cycle %d: cannot attach to the product Console\n", cycle);
            goto cleanup;
        }
        input = test_console_device(L"CONIN$");
        console = test_console_device(L"CONOUT$");
        if (input == INVALID_HANDLE_VALUE || console == INVALID_HANDLE_VALUE) {
            fprintf(stderr, "Cycle %d: cannot open Console devices\n", cycle);
            goto cleanup;
        }
        Sleep(150);
        if (!test_message(hwnd, WM_NULL, 0) || IsWindowVisible(hwnd)) goto cleanup;
        start = GetTickCount();
        do {
            drawn = read_content(console, &width, &height, &classic);
            if (drawn) break;
            Sleep(30);
        } while (GetTickCount() - start < 3000);
        if (!drawn || !test_key(input, VK_TAB, 15, 0, 0)) {
            fprintf(stderr, "Cycle %d: no text content or Tab release\n", cycle);
            goto cleanup;
        }
        fprintf(receipt, ",\n{\"route\":\"%s\",\"visibleCells\":%d,\"viewport\":[%d,%d]}",
            classic ? "classic" : "native-Terminal", width * height, width, height);
        if (cycle == 2) {
            if (!test_key(input, VK_ESCAPE, 1, 0, 1) || !test_completed(process)) goto cleanup;
        } else if (!test_key(input, VK_TAB, 15, 0, 1) || !test_wait_visibility(hwnd, 1, 8000) ||
            !test_message(hwnd, WM_KEYUP, VK_TAB) || !test_message(hwnd, WM_NULL, 0) ||
            !GetClientRect(hwnd, &rect) || rect.right != actual.cx || rect.bottom != actual.cy) goto cleanup;
        fprintf(receipt, ",\n{\"route\":\"%s\",\"cycle\":%d}",
            cycle == 2 ? "owned-text-Escape" : "owned-text-input-return", cycle);
        CloseHandle(input);
        CloseHandle(console);
        input = console = INVALID_HANDLE_VALUE;
        FreeConsole();
    }
    result = 1;
cleanup:
    if (input != INVALID_HANDLE_VALUE) CloseHandle(input);
    if (console != INVALID_HANDLE_VALUE) CloseHandle(console);
    FreeConsole();
    return result;
}

int wmain(int argc, wchar_t **argv)
{
    test_desktop host;
    HDESK original;
    FILE *receipt;
    int ok;
    dpi_context_fn dpi_context = (dpi_context_fn)(void *)GetProcAddress(
        GetModuleHandleW(L"user32.dll"), "SetProcessDpiAwarenessContext");
    const wchar_t *product = test_arg(argc, argv, L"--product");
    const wchar_t *output = test_arg(argc, argv, L"--output");
    if (!product || !test_output_path(output)) return 64;
    if (!dpi_context || !dpi_context(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2)) return 65;
    if (!test_open(&host, L"mysmb-owned")) return 65;
    original = GetThreadDesktop(GetCurrentThreadId());
    if (!SetThreadDesktop(host.desktop)) { test_close(&host); return 66; }
    receipt = test_output(output, L"owned-console.json", L"w");
    if (!receipt) { SetThreadDesktop(original); test_close(&host); return 66; }
    setvbuf(receipt, NULL, _IONBF, 0);
    fputs("[\n", receipt);
    ok = exercise(&host, product, output, test_has_arg(argc, argv, L"--pending-exit"), receipt);
    fputs("\n]\n", receipt);
    fclose(receipt);
    SetThreadDesktop(original);
    test_close(&host);
    if (!ok) fprintf(stderr, "Owned Console or DPI route failed (%lu)\n", (unsigned long)GetLastError());
    return ok ? 0 : 1;
}
