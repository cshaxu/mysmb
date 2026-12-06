#include <stdio.h>
#include <string.h>
#include <wchar.h>
#include "win32/text_console_policy.h"
#include "kvm/color.h"
#include "win32/text_console_presentation.h"

#define CHECK(value) do { \
    if (!(value)) { \
        printf("failed line %d\n", __LINE__); \
        return 1; \
    } \
} while (0)

static int vt_cache(void)
{
    static struct mygames_win32_text_console console;
    static WCHAR stream[160],expected[160];
    static struct mygames_kvm_text_cell cells[6]={
        {'A',1,2},{'B',1,2},{'x',1,2},{'C',1,2},{'D',1,2},{'y',1,2}};
    static unsigned long colors[16]={0U,0x112233UL,0x445566UL};
    struct mygames_kvm_text_frame frame={cells,2U,2U,3U,6U,1U,colors};
    size_t count;

    console.rows=25U;console.terminal_output=stream;
    count=mygames_win32_console_vt_encode(&frame,2U,2U,expected,160U);
    CHECK(count && mygames_win32_console_vt_prepare(&console,&frame,2U,2U)==count);
    CHECK(!memcmp(stream,expected,count*sizeof(WCHAR)));
    /* A marker in the output makes the hit visible independently of bytes. */
    stream[0]=L'!';
    cells[2].character='z'; /* Row padding has no presentation meaning. */
    CHECK(mygames_win32_console_vt_prepare(&console,&frame,2U,2U)==count && stream[0]==L'!');
    cells[3].character='X';
    CHECK(mygames_win32_console_vt_prepare(&console,&frame,2U,2U)==count && stream[0]==27U);
    CHECK(memcmp(stream,expected,count*sizeof(WCHAR)));
    colors[1]=0xeeeeeeUL;
    count=mygames_win32_console_vt_encode(&frame,2U,2U,expected,160U);
    CHECK(count && mygames_win32_console_vt_prepare(&console,&frame,2U,2U)==count);
    CHECK(!memcmp(stream,expected,count*sizeof(WCHAR)));
    frame.source_colors=0U;
    count=mygames_win32_console_vt_encode(&frame,1U,2U,expected,160U);
    CHECK(count && mygames_win32_console_vt_prepare(&console,&frame,1U,2U)==count);
    CHECK(!memcmp(stream,expected,count*sizeof(WCHAR)));
    CHECK(!mygames_win32_console_vt_prepare(&console,&frame,0U,2U) && !console.vt_count);
    return 0;
}

static int indexed_attributes(void)
{
    static struct mygames_win32_text_console console;
    static struct mygames_kvm_text_cell cells[16U*17U];
    unsigned long colors[16];
    struct mygames_kvm_text_frame frame={cells,16U,16U,17U,16U*17U,0U,colors};
    unsigned int mode,fg,bg;
    for(mode=0U;mode<5U;++mode) {
        frame.source_colors=(unsigned char)(mode!=0U && mode!=4U);
        for(fg=0U;fg<16U;++fg)
            colors[fg]=mygames_kvm_color_text_rgb((mygames_kvm_u8)(fg+(mode==3U?3U:5U)));
        for(bg=0U;bg<16U;++bg)for(fg=0U;fg<16U;++fg) {
            cells[bg*17U+fg].character=(unsigned char)('A'+fg);
            cells[bg*17U+fg].foreground=(unsigned char)(fg|0x80U);
            cells[bg*17U+fg].background=(unsigned char)(bg|0x40U);
        }
        console.vt_count=1U;
        CHECK(mygames_win32_console_indexed_prepare(&console,&frame));
        CHECK(!console.vt_count);
        for(bg=0U;bg<16U;++bg)for(fg=0U;fg<16U;++fg) {
            unsigned int ink=frame.source_colors?mygames_kvm_color_text_nearest(colors[fg]):fg;
            unsigned int paper=frame.source_colors?mygames_kvm_color_text_nearest(colors[bg]):bg;
            CHECK(console.text.indexed[bg*80U+fg].Char.UnicodeChar==L'A'+fg);
            CHECK(console.text.indexed[bg*80U+fg].Attributes==(ink|(paper<<4U)));
        }
    }
    return 0;
}

int main(void)
{
    size_t compact;
    size_t retained;
    size_t count;
    WCHAR output[256];
    static const WCHAR source_expected[]=L"\x1b[0m\x1b[?25l\x1b[1;1H\x1b[38;2;17;34;51;48;2;68;85;102mA";
    static const WCHAR canonical_expected[]=L"\x1b[0m\x1b[?25l\x1b[1;1H\x1b[38;2;255;255;85;48;2;0;0;170mB";
    static struct mygames_kvm_text_cell frame_cells[4000];
    static unsigned long frame_colors[16];
    static struct mygames_kvm_text_frame frame={frame_cells,80U,50U,80U,4000U,0U,frame_colors};

    CHECK(mygames_win32_console_rows(25U)==25U);
    CHECK(mygames_win32_console_rows(50U)==50U);
    CHECK(mygames_win32_console_rows(0U)==50U);

    compact=mygames_win32_console_vt_capacity(25U);
    retained=mygames_win32_console_vt_capacity(50U);
    CHECK(compact==10U+25U*(8U+80U*48U));
    CHECK(retained==10U+50U*(8U+80U*48U));
    CHECK(compact<retained);

    CHECK(mygames_win32_console_use_vt(0U,1U,1U));
    CHECK(!mygames_win32_console_use_vt(1U,1U,1U));
    CHECK(!mygames_win32_console_use_vt(0U,0U,1U));
    CHECK(!mygames_win32_console_use_vt(0U,1U,0U));

    CHECK(mygames_win32_console_write_result(ERROR_INVALID_HANDLE,1U)==MYGAMES_WIN32_CONSOLE_LOST);
    CHECK(mygames_win32_console_write_result(ERROR_ACCESS_DENIED,1U)==MYGAMES_WIN32_CONSOLE_LOST);
    CHECK(mygames_win32_console_write_result(ERROR_INVALID_PARAMETER,1U)==MYGAMES_WIN32_CONSOLE_DEFER);
    CHECK(mygames_win32_console_write_result(ERROR_NOT_READY,1U)==MYGAMES_WIN32_CONSOLE_DEFER);
    CHECK(mygames_win32_console_write_result(1UL,119U)==MYGAMES_WIN32_CONSOLE_DEFER);
    CHECK(mygames_win32_console_write_result(1UL,120U)==MYGAMES_WIN32_CONSOLE_LOST);

    ZeroMemory(&frame,sizeof(frame));frame.cells=frame_cells;frame.colors=frame_colors;
    frame.columns=frame.stride=80U;frame.capacity=4000U;frame.rows=25U;frame.source_colors=1U;
    frame_colors[1]=0x112233UL;frame_colors[2]=0x445566UL;
    frame_cells[0].character='A';frame_cells[0].foreground=1U;frame_cells[0].background=2U;
    count=mygames_win32_console_vt_encode(&frame,1U,1U,output,256U);
    CHECK(count==wcslen(source_expected));
    CHECK(!memcmp(output,source_expected,count*sizeof(WCHAR)));
    CHECK(mygames_win32_console_vt_encode(&frame,1U,1U,output,count-1U)==0U);
    CHECK(mygames_win32_console_vt_encode(&frame,0U,1U,output,256U)==0U);
    frame.source_colors=0U;frame_cells[0].character='B';frame_cells[0].foreground=14U;frame_cells[0].background=1U;
    count=mygames_win32_console_vt_encode(&frame,1U,1U,output,256U);
    CHECK(count==wcslen(canonical_expected));
    CHECK(!memcmp(output,canonical_expected,count*sizeof(WCHAR)));
    frame_cells[0].character=0x80U;
    CHECK(mygames_win32_console_vt_encode(&frame,1U,1U,output,256U)>0U);
    CHECK(!vt_cache());
    CHECK(!indexed_attributes());
    puts("console policy and VT presentation branches passed");
    return 0;
}
