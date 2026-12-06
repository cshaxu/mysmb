#ifndef MYGAMES_WIN32_LAUNCH_H
#define MYGAMES_WIN32_LAUNCH_H

enum mygames_win32_console_attachment {
    MYGAMES_WIN32_CONSOLE_UNATTACHED,
    MYGAMES_WIN32_CONSOLE_BORROWED,
    MYGAMES_WIN32_CONSOLE_OWNED
};

/* Keep or attach the actual parent console. Discard an unrelated inherited
 * console. Only an explicit text request permits allocating a new console. */
enum mygames_win32_console_attachment mygames_win32_console_acquire(int allow_owned);

#endif
