#include "private_desktop.h"
#include <stdint.h>
#include <stdlib.h>
#include <wchar.h>

typedef struct view {
    RECT area;
    DWORD hash;
} view;

static int capture(HWND hwnd, const wchar_t *output, const wchar_t *name, view *shot)
{
    BITMAPINFO info;
    BITMAPFILEHEADER header;
    HDC dc = NULL, memory = NULL;
    HBITMAP bitmap = NULL;
    HGDIOBJ before = NULL;
    DWORD *pixels = NULL;
    DWORD colors[5], bytes, hash = 2166136261U;
    unsigned distinct = 0, i, j;
    FILE *file;
    int ok = 0;
    if (!GetClientRect(hwnd, &shot->area) || shot->area.right <= 0 || shot->area.bottom <= 0 ||
        shot->area.right > 8192 || shot->area.bottom > 8192) return 0;
    bytes = (DWORD)(shot->area.right * shot->area.bottom * 4);
    dc = GetDC(hwnd);
    if (!dc) goto cleanup;
    memory = CreateCompatibleDC(dc);
    if (!memory) goto cleanup;
    ZeroMemory(&info, sizeof(info));
    info.bmiHeader.biSize = sizeof(info.bmiHeader);
    info.bmiHeader.biWidth = shot->area.right;
    info.bmiHeader.biHeight = -shot->area.bottom;
    info.bmiHeader.biPlanes = 1;
    info.bmiHeader.biBitCount = 32;
    bitmap = CreateDIBSection(dc, &info, DIB_RGB_COLORS, (void **)&pixels, NULL, 0);
    if (!bitmap || !pixels) goto cleanup;
    before = SelectObject(memory, bitmap);
    if (!before || !PrintWindow(hwnd, memory, PW_CLIENTONLY)) goto cleanup;
    for (i = 0; i < bytes / 4; i++) {
        hash = (hash ^ pixels[i]) * 16777619U;
        if (distinct == 5) continue;
        for (j = 0; j < distinct && colors[j] != pixels[i]; j++) {}
        if (j == distinct) colors[distinct++] = pixels[i];
    }
    shot->hash = hash;
    if (distinct < 5) goto cleanup;
    file = test_output(output, name, L"wb");
    if (!file) goto cleanup;
    ZeroMemory(&header, sizeof(header));
    header.bfType = 0x4d42;
    header.bfOffBits = sizeof(header) + sizeof(info.bmiHeader);
    header.bfSize = header.bfOffBits + bytes;
    ok = fwrite(&header, sizeof(header), 1, file) == 1 &&
         fwrite(&info.bmiHeader, sizeof(info.bmiHeader), 1, file) == 1 &&
         fwrite(pixels, 1, bytes, file) == bytes;
    fclose(file);
cleanup:
    if (before) SelectObject(memory, before);
    if (bitmap) DeleteObject(bitmap);
    if (memory) DeleteDC(memory);
    if (dc) ReleaseDC(hwnd, dc);
    return ok;
}

static int text_state(const wchar_t *directory, const wchar_t *name, int expert, DWORD milliseconds)
{
    CONSOLE_SCREEN_BUFFER_INFO info;
    wchar_t output[2048];
    DWORD start = GetTickCount();
    do {
        HANDLE active = test_console_device(L"CONOUT$");
        unsigned used = 0;
        if (active != INVALID_HANDLE_VALUE && GetConsoleScreenBufferInfo(active, &info)) {
            SHORT row;
            SHORT width = info.dwSize.X - info.srWindow.Left;
            if (width > 80) width = 80;
            for (row = 0; width > 0 && row < 25 && info.srWindow.Top + row < info.dwSize.Y; row++) {
                DWORD read;
                COORD origin;
                origin.X = info.srWindow.Left;
                origin.Y = (SHORT)(info.srWindow.Top + row);
                if (ReadConsoleOutputCharacterW(active, output + used, width, origin, &read)) {
                    used += read;
                    output[used++] = L'\n';
                }
            }
        }
        if (active != INVALID_HANDLE_VALUE) CloseHandle(active);
        output[used] = L'\0';
        if ((expert && (wcsstr(output, L"30x16") || wcsstr(output, L"099"))) ||
            (!expert && (wcsstr(output, L"MINE") || (wcsstr(output, L"Game") &&
             wcsstr(output, L"Help") && wcsstr(output, L"010") && wcsstr(output, L"[\x263a]"))))) {
            if (name) {
                FILE *file = test_output(directory, name, L"w, ccs=UTF-8");
                if (!file) return 0;
                fputws(output, file);
                fclose(file);
            }
            return 1;
        }
        Sleep(25);
    } while (GetTickCount() - start < milliseconds);
    return 0;
}

static int send_key(HANDLE input, WORD key)
{
    return test_key(input, key, 0, (wchar_t)key, 1) && test_key(input, key, 0, (wchar_t)key, 0);
}

static int show_text(HWND hwnd, DWORD pid, HANDLE *input)
{
    if (!PostMessageW(hwnd, WM_KEYDOWN, VK_TAB, 0) || !PostMessageW(hwnd, WM_KEYUP, VK_TAB, 0) ||
        !test_wait_visibility(hwnd, 0, 10000) || !test_attach(pid, 10000)) return 0;
    *input = test_console_device(L"CONIN$");
    return *input != INVALID_HANDLE_VALUE && test_key(*input, VK_TAB, 0, L'\t', 0);
}

static int mine_route(test_desktop *host, const wchar_t *product, const wchar_t *output, unsigned route)
{
    wchar_t command[8192];
    HANDLE process, child, input = INVALID_HANDLE_VALUE;
    HWND hwnd, attached;
    DWORD pid;
    view before, after;
    RECT current;
    int ok = 0, borrowed = route == 2;
    FreeConsole();
    if (borrowed) swprintf(command, 8192, L"cmd.exe /d /c \"\"%ls\"\"", product);
    else swprintf(command, 8192, L"\"%ls\"", product);
    process = test_start(host, command, output, borrowed ? CREATE_NEW_CONSOLE : route == 0 ? DETACHED_PROCESS : 0,
        SW_SHOWNORMAL);
    if (!process) goto cleanup;
    hwnd = test_wait_window(host, L"MyGamesMine", NULL, 0, 10000);
    if (!hwnd || !test_message(hwnd, WM_NULL, 0)) goto cleanup;
    GetWindowThreadProcessId(hwnd, &pid);
    child = test_child(host, hwnd);
    if (!child) goto cleanup;
    if (borrowed) {
        if (!test_wait_visibility(hwnd, 0, 10000) || !test_attach(pid, 10000)) goto cleanup;
        input = test_console_device(L"CONIN$");
        if (input == INVALID_HANDLE_VALUE || !test_key(input, VK_TAB, 0, L'\t', 0)) goto cleanup;
    } else {
        LPARAM cell;
        if (!test_wait_visibility(hwnd, 1, 10000)) goto cleanup;
        Sleep(300);
        if (!capture(hwnd, output, L"window.bmp", &before)) goto cleanup;
        cell = MAKELPARAM(20 * before.area.right / 168, 64 * before.area.bottom / 220);
        PostMessageW(hwnd, WM_LBUTTONDOWN, MK_LBUTTON, cell);
        PostMessageW(hwnd, WM_LBUTTONUP, 0, cell);
        Sleep(250);
        if (!capture(hwnd, output, L"revealed.bmp", &after) || after.hash == before.hash ||
            !show_text(hwnd, pid, &input)) goto cleanup;
    }
    if (!text_state(output, NULL, 0, 10000)) goto cleanup;
    attached = GetConsoleWindow();
    if (!send_key(input, VK_TAB)) goto cleanup;
    CloseHandle(input);
    input = INVALID_HANDLE_VALUE;
    FreeConsole();
    if (!test_wait_visibility(hwnd, 1, 10000)) goto cleanup;
    Sleep(300);
    if (!borrowed) {
        if (!GetClientRect(hwnd, &current) || current.right != before.area.right || current.bottom != before.area.bottom ||
            AttachConsole(pid)) goto cleanup;
    } else {
        if (!AttachConsole(pid) || GetConsoleWindow() != attached) goto cleanup;
        FreeConsole();
    }
    if (!show_text(hwnd, pid, &input) || !text_state(output, NULL, 0, 10000) || !send_key(input, '3') ||
        !text_state(output, borrowed ? L"borrowed.txt" : L"owned.txt", 1, 10000) || !send_key(input, VK_TAB)) goto cleanup;
    if (!test_wait_visibility(hwnd, 1, 10000)) goto cleanup;
    Sleep(200);
    if (!capture(hwnd, output, borrowed ? L"borrowed-return.bmp" : L"owned-return.bmp", &after)) goto cleanup;
    CloseHandle(input);
    input = INVALID_HANDLE_VALUE;
    FreeConsole();
    if (!show_text(hwnd, pid, &input) || !text_state(output, L"console-last.txt", 1, 10000) ||
        !send_key(input, 'Q')) goto cleanup;
    ok = test_completed(child) && test_completed(process);
cleanup:
    if (input != INVALID_HANDLE_VALUE) CloseHandle(input);
    FreeConsole();
    return ok;
}

int wmain(int argc, wchar_t **argv)
{
    const wchar_t *product = test_arg(argc, argv, L"--product");
    const wchar_t *output = test_arg(argc, argv, L"--output");
    const char *names[] = { "detached", "owned", "borrowed" };
    test_desktop host;
    HDESK original;
    FILE *receipt;
    unsigned route;
    if (!product || !test_output_path(output)) return 64;
    if (!test_open(&host, L"mine-probe")) return 65;
    original = GetThreadDesktop(GetCurrentThreadId());
    if (!SetThreadDesktop(host.desktop)) { test_close(&host); return 66; }
    SetProcessDPIAware();
    receipt = test_output(output, L"result.json", L"w");
    if (!receipt) {
        SetThreadDesktop(original);
        test_close(&host);
        return 67;
    }
    fputs("[\n", receipt);
    for (route = 0; route < 3; route++) {
        if (!mine_route(&host, product, output, route)) break;
        fprintf(receipt, "%s{\"route\":\"%s\",\"launch\":true,\"text\":true,\"level\":true,\"retainedTab\":true,"
            "\"stableGeometry\":true,\"consoleOwnership\":true,\"exitCode\":0}", route ? ",\n" : "", names[route]);
        puts(names[route]);
    }
    fputs("\n]\n", receipt);
    fclose(receipt);
    SetThreadDesktop(original);
    test_close(&host);
    if (route < 3) fprintf(stderr, "Mine private desktop route %s failed (%lu)\n", names[route],
        (unsigned long)GetLastError());
    return route == 3 ? 0 : 1;
}
