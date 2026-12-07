#ifndef MYGAMES_TEST_PRIVATE_DESKTOP_H
#define MYGAMES_TEST_PRIVATE_DESKTOP_H

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdio.h>

typedef struct test_desktop {
    HDESK desktop;
    wchar_t name[80];
    HANDLE processes[48];
    unsigned count;
} test_desktop;

typedef struct test_window {
    const wchar_t *kind;
    const wchar_t *title;
    DWORD pid;
    HWND hwnd;
    unsigned count;
} test_window;

int test_open(test_desktop *host, const wchar_t *prefix);
void test_close(test_desktop *host);
HANDLE test_start(test_desktop *host, const wchar_t *command, const wchar_t *output, DWORD flags, WORD show);
HANDLE test_child(test_desktop *host, HWND hwnd);
int test_completed(HANDLE process);
HWND test_find(test_desktop *host, const wchar_t *kind, const wchar_t *title, DWORD pid);
unsigned test_count(test_desktop *host, const wchar_t *kind);
HWND test_wait_window(test_desktop *host, const wchar_t *kind, const wchar_t *title, DWORD pid, DWORD timeout);
int test_wait_visibility(HWND hwnd, int visible, DWORD timeout);
int test_message(HWND hwnd, UINT message, WPARAM key);
HANDLE test_console_device(const wchar_t *name);
int test_attach(DWORD pid, DWORD timeout);
int test_key(HANDLE input, WORD vk, WORD scan, wchar_t value, int down);
int test_line(HANDLE input, const wchar_t *text);
int test_file(const wchar_t *file, DWORD timeout);
int test_status_zero(const wchar_t *file);
FILE *test_output(const wchar_t *directory, const wchar_t *name, const wchar_t *mode);
const wchar_t *test_arg(int argc, wchar_t **argv, const wchar_t *name);
int test_has_arg(int argc, wchar_t **argv, const wchar_t *name);
int test_output_path(const wchar_t *directory);

#endif
