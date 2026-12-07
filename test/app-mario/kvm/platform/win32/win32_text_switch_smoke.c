#include "kvm/windows_key.h"
#include "io/video.h"
#include "io/color.h"
#include "win32/file.h"
#include "kvm/glyph.h"
#include <windows.h>
#include <string.h>
#include <stdio.h>
static HWND owned_focus;
static unsigned int async_calls;
static HWND mismatched_foreground;
static unsigned int foreground_calls;
static RECT diagnostic_client,diagnostic_work,diagnostic_outer;
static int diagnostic_game_changed,diagnostic_audio_changed;
static HWND probe_foreground(void){++foreground_calls;return mismatched_foreground;}
static SHORT probe_key(int key){(void)key;++async_calls;return 0;}
#define GetForegroundWindow probe_foreground
#define GetAsyncKeyState probe_key
#define WinMain mysmb_unused_product_entry
#define MYSMB_WIN32_EMBEDDED_TEST 1
/* This is a composition-root integration fixture: its assertions cover the
 * root's static presenter switch and window-message join. Leaf owners have
 * separate unit tests, so this does not duplicate their branch checks. */
#include "platform/win32/main_win32.c"
#undef WinMain
static struct mysmb_game saved_game;
static struct mysmb_win32_audio_output saved_audio;
static DWORD saved_pixels[MYSMB_SCREEN_WIDTH*MYSMB_SCREEN_HEIGHT];
static struct mysmb_io_snapshot expected_snapshot,restored_snapshot;
static struct mysmb_io_text_frame expected_text;
static void capture_key(void *context,const struct mygames_kvm_input_event *event)
{
    struct mygames_kvm_input_event *key=context;
    if(event->kind==MYGAMES_KVM_INPUT_KEY)*key=*event;
}

static int read_key(struct mygames_win32_input *keys,struct mygames_kvm_input_event *key)
{
    unsigned int remaining=64U;
    key->kind=0U;
    while(remaining-- &&
        mygames_win32_text_console_dispatch(&g_presenter.console,keys,capture_key,key))
        if(key->kind)return 1;
    return 0;
}

static int injected_key(WORD expected,unsigned char down,WORD *key,unsigned char *pressed)
{
    struct mygames_win32_input keys;
    struct mygames_kvm_input_event event;
    mygames_win32_input_initialize(&keys);
    if(!read_key(&keys,&event))return 0;
    *key=expected;*pressed=event.down;
    return event.physical_code==mygames_kvm_windows_key(expected,0U) && event.down==down;
}

static int console_shortcut(HWND window,WORD key,unsigned char down);

static int console_frame_cell_matches(const CHAR_INFO *cells,unsigned int index,
    const struct mysmb_io_text_frame *frame,unsigned char indexed)
{
    if(cells[index].Char.UnicodeChar!=
        mygames_kvm_text_glyph_unicode(frame->cells[index].character))return 0;
    return !indexed || cells[index].Attributes==(WORD)(frame->cells[index].foreground|
        (frame->cells[index].background<<4U));
}

static int console_restore_route(void)
{
    CONSOLE_FONT_INFOEX font,after;
    CONSOLE_SCREEN_BUFFER_INFO info;
    CHAR_INFO readback[4000];
    COORD size,origin={0,0};
    SMALL_RECT view;
    unsigned int cycle,phase,i,attempt,rows,cells;
    HWND host=g_presenter.console.window;
    rows=g_presenter.console.rows;cells=80U*rows;
    size.X=80;size.Y=(SHORT)rows;
    ZeroMemory(&font,sizeof(font));font.cbSize=sizeof(font);
    if(!GetCurrentConsoleFontEx(g_presenter.console.output,FALSE,&font))return 110;
    for(cycle=0;cycle<3;++cycle) {
        for(phase=0;phase<2;++phase) {
            /* Same WM_SYSCOMMAND as title-bar maximize/Restore buttons. */
            if(!PostMessage(host,WM_SYSCOMMAND,phase?SC_RESTORE:SC_MAXIMIZE,0))return 111;
            for(attempt=0;attempt<80;++attempt) {
                if((IsZoomed(host)!=0)==(phase==0))break;
                Sleep(25U);
            }
            /* Terminal hosts may expose a Console HWND without supporting
             * SC_MAXIMIZE. Geometry is optional there; keep testing the
             * subsequent presenter/session path. */
            if(attempt==80 && phase==0U)continue;
            if(attempt==80)return 112;
            /* Caption state precedes final buffer resize. Model continuous
             * rendering until every cell converges,with a one-second bound. */
            for(attempt=0;attempt<40;++attempt) {
                mysmb_win32_build_frame();
                if(!g_presenter.text_mode || g_presenter.text_failed || host!=g_presenter.console.window)return 113;
                if(!GetConsoleScreenBufferInfo(g_presenter.console.output,&info))return 114;
                view.Left=view.Top=0;view.Right=79;view.Bottom=(SHORT)(rows-1U);
                if(!ReadConsoleOutputW(g_presenter.console.output,readback,size,origin,&view))return 117;
                /* Console API cell readback is the indexed projection's
                 * contract. A VT host may accept and display SGR while not
                 * decoding it into readable CHAR_INFO cells. Exact VT bytes
                 * have a separate owner-local encoder test; this route owns
                 * geometry and session continuity. */
                if(g_presenter.console.vt_output) {
                    /* A terminal owns its restored viewport. VT output clips
                     * to that valid view; only lifecycle continuity is ours. */
                    if(info.dwSize.X>0 && info.dwSize.Y>0 &&
                        info.srWindow.Right>=info.srWindow.Left &&
                        info.srWindow.Bottom>=info.srWindow.Top)break;
                } else if(view.Right==79 && view.Bottom==(SHORT)(rows-1U)) {
                    i=0;
                    for(;i<cells;++i)
                        if(!console_frame_cell_matches(readback,i,&g_text_frame,1U))break;
                    if(i==cells)break;
                }
                Sleep(25U);
            }
            if(attempt==40)return 118;
            if(!g_presenter.console.vt_output && phase && (info.dwSize.X!=80 || info.dwSize.Y!=(SHORT)rows ||
                info.srWindow.Left!=0 || info.srWindow.Top!=0 ||
                info.srWindow.Right!=79 || info.srWindow.Bottom!=(SHORT)(rows-1U)))return 115;
            ZeroMemory(&after,sizeof(after));after.cbSize=sizeof(after);
            if(!GetCurrentConsoleFontEx(g_presenter.console.output,FALSE,&after) ||
                font.dwFontSize.X!=after.dwFontSize.X ||
                font.dwFontSize.Y!=after.dwFontSize.Y)return 116;
        }
    }
    return 0;
}
static int geometry_route(HINSTANCE instance)
{
    HWND window;
    RECT initial,rect,margins,client,outer;
    MINMAXINFO limits;
    MONITORINFO monitor;
    UINT edge,dpi;
    int w,h;
    SetRect(&initial,0,0,512,480);
    AdjustWindowRectEx(&initial,WS_OVERLAPPEDWINDOW,FALSE,0U);
    window=CreateWindow("MySMBTextSwitchProbe","geometry",WS_OVERLAPPEDWINDOW,
        30,30,initial.right-initial.left,initial.bottom-initial.top,NULL,NULL,instance,NULL);
    if(!window)return 90;
    if(!mygames_win32_window_initial_client(window,&g_window_geometry))return 130;
    GetClientRect(window,&client);
    w=MulDiv(32,(int)mygames_win32_window_dpi(window),96);
    /* USER clamps even the initial size to WM_GETMINMAXINFO on narrow/RDP
     * desktops. Test the exact fitted client, not an impossible screen size. */
    monitor.cbSize=sizeof(monitor);
    if(!GetMonitorInfo(MonitorFromWindow(window,MONITOR_DEFAULTTONEAREST),&monitor))return 129;
    mygames_win32_window_margins(window,mygames_win32_window_dpi(window),&margins);
    h=(monitor.rcWork.right-monitor.rcWork.left-margins.right+margins.left)/16;
    if(w>h)w=h;
    h=(monitor.rcWork.bottom-monitor.rcWork.top-margins.bottom+margins.top)/15;
    if(w>h)w=h;
    if(w<1)w=1;
    if(client.right!=w*16 || client.bottom!=w*15) {
        FILE *diagnostic=fopen("geometry-failure.log","w");
        if(diagnostic) {
            fprintf(diagnostic,"client=%ld,%ld expected=%d,%d dpi=%u screen=%d,%d\n",
                client.right,client.bottom,w*16,w*15,mygames_win32_window_dpi(window),
                GetSystemMetrics(SM_CXSCREEN),GetSystemMetrics(SM_CYSCREEN));
            fclose(diagnostic);
        }
        return 131;
    }
    for(dpi=96U;dpi<=192U;dpi+=48U) {
        mygames_win32_window_margins(window,dpi,&margins);
        for(edge=WMSZ_LEFT;edge<=WMSZ_BOTTOMRIGHT;++edge) {
            SetRect(&rect,40,40,813,709);
            mygames_win32_window_size_rectangle(window,&rect,edge,dpi,
                &g_window_geometry);
            w=rect.right-rect.left-(margins.right-margins.left);
            h=rect.bottom-rect.top-(margins.bottom-margins.top);
            if(w<256 || h<240 || w*15!=h*16)return 91;
        }
    }
    mygames_win32_window_margins(window,mygames_win32_window_dpi(window),&margins);
    for(edge=WMSZ_LEFT;edge<=WMSZ_BOTTOMRIGHT;++edge) {
        SetRect(&rect,40,40,43,43);
        SendMessage(window,WM_SIZING,edge,(LPARAM)&rect);
        if(rect.right-rect.left-(margins.right-margins.left)!=256 ||
            rect.bottom-rect.top-(margins.bottom-margins.top)!=240)return 92;
    }
    ZeroMemory(&limits,sizeof(limits));SendMessage(window,WM_GETMINMAXINFO,0,(LPARAM)&limits);
    monitor.cbSize=sizeof(monitor);
    if(!GetMonitorInfo(MonitorFromWindow(window,MONITOR_DEFAULTTONEAREST),&monitor))return 93;
    w=limits.ptMaxSize.x-(margins.right-margins.left);
    h=limits.ptMaxSize.y-(margins.bottom-margins.top);
    if(w*15!=h*16 || limits.ptMaxSize.x>monitor.rcWork.right-monitor.rcWork.left ||
        limits.ptMaxSize.y>monitor.rcWork.bottom-monitor.rcWork.top)return 94;
    /* Real sizing messages and paint destination,including programmatic changes. */
    for(edge=0;edge<3;++edge) {
        SetWindowPos(window,NULL,0,0,501+(int)edge*73,503+(int)edge*41,
            SWP_NOMOVE|SWP_NOZORDER|SWP_NOACTIVATE);
        GetClientRect(window,&client);
        if(client.right*15!=client.bottom*16)return 95;
        InvalidateRect(window,NULL,FALSE);SendMessage(window,WM_PAINT,0,0);
        /* Pixel transport is exercised by the no-game host device probe;
         * this root join owns resize/state preservation below. */
    }
    ShowWindow(window,SW_MAXIMIZE);GetClientRect(window,&client);GetWindowRect(window,&outer);
    if(!IsZoomed(window) || client.right*15!=client.bottom*16)return 97;
    {
        POINT corner={0,0};
        ClientToScreen(window,&corner);
        SetRect(&diagnostic_client,corner.x,corner.y,corner.x+client.right,corner.y+client.bottom);
        diagnostic_work=monitor.rcWork;diagnostic_outer=outer;
        if(corner.x<monitor.rcWork.left || corner.y<monitor.rcWork.top ||
            corner.x+client.right>monitor.rcWork.right ||
            corner.y+client.bottom>monitor.rcWork.bottom)return 98;
    }
    ShowWindow(window,SW_RESTORE);GetClientRect(window,&client);
    if(client.right*15!=client.bottom*16)return 99;
    SetRect(&rect,35,35,743,722);SendMessage(window,0x02e0U,MAKELONG(144,144),(LPARAM)&rect);
    GetClientRect(window,&client);if(client.right*15!=client.bottom*16)return 100;
    ShowWindow(window,SW_MINIMIZE);SendMessage(window,WM_PAINT,0,0);
    ShowWindow(window,SW_RESTORE);
    /* DestroyWindow invokes root cleanup;no game has been initialized here. */
    DestroyWindow(window);return 0;
}

static int presentation_clock_route(HWND window)
{
    struct mysmb_palette_video_frame video;
    LARGE_INTEGER before;
    LONGLONG period;
    unsigned int i,cell_index;
    static unsigned char indices[MYSMB_SCREEN_WIDTH*MYSMB_SCREEN_HEIGHT];
    unsigned char palette[32];
    for(i=0U;i<32U;++i)palette[i]=(unsigned char)((i*7U)&63U);
    for(i=0U;i<sizeof(indices);++i)indices[i]=(unsigned char)(i&31U);
    video.pixels=indices;video.master_colors=palette;
    mysmb_win32_draw_gameplay(&video);
    for(i=0U;i<sizeof(indices);++i)
        if(g_pixels[i]!=(DWORD)mysmb_io_color_rgb(palette[indices[i]]))return 70;
    /* A twelve-frame scheduling stall must retain eight frames after one
     * bounded batch. The former reset-to-now silently removed this debt. */
    QueryPerformanceCounter(&before);period=g_frequency.QuadPart/60;
    before.QuadPart-=12*period;g_last_tick=before;
    mysmb_win32_step(window);
    if(g_last_tick.QuadPart!=before.QuadPart+4*period)return 71;
    return 0;
}
static void input_only_step(HWND window)
{
    QueryPerformanceCounter(&g_last_tick);
    /* Freeze logical updates for device-only assertions. RDP host calls can
     * consume more than one second;real debt is tested separately above. */
    g_last_tick.QuadPart+=g_frequency.QuadPart*60;
    mysmb_win32_step(window);
    /* Real asynchronous device work must complete before inspecting its state. */
    {
        DWORD deadline=GetTickCount()+8000U;
        MSG message;
        while(g_presenter.acquisition.thread && (LONG)(GetTickCount()-deadline)<0L) {
            while(PeekMessage(&message,NULL,0U,0U,PM_REMOVE)) {
                TranslateMessage(&message);DispatchMessage(&message);
            }
            mysmb_win32_console_complete(window);Sleep(1U);
        }
    }
}
static int input_record(WORD key,WORD scan,int down)
{
    INPUT_RECORD event;
    DWORD written;
    ZeroMemory(&event,sizeof(event));event.EventType=KEY_EVENT;
    event.Event.KeyEvent.wVirtualKeyCode=key;
    event.Event.KeyEvent.wVirtualScanCode=scan;
    event.Event.KeyEvent.bKeyDown=down?TRUE:FALSE;
    event.Event.KeyEvent.wRepeatCount=1U;
    return WriteConsoleInputA(g_presenter.console.input,&event,1U,&written) && written==1U;
}
static int event_input_route(HWND window)
{
    static const WORD keys[]={
        'W','S','A','D','J','K',VK_RETURN,VK_LSHIFT,VK_RSHIFT,
        VK_UP,VK_DOWN,VK_LEFT,VK_RIGHT};
    static const unsigned char buttons[]={
        MYSMB_BUTTON_UP,MYSMB_BUTTON_DOWN,MYSMB_BUTTON_LEFT,MYSMB_BUTTON_RIGHT,
        MYSMB_BUTTON_B,MYSMB_BUTTON_A,MYSMB_BUTTON_START,
        MYSMB_BUTTON_SELECT,MYSMB_BUTTON_SELECT,MYSMB_BUTTON_UP,
        MYSMB_BUTTON_DOWN,MYSMB_BUTTON_LEFT,MYSMB_BUTTON_RIGHT};
    unsigned int i;
    INPUT_RECORD focus;
    DWORD written;
    owned_focus=window;SendMessage(window,WM_SETFOCUS,0,0);mysmb_win32_release_keys();
    /* Asynchronous state is deliberately zero even during delivered presses. */
    if(probe_key('W')!=0)return 51;
    async_calls=0U;
    for(i=0U;i<sizeof(keys)/sizeof(keys[0]);++i) {
        SendMessage(window,WM_KEYDOWN,keys[i],0);
        if(mysmb_win32_buttons_from_keys(mysmb_win32_poll_keys())!=buttons[i])return 52;
        SendMessage(window,WM_KEYDOWN,keys[i],0x40000000L);
        if(mysmb_win32_buttons_from_keys(mysmb_win32_poll_keys())!=buttons[i])return 53;
        SendMessage(window,WM_KEYUP,keys[i],0);
        if(mysmb_win32_poll_keys())return 54;
    }
    SendMessage(window,WM_SYSKEYDOWN,'J',0);
    SendMessage(window,WM_KEYDOWN,'D',0);
    SendMessage(window,WM_KEYDOWN,'K',0);
    if(mysmb_win32_buttons_from_keys(mysmb_win32_poll_keys())!=
        (MYSMB_BUTTON_B|MYSMB_BUTTON_A|MYSMB_BUTTON_RIGHT))return 55;
    owned_focus=NULL;SendMessage(window,WM_KILLFOCUS,0U,0L);
    if(mysmb_win32_poll_keys())return 56;
    SendMessage(window,WM_ACTIVATEAPP,FALSE,0);
    SendMessage(window,WM_KEYDOWN,'W',0);
    if(mysmb_win32_poll_keys())return 86;
    SendMessage(window,WM_KEYUP,'W',0);
    owned_focus=window;SendMessage(window,WM_SETFOCUS,0U,0L);
    SendMessage(window,WM_KEYDOWN,VK_TAB,0);
    input_only_step(window);
    if(!g_presenter.text_mode)return 57;
    {
        struct mysmb_win32_focus_pause before=g_focus_pause;
        SendMessage(window,WM_KILLFOCUS,0,0);
        if(memcmp(&before,&g_focus_pause,sizeof(before)))return 97;
    }
    ShowWindow(g_presenter.console.window,SW_HIDE);owned_focus=g_presenter.console.window;
    FlushConsoleInputBuffer(g_presenter.console.input);
    if(!input_record(VK_TAB,0U,1))return 58;
    input_only_step(window);
    if(!g_presenter.text_mode || g_toggle_request)return 59;
    for(i=0U;i<sizeof(keys)/sizeof(keys[0]);++i) {
        if(!input_record(keys[i],0U,1))return 60;
        input_only_step(window);
        if(mysmb_win32_buttons_from_keys(mysmb_win32_poll_keys())!=buttons[i])return 61;
        if(!input_record(keys[i],0U,0))return 62;
        input_only_step(window);
        if(mysmb_win32_poll_keys())return 63;
    }
    if(!input_record('P',0U,1) || !input_record('P',0U,0) ||
        !input_record('O',0U,1) || !input_record('O',0U,0))return 64;
    g_snapshot_ready=0U;input_only_step(window);
    if(g_snapshot_requests)return 65;
    /* Test shortcut requests before their root consumer clears the queue. */
    if(!console_shortcut(window,'P',1U) ||
        g_snapshot_requests!=MYSMB_IO_REQUEST_SAVE)return 66;
    console_shortcut(window,'P',0U);g_snapshot_requests=0U;
    if(!console_shortcut(window,'O',1U) ||
        g_snapshot_requests!=MYSMB_IO_REQUEST_LOAD)return 67;
    console_shortcut(window,'O',0U);g_snapshot_requests=0U;
    if(!input_record('A',0U,1))return 68;
    input_only_step(window);(void)mysmb_win32_poll_keys();
    ZeroMemory(&focus,sizeof(focus));focus.EventType=FOCUS_EVENT;
    focus.Event.FocusEvent.bSetFocus=FALSE;
    if(!WriteConsoleInputA(g_presenter.console.input,&focus,1U,&written) || written!=1U)return 69;
    input_only_step(window);
    if(mysmb_win32_poll_keys() || g_presenter.console.focused)return 70;
    /* A character-only remote record needs neither a VK nor a focus gain. */
    {
        INPUT_RECORD character;
        ZeroMemory(&character,sizeof(character));character.EventType=KEY_EVENT;
        character.Event.KeyEvent.bKeyDown=TRUE;
        character.Event.KeyEvent.uChar.UnicodeChar=L'w';
        if(!WriteConsoleInputW(g_presenter.console.input,&character,1U,&written) || written!=1U)return 87;
        input_only_step(window);
        if(!g_presenter.console.focused || mysmb_win32_buttons_from_keys(mysmb_win32_poll_keys())!=MYSMB_BUTTON_UP)return 88;
        character.Event.KeyEvent.bKeyDown=FALSE;
        if(!WriteConsoleInputW(g_presenter.console.input,&character,1U,&written) || written!=1U)return 89;
        input_only_step(window);if(mysmb_win32_poll_keys())return 90;
    }
    if(!input_record(VK_TAB,0U,0) || !input_record(VK_TAB,0U,1))return 71;
    input_only_step(window);owned_focus=window;
    if(g_presenter.text_mode || async_calls)return 72;
    SendMessage(window,WM_KEYUP,VK_TAB,0L);
    mysmb_win32_release_keys();
    return 0;
}
static int console_shortcut(HWND window,WORD key,unsigned char down)
{
    INPUT_RECORD record;
    struct mygames_kvm_input_event event;
    DWORD written;
    ZeroMemory(&record,sizeof(record));record.EventType=KEY_EVENT;
    record.Event.KeyEvent.wVirtualKeyCode=key;record.Event.KeyEvent.bKeyDown=down?TRUE:FALSE;
    if(!WriteConsoleInputA(g_presenter.console.input,&record,1U,&written) || written!=1U)return 0;
    if(!read_key(&g_keyboard,&event) ||
        event.physical_code!=mygames_kvm_windows_key(key,0U) || event.down!=down)return 0;
    mysmb_win32_physical_event(0,window,&event);
    return 1;
}

static int text_snapshot_route(HWND window,const char *directory)
{
    struct mysmb_snapshot_files files;
    struct mysmb_input input;
    unsigned int i;
    char path[320];
    LARGE_INTEGER now;
    struct mysmb_io_audio_frame continuation;
    short expected_samples[MYSMB_WIN32_AUDIO_FRAME_SAMPLES];
    short actual_samples[MYSMB_WIN32_AUDIO_FRAME_SAMPLES];
    if(strlen(directory)>260U ||
        (!strstr(directory,"/build/") && !strstr(directory,"\\build\\")))return 28;
    if(!CreateDirectoryA(directory,NULL) && GetLastError()!=ERROR_ALREADY_EXISTS)return 29;
    mysmb_win32_power_on();mysmb_win32_snapshot_initialize();
    if(!mysmb_file_storage_initialize(&g_snapshot_files,directory,
        mygames_win32_file_replace,&files) ||
        !mysmb_snapshot_store_initialize(&g_snapshot_store,&files))return 30;
    g_snapshot_ready=1U;
    mysmb_win32_audio_renderer_initialize(&g_audio_output.renderer);
    for(i=0U;i<1200U;++i) {
        if(!mysmb_game_startup_step(&g_game,1U))continue;
        input.buttons=i==100U?MYSMB_BUTTON_START:0U;input.buttons2=0U;
        mysmb_game_tick(&g_game,&input,&g_frame);
        mysmb_game_io_audio(&g_game,&g_audio_frame);
        mysmb_win32_audio_submit(&g_audio_output,&g_audio_frame);
        if(mysmb_game_snapshot_available(&g_game,&g_frame) &&
            mysmb_game_pause_input_state(&g_game)==MYSMB_PAUSE_INPUT_READY)break;
    }
    if(i==1200U)return 31;
    g_game_started=1U;
    mysmb_win32_switch_presenter(window,0);
    if(!g_presenter.text_mode)return 32;
    ShowWindow(g_presenter.console.window,SW_HIDE);owned_focus=g_presenter.console.window;
    expected_text=g_text_frame;
    /* An optional console loss hint clears held state and reaches auto-pause.
     * Valid subsequent key records must work even without a gain hint. */
    owned_focus=NULL;
    {
        INPUT_RECORD loss;
        DWORD written;
        ZeroMemory(&loss,sizeof(loss));loss.EventType=FOCUS_EVENT;
        loss.Event.FocusEvent.bSetFocus=FALSE;
        FlushConsoleInputBuffer(g_presenter.console.input);
        if(!WriteConsoleInputA(g_presenter.console.input,&loss,1U,&written) || written!=1U)return 85;
    }
    QueryPerformanceCounter(&now);
    g_last_tick.QuadPart=now.QuadPart-g_frequency.QuadPart/60;
    mysmb_win32_step(window);
    if(!mysmb_game_is_paused(&g_game) || g_focus_pause.pending)return 33;
    if(!mysmb_game_snapshot_capture(&g_game,&expected_snapshot,g_snapshot_fingerprint) ||
        !mysmb_win32_audio_capture(&g_audio_output.renderer,
            expected_snapshot.payload+MYSMB_SNAPSHOT_CORE_BYTES))return 31;
    saved_audio=g_audio_output;expected_text=g_text_frame;
    owned_focus=g_presenter.console.window;
    if(!console_shortcut(window,'P',1U))return 34;
    mysmb_win32_snapshot_request(window);
    if(!console_shortcut(window,'P',0U))return 35;
    if(!console_shortcut(window,'O',1U) ||
        !mysmb_win32_snapshot_request(window))return 36;
    if(!g_presenter.text_mode || !g_presenter.console.opened || g_presenter.text_failed ||
        !mysmb_game_is_paused(&g_game))return 37;
    if(!mysmb_game_snapshot_capture(&g_game,&restored_snapshot,g_snapshot_fingerprint) ||
        !mysmb_win32_audio_capture(&g_audio_output.renderer,
            restored_snapshot.payload+MYSMB_SNAPSHOT_CORE_BYTES) ||
        memcmp(&expected_snapshot,&restored_snapshot,sizeof(expected_snapshot)) ||
        memcmp(&expected_text,&g_text_frame,sizeof(expected_text)))return 38;
    if(!console_shortcut(window,'O',0U))return 39;
    ZeroMemory(&continuation,sizeof(continuation));
    for(i=0U;i<60U;++i) {
        mysmb_win32_audio_render(&saved_audio.renderer,&continuation,
            expected_samples,MYSMB_WIN32_AUDIO_FRAME_SAMPLES,MYSMB_WIN32_AUDIO_RATE);
        mysmb_win32_audio_render(&g_audio_output.renderer,&continuation,
            actual_samples,MYSMB_WIN32_AUDIO_FRAME_SAMPLES,MYSMB_WIN32_AUDIO_RATE);
        if(memcmp(expected_samples,actual_samples,sizeof(expected_samples)))return 42;
    }
    saved_game=g_game;saved_audio=g_audio_output;
    mysmb_win32_switch_presenter(window,0);owned_focus=window;
    if(memcmp(&saved_game,&g_game,sizeof(g_game)) ||
        memcmp(&saved_audio,&g_audio_output,sizeof(g_audio_output)))return 40;
    sprintf(path,"%s/mysmb.sav",directory);
    if(remove(path))return 41;
    return 0;
}

static int mysmb_fixture_run(HINSTANCE instance,HINSTANCE previous,LPSTR command,int show)
{
    WNDCLASS wc;
    HWND window;
    INPUT_RECORD event;
    DWORD written,mode;
    CONSOLE_SCREEN_BUFFER_INFO info;
    CONSOLE_SCREEN_BUFFER_INFOEX color_info;
    unsigned long rgb;
    UINT close_state;
    CHAR_INFO cells[MYSMB_IO_TEXT_CELLS];
    static struct mysmb_io_text_frame glyph_frame;
    static const unsigned char glyph_ids[16]={
        0xb3U,0xc4U,0xdaU,0xbfU,0xc0U,0xd9U,0xc3U,0xb4U,
        0xc2U,0xc1U,0xc5U,0xdbU,0xdcU,0xdfU,0xddU,0xdeU};
    static const unsigned short glyph_unicode[16]={
        0x2502U,0x2500U,0x250cU,0x2510U,0x2514U,0x2518U,0x251cU,0x2524U,
        0x252cU,0x2534U,0x253cU,0x2588U,0x2584U,0x2580U,0x258cU,0x2590U};
    SMALL_RECT view;
    COORD size,origin;
    struct mysmb_input input;
    unsigned int i,cell_index,console_rows,console_cells;
    WORD key;
    unsigned char pressed;
    HANDLE retained_input=NULL,retained_output=NULL;
    HWND owned_console_window=NULL;
    int result;
    (void)previous;(void)command;(void)show;
    mygames_win32_window_enable_dpi();
    mygames_win32_window_geometry_initialize(&g_window_geometry,16,15,16,32);
    ZeroMemory(&wc,sizeof(wc));wc.lpfnWndProc=mysmb_win32_window_proc;
    wc.hInstance=instance;wc.lpszClassName="MySMBTextSwitchProbe";
    if(!RegisterClass(&wc))return 1;
    result=geometry_route(instance);if(result)return result;
    window=CreateWindow(wc.lpszClassName,"",0,0,0,256,240,NULL,NULL,instance,NULL);
    if(!window)return 2;
    owned_focus=window;SendMessage(window,WM_SETFOCUS,0,0);
    mismatched_foreground=strstr(command,"foreign")?
        CreateWindowA("STATIC","unrelated foreground fixture",0,0,0,0,0,NULL,NULL,instance,NULL):NULL;
    foreground_calls=0U;
    mysmb_io_control_initialize(&g_control);mysmb_win32_power_on();
    mysmb_win32_focus_pause_initialize(&g_focus_pause);
    mysmb_win32_focus_pause_gained(&g_focus_pause);
    QueryPerformanceFrequency(&g_frequency);QueryPerformanceCounter(&g_last_tick);
    for(i=0U;i<500U;++i) {
        if(!mysmb_game_startup_step(&g_game,1U))continue;
        input.buttons=i==120U?MYSMB_BUTTON_START:i>120U?MYSMB_BUTTON_RIGHT:0U;
        input.buttons2=0U;mysmb_game_tick(&g_game,&input,&g_frame);
    }
    result=presentation_clock_route(window);
    if(result)return result;
    mysmb_win32_build_frame();
    saved_game=g_game;saved_audio=g_audio_output;
    memcpy(saved_pixels,g_pixels,sizeof(saved_pixels));
    if(!strncmp(command,"borrowed",8U)) {
        HWND parent=NULL;
        result=event_input_route(window);if(result)return result;
        for(i=0U;i<3U;++i) {
            mysmb_win32_switch_presenter(window,0);
            if(!g_presenter.text_mode || !g_presenter.console.borrowed) {
                char cwd[MAX_PATH];
                DWORD count,ids[64],error=GetLastError();
                FILE *file;
                count=GetConsoleProcessList(ids,64U);
                if(GetCurrentDirectoryA(MAX_PATH,cwd) && strstr(cwd,"\\build\\")) {
                    file=fopen("state-80.log","w");
                    if(file) {
                        fprintf(file,"cycle=%u text=%u borrowed=%u opened=%u thread=%d error=%lu processes=%lu\n",
                            i,g_presenter.text_mode,g_presenter.console.borrowed,g_presenter.console.opened,
                            g_presenter.acquisition.thread!=NULL,(unsigned long)error,(unsigned long)count);
                        fclose(file);
                    }
                }
                return 80;
            }
            if(parent && parent!=g_presenter.console.window)return 81;
            parent=g_presenter.console.window;owned_focus=parent;
            result=console_restore_route();if(result)return result;
            if(memcmp(&saved_game,&g_game,sizeof(g_game)) ||
                memcmp(&saved_audio,&g_audio_output,sizeof(saved_audio)) ||
                memcmp(saved_pixels,g_pixels,sizeof(saved_pixels)))return 82;
            mysmb_win32_shortcut(window,VK_TAB,0U);
            mysmb_win32_shortcut(window,VK_TAB,1U);
            input_only_step(window);owned_focus=window;
            if(g_presenter.text_mode || !g_presenter.console.opened || !g_presenter.console.suspended ||
                !g_presenter.console.borrowed)return 83;
            size.X=80;size.Y=25;origin.X=origin.Y=0;
            view.Left=view.Top=0;view.Right=79;view.Bottom=24;
            memset(cells,0xcc,sizeof(cells));
            if(!ReadConsoleOutputW(g_presenter.console.output,cells,size,origin,&view))return 135;
            /* ReadConsoleOutput returns the actual intersecting rectangle.
             * A narrow host leaves the rest of the destination untouched. */
            if(view.Right<view.Left || view.Bottom<view.Top)return 135;
            {
                int row,column;
                for(row=view.Top;row<=view.Bottom;++row)
                    for(column=view.Left;column<=view.Right;++column) {
                        cell_index=(unsigned int)(row*80+column);
                        if(cells[cell_index].Char.UnicodeChar!=L' ' || cells[cell_index].Attributes!=0U)return 136;
                    }
            }
            if(!retained_input) {
                retained_input=g_presenter.console.input;retained_output=g_presenter.console.output;
            } else if(retained_input!=g_presenter.console.input || retained_output!=g_presenter.console.output)return 133;
            {
                RECT resized;
                SetWindowPos(window,NULL,0,0,672,633,SWP_NOMOVE|SWP_NOZORDER|SWP_NOACTIVATE);
                GetClientRect(window,&resized);
                diagnostic_client=resized;
                diagnostic_game_changed=memcmp(&saved_game,&g_game,sizeof(g_game))!=0;
                diagnostic_audio_changed=memcmp(&saved_audio,&g_audio_output,sizeof(saved_audio))!=0;
                if(resized.right*15!=resized.bottom*16 ||
                    memcmp(&saved_game,&g_game,sizeof(g_game)) ||
                    memcmp(&saved_audio,&g_audio_output,sizeof(saved_audio)))return 84;
            }
            mysmb_win32_shortcut(window,VK_TAB,0U);
        }
        DestroyWindow(window);return 0;
    }
    mysmb_win32_shortcut(window,VK_TAB,1U);
    if(g_toggle_request!=MYSMB_IO_REQUEST_TOGGLE)return 3;
    g_toggle_request=0U;mysmb_win32_switch_presenter(window,0);
    if(!g_presenter.text_mode || !g_presenter.console.opened)return 4000+(int)GetLastError();
    console_rows=g_presenter.console.rows;console_cells=80U*console_rows;
    {
        char title[80];
        if(GetConsoleTitleA(title,sizeof(title))!=5U || strcmp(title,"MySMB"))return 51;
    }
    ShowWindow(g_presenter.console.window,SW_HIDE);
    owned_focus=g_presenter.console.window;
    if(memcmp(&saved_game,&g_game,sizeof(g_game)) ||
        memcmp(&saved_audio,&g_audio_output,sizeof(g_audio_output)) ||
        g_focus_pause.pending!=0U)return 5;
    if(!GetConsoleScreenBufferInfo(g_presenter.console.output,&info))return 6;
    if(g_presenter.console.vt_output) {
        if(info.dwSize.X<=0 || info.dwSize.Y<=0 ||
            info.srWindow.Right<info.srWindow.Left ||
            info.srWindow.Bottom<info.srWindow.Top)return 6;
    } else if(info.dwSize.X!=80 || info.dwSize.Y!=(SHORT)console_rows ||
        info.srWindow.Right-info.srWindow.Left+1!=80 ||
        info.srWindow.Bottom-info.srWindow.Top+1!=(SHORT)console_rows)return 6;
    if(!GetConsoleMode(g_presenter.console.input,&mode) ||
        (mode&(ENABLE_VIRTUAL_TERMINAL_INPUT|ENABLE_LINE_INPUT|
            ENABLE_ECHO_INPUT|ENABLE_PROCESSED_INPUT|ENABLE_QUICK_EDIT_MODE)))return 46;
    close_state=GetMenuState(GetSystemMenu(g_presenter.console.window,FALSE),SC_CLOSE,MF_BYCOMMAND);
    /* Some terminal hosts expose no classic system menu. Where that optional
     * decoration exists, its Close command must remain enabled. */
    if(close_state!=(UINT)-1 && (close_state&(MF_DISABLED|MF_GRAYED)))return 45;
    if(!g_presenter.console.vt_output) {
        ZeroMemory(&color_info,sizeof(color_info));color_info.cbSize=sizeof(color_info);
        if(!GetConsoleScreenBufferInfoEx(g_presenter.console.output,&color_info))return 43;
        for(i=0U;i<16U;++i) {
            rgb=mygames_kvm_color_text_rgb((mygames_kvm_u8)i);
            if(color_info.ColorTable[i]!=RGB((rgb>>16U)&255UL,(rgb>>8U)&255UL,rgb&255UL))return 44;
        }
    }
    if(!g_presenter.console.vt_output) {
        size.X=80;size.Y=(SHORT)console_rows;origin.X=origin.Y=0;
        view.Left=view.Top=0;view.Right=79;view.Bottom=(SHORT)(console_rows-1U);
        if(!ReadConsoleOutputW(g_presenter.console.output,cells,size,origin,&view))return 7;
        for(i=0U;i<console_cells;++i)
            if(!console_frame_cell_matches(cells,i,&g_text_frame,1U))return 8;
    }
    glyph_frame=g_text_frame;
    for(i=0U;i<16U;++i)glyph_frame.cells[i].character=glyph_ids[i];
    {
        HANDLE input=g_presenter.console.input;
        int accepted;
        g_presenter.console.input=INVALID_HANDLE_VALUE;
        accepted=mysmb_win32_present_text(&g_presenter.console,&glyph_frame);
        g_presenter.console.input=input;
        if(accepted)return 132;
    }
    if(!mysmb_win32_present_text(&g_presenter.console,&glyph_frame))return 46;
    if(!g_presenter.console.vt_output) {
        view.Left=view.Top=0;view.Right=79;view.Bottom=(SHORT)(console_rows-1U);
        if(!ReadConsoleOutputW(g_presenter.console.output,cells,size,origin,&view))return 47;
        for(i=0U;i<16U;++i)
            if(cells[i].Char.UnicodeChar!=glyph_unicode[i])return 48;
    }
    glyph_frame.cells[0].character=0x80U;
    if(!mysmb_win32_present_text(&g_presenter.console,&glyph_frame))return 49;
    if(!mysmb_win32_present_text(&g_presenter.console,&g_text_frame))return 50;
    result=console_restore_route();if(result)return result;
    /* Real owned console input,including a held repeat and physical break. */
    FlushConsoleInputBuffer(g_presenter.console.input);
    ZeroMemory(&event,sizeof(event));event.EventType=KEY_EVENT;
    event.Event.KeyEvent.wVirtualKeyCode=VK_TAB;
    event.Event.KeyEvent.bKeyDown=TRUE;
    if(!WriteConsoleInputA(g_presenter.console.input,&event,1U,&written) || written!=1U)return 9;
    if(!injected_key(VK_TAB,1U,&key,&pressed))return 10;
    mysmb_win32_shortcut(window,key,pressed);
    if(g_toggle_request)return 11;
    event.Event.KeyEvent.bKeyDown=FALSE;
    WriteConsoleInputA(g_presenter.console.input,&event,1U,&written);
    if(!injected_key(VK_TAB,0U,&key,&pressed))return 12;
    mysmb_win32_shortcut(window,key,pressed);
    event.Event.KeyEvent.bKeyDown=TRUE;
    WriteConsoleInputA(g_presenter.console.input,&event,1U,&written);
    if(!injected_key(VK_TAB,1U,&key,&pressed))return 13;
    mysmb_win32_shortcut(window,key,pressed);
    if(g_toggle_request!=MYSMB_IO_REQUEST_TOGGLE)return 14;
    mysmb_win32_shortcut(window,'P',1U);
    if(g_snapshot_requests!=MYSMB_IO_REQUEST_SAVE)return 15;
    mysmb_win32_shortcut(window,'P',0U);g_snapshot_requests=0U;
    mysmb_win32_shortcut(window,'O',1U);
    if(g_snapshot_requests!=MYSMB_IO_REQUEST_LOAD)return 16;
    owned_console_window=g_presenter.console.window;
    g_toggle_request=0U;mysmb_win32_switch_presenter(window,0);owned_focus=window;
    if(g_presenter.text_mode || g_presenter.console.opened || g_focus_pause.pending ||
        memcmp(&saved_game,&g_game,sizeof(g_game)) ||
        memcmp(&saved_audio,&g_audio_output,sizeof(g_audio_output)) ||
        memcmp(saved_pixels,g_pixels,sizeof(g_pixels)))return 17;
    /* A graphical launch owns its temporary console, so Tab back closes its
     * host window instead of retaining an invisible orphan. */
    for(i=0U;i<20U && IsWindow(owned_console_window);++i)Sleep(10U);
    if(IsWindow(owned_console_window))return 134;
    mysmb_win32_switch_presenter(window,0);
    if(!g_presenter.text_mode || !g_presenter.console.opened || g_presenter.console.borrowed)return 18;
    mysmb_win32_switch_presenter(window,0);
    if(g_presenter.text_mode || g_presenter.console.opened)return 19;
    mysmb_win32_switch_presenter(window,0);
    if(!g_presenter.text_mode)return 20;
    {
        char title[80];
        if(GetConsoleTitleA(title,sizeof(title))!=5U || strcmp(title,"MySMB"))return 52;
    }
    ShowWindow(g_presenter.console.window,SW_HIDE);
    view.Left=view.Top=view.Right=view.Bottom=0;
    size.X=79;size.Y=(SHORT)(console_rows-1U);
    if(!SetConsoleWindowInfo(g_presenter.console.output,TRUE,&view) ||
        !SetConsoleScreenBufferSize(g_presenter.console.output,size))return 21;
    mysmb_win32_build_frame();
    if(g_presenter.text_failed || !g_presenter.text_mode)return 22;
    if(!GetConsoleScreenBufferInfo(g_presenter.console.output,&info))return 23;
    if(g_presenter.console.vt_output) {
        if(info.dwSize.X<=0 || info.dwSize.Y<=0 ||
            info.srWindow.Right<info.srWindow.Left ||
            info.srWindow.Bottom<info.srWindow.Top)return 23;
    } else if(info.dwSize.X!=80 || info.dwSize.Y!=(SHORT)console_rows ||
        info.srWindow.Right!=79 || info.srWindow.Bottom!=(SHORT)(console_rows-1U))return 23;
    input_only_step(window);if(!g_presenter.text_mode || g_presenter.text_failed)return 24;
    if(!FreeConsole())return 25;
    mysmb_win32_build_frame();
    if(!g_presenter.text_failed)return 26;
    mysmb_win32_switch_presenter(window,0);
    if(g_presenter.text_mode || g_presenter.console.opened ||
        memcmp(&saved_game,&g_game,sizeof(g_game)) ||
        memcmp(&saved_audio,&g_audio_output,sizeof(g_audio_output)) ||
        memcmp(saved_pixels,g_pixels,sizeof(g_pixels)))return 27;
    if(command[0]) {
        result=text_snapshot_route(window,command);
        if(result)return result;
    }
    result=event_input_route(window);
    if(result)return result;
    if(foreground_calls)return 120;
    DestroyWindow(window);return 0;
}

/* A shell's START status is not the GUI child's test result. Emit an explicit
 * neutral result under the supplied ignored output directory for host probes. */
int WINAPI WinMain(HINSTANCE instance,HINSTANCE previous,LPSTR command,int show)
{
    int result;
    char normalized[520];
    const char *directory=command;
    char path[600];
    unsigned int length;
    FILE *file;
    if(command[0]=='"' && strlen(command)<sizeof(normalized)) {
        length=(unsigned int)strlen(command+1);
        if(length && command[length]=='"')--length;
        memcpy(normalized,command+1,length);normalized[length]=0;
        command=normalized;directory=command;
    }
    result=mysmb_fixture_run(instance,previous,command,show);
    if(!strncmp(directory,"borrowed",8U)) {
        while(*directory && *directory!=' ')++directory;
        while(*directory==' ')++directory;
    }
    if(*directory=='"')++directory;
    length=(unsigned int)strlen(directory);
    if(length && directory[length-1]=='"')--length;
    if(length && length<500U) {
        memcpy(path,directory,length);path[length]=0;
        strcat(path,"/root-result.txt");
        file=fopen(path,"w");if(file){fprintf(file,"%d\n",result);fclose(file);}
        if(result==98 || result==84) {
            path[length]=0;strcat(path,"/geometry-diagnostic.txt");file=fopen(path,"w");
            if(file) {
                fprintf(file,"client%d,%d,%d,%d work%d,%d,%d,%d outer%d,%d,%d,%d\n",
                    diagnostic_client.left,diagnostic_client.top,diagnostic_client.right,diagnostic_client.bottom,
                    diagnostic_work.left,diagnostic_work.top,diagnostic_work.right,diagnostic_work.bottom,
                    diagnostic_outer.left,diagnostic_outer.top,diagnostic_outer.right,diagnostic_outer.bottom);
                fprintf(file,"game_changed%d audio_changed%d\n",diagnostic_game_changed,diagnostic_audio_changed);
                fclose(file);
            }
        }
    }
    return result;
}
