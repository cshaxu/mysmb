#include <stdio.h>
#include <string.h>

#include "core/driver.h"
#include "core/machine.h"

enum { ram_bytes = 2048, setup_bytes = 8, max_cases = 32, max_steps = 524288 };

static unsigned word(const unsigned char *bytes)
{
    return (unsigned)bytes[0] | ((unsigned)bytes[1] << 8u);
}

static int reach(core_machine *machine, unsigned stop)
{
    core_run_result result;
    unsigned step;
    for (step = 0; step < max_steps && machine->pc != stop; ++step) {
        if (core_machine_debug_step(machine, 1u, 1024u, &result) != LIB_STATUS_OK || result.trap_valid)
            return 0;
    }
    return machine->pc == stop;
}

static int run_case(const char *rom, const unsigned char *request, FILE *output)
{
    core_driver *driver = NULL;
    core_machine *machine;
    unsigned char state[3];
    int ok = 0;
    if (core_driver_create(&driver, &(core_driver_options){ 0u, LIB_FALSE }) != LIB_STATUS_OK)
        return 0;
    if (!core_driver_set_media(driver, rom, LIB_STORAGE_MEDIUM_READONLY)) {
        (void)core_driver_destroy(driver);
        return 0;
    }
    machine = driver->machine;
    if (reach(machine, 0x8181u)) {
        machine->pc = word(request);
        machine->a = request[4];
        machine->x = request[5];
        machine->y = request[6];
        machine->s = request[7];
        memcpy(machine->ram, request + setup_bytes, ram_bytes);
        ok = reach(machine, word(request + 2));
        state[0] = machine->a;
        state[1] = (unsigned char)machine->pc;
        state[2] = (unsigned char)(machine->pc >> 8u);
        if (fwrite(state, 1u, sizeof(state), output) != sizeof(state) ||
            fwrite(machine->ram, 1u, ram_bytes, output) != ram_bytes) ok = 0;
    }
    (void)core_driver_destroy(driver);
    return ok;
}

int main(int argc, char **argv)
{
    unsigned char request[max_cases][setup_bytes + ram_bytes];
    unsigned count;
    FILE *input, *output;
    int cases, ok = 1;
    if (argc != 4) return 64;
    input = fopen(argv[2], "rb");
    if (!input) return 65;
    cases = fgetc(input);
    if (cases < 1 || cases > max_cases ||
        fread(request, sizeof(request[0]), (unsigned)cases, input) != (unsigned)cases ||
        fgetc(input) != EOF || ferror(input)) ok = 0;
    if (fclose(input) != 0 || !ok) return 65;
    output = fopen(argv[3], "wb");
    if (!output) return 65;
    for (count = 0; count < (unsigned)cases && ok; ++count) {
        ok = run_case(argv[1], request[count], output);
    }
    if (fclose(output) != 0) ok = 0;
    return ok ? 0 : 66;
}
