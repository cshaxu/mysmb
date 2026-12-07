'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

const root = path.resolve(__dirname, '..');

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function source(relative) {
    return fs.readFileSync(path.join(root, 'src/app-mario/core', relative), 'utf8');
}

function cBytes(text, name) {
    const matcher = new RegExp('\\b' + name + '\\s*\\[[^\\]]*\\]\\s*=\\s*\\{([^}]*)\\}');
    const match = matcher.exec(text);
    check(match, 'Missing C table: ' + name);
    const values = [...match[1].matchAll(/\b(0x[0-9a-fA-F]+|\d+)U\b/g)].map(token => Number(token[1]));
    check(values.length && values.every(value => value >= 0 && value <= 255), 'Invalid C bytes: ' + name);
    return Buffer.from(values);
}

function listingBytes(text) {
    const values = [];
    for (const line of text.split('\n')) {
        const code = line.split(';', 1)[0];
        for (const token of code.matchAll(/\$([0-9a-fA-F]{2})/g)) values.push(parseInt(token[1], 16));
    }
    return Buffer.from(values);
}

function title(listing) {
    const c = source('title_modes.c');
    for (const [label, table] of [['DemoActionData', 'action_data'], ['DemoTimingData', 'timing_data']]) {
        const lines = new RegExp('^' + label + ':[ \\t]*\\n((?:[ \\t]*\\.byte[^\\n]*\\n)+)', 'm').exec(listing);
        check(lines, 'Missing listing table: ' + label);
        const expected = listingBytes(lines[1]);
        check(cBytes(c, table).equals(expected), table + ' differs from listing');
        console.log(table + ' ' + expected.length + ' bytes match');
    }
    for (const expression of [
        'if (game->ram[MYSMB_RAM_DEMO_ACTION_TIMER] == 0U)',
        'game->ram[MYSMB_RAM_SAVED_JOYPAD1] = action_data[action - 1U];',
        'game->ram[MYSMB_RAM_DEMO_ACTION_TIMER]--;',
    ]) {
        check(c.includes(expression), 'Missing title demo timer operation: ' + expression);
    }
}

function enemy(listing, romFile) {
    const c = source('oam/normal_enemy_gfx.c');
    const rom = fs.readFileSync(romFile);
    check(rom.length >= 16 + 32768 && rom.subarray(0, 4).equals(Buffer.from([78, 69, 83, 26])),
        'Expected owner-local 32 KiB PRG iNES image');
    const names = ['EnemyGraphicsTable', 'EnemyGfxTableOffsets', 'EnemyAttributeData',
        'EnemyAnimTimingBMask', 'JumpspringFrameOffsets', 'EnemyGfxHandler'];
    const positions = names.map(name => {
        const match = new RegExp('^' + name + ':', 'm').exec(listing);
        check(match, 'Missing listing label: ' + name);
        return match.index + match[0].length;
    });
    check(positions.every((offset, index) => !index || offset > positions[index - 1]), 'Unexpected graphics table order');
    const tables = positions.slice(0, -1).map((start, index) => listingBytes(listing.slice(start, positions[index + 1])));
    const span = Buffer.concat(tables);
    const prg = rom.subarray(16, 16 + 32768);
    const offset = prg.indexOf(span);
    check(span.length && offset >= 0 && prg.indexOf(span, offset + 1) < 0, 'Graphics table span is absent or ambiguous');
    const starts = [offset + tables[0].length, offset + tables[0].length + tables[1].length];
    // Current C owns the named graphics table; offsets and attributes retain
    // their independent indexed read-through extents.
    const expected = new Map([
        ['mysmb_enemy_graphics_table', tables[0]],
        ['mysmb_enemy_graphics_offsets', prg.subarray(starts[0], starts[0] + 54)],
        ['mysmb_enemy_attribute_data', prg.subarray(starts[1], starts[1] + 54)],
    ]);
    for (const [table, data] of expected) {
        check(cBytes(c, table).equals(data), table + ' differs from owner ROM');
        console.log(table + ' ' + data.length + ' bytes match');
    }
    console.log('ROM graphics span ' + span.length + ' bytes match');
}

try {
    const { values: args } = parseArgs({ options: { mode: { type: 'string' },
        listing: { type: 'string' }, rom: { type: 'string' } } });
    check(args.listing && (args.mode === 'title' || (args.mode === 'enemy' && args.rom)),
        'Supply --mode title|enemy and --listing, plus --rom for enemy');
    const listing = fs.readFileSync(args.listing, 'utf8').replace(/\r\n?/g, '\n');
    if (args.mode === 'title') title(listing);
    else enemy(listing, args.rom);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
