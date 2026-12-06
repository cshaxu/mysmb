#ifndef MYGAMES_WIN32_TEXT_CONSOLE_PRESENTATION_H
#define MYGAMES_WIN32_TEXT_CONSOLE_PRESENTATION_H

#include "win32/text_console.h"

/* Convert one bounded neutral text rectangle to a VT RGB stream. This is pure
 * presentation formatting: it neither opens a device nor writes a handle. */
size_t mygames_win32_console_vt_encode(const struct mygames_kvm_text_frame *frame,
    unsigned int width,unsigned int height,WCHAR *out,size_t capacity);
/* Reuse the encoded stream only for an identical borrowed frame rectangle. */
size_t mygames_win32_console_vt_prepare(struct mygames_win32_text_console *console,
    const struct mygames_kvm_text_frame *frame,unsigned short width,unsigned short height);
int mygames_win32_console_present_frame(struct mygames_win32_text_console *console,
    const struct mygames_kvm_text_frame *frame);
/* Encode the validated rectangle into the session's indexed workspace. */
int mygames_win32_console_indexed_prepare(struct mygames_win32_text_console *console,
    const struct mygames_kvm_text_frame *frame);

#endif
