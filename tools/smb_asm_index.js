'use strict';

const { readFileSync, writeFileSync, realpathSync, lstatSync } = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { parseArgs } = require('node:util');

function readNrom(file) {
    const image = readFileSync(file);
    if (image.length !== 16 + 32768 + 8192) throw new Error('Expected a 32 KiB PRG plus 8 KiB CHR iNES image');
    if (!image.subarray(0, 4).equals(Buffer.from([78, 69, 83, 26]))) throw new Error('Missing iNES signature');
    if (image[4] !== 2 || image[5] !== 1) throw new Error('Expected iNES PRG=2 and CHR=1');
    if ((image[6] >> 4) || (image[7] & 0xf0)) throw new Error('Only Mapper 0/NROM is supported');
    return [image.subarray(16, 32784), image.subarray(32784)];
}

function hex(value, width) {
    return value.toString(16).toUpperCase().padStart(width, '0');
}

function dataSize(text, unit) {
    let size = 0;
    for (const operand of text.split(',')) {
        const token = operand.trim();
        if (token.startsWith('"') && token.endsWith('"')) size += Math.max(0, token.length - 2) * unit;
        else if (token) size += unit;
    }
    return size;
}

const opcodeSize = new Uint8Array(256).fill(1);
for (const opcode of [
    0x01, 0x05, 0x06, 0x09, 0x10, 0x11, 0x15, 0x16, 0x19, 0x1d, 0x21, 0x24,
    0x25, 0x26, 0x29, 0x30, 0x31, 0x35, 0x36, 0x39, 0x3d, 0x41, 0x45, 0x46,
    0x49, 0x50, 0x51, 0x55, 0x56, 0x59, 0x5d, 0x61, 0x65, 0x66, 0x69, 0x70,
    0x71, 0x75, 0x76, 0x79, 0x7d, 0x81, 0x84, 0x85, 0x86, 0x89, 0x90, 0x91,
    0x94, 0x95, 0x96, 0x99, 0x9d, 0xa0, 0xa1, 0xa2, 0xa4, 0xa5, 0xa6, 0xa9,
    0xb0, 0xb1, 0xb4, 0xb5, 0xb6, 0xb9, 0xbd, 0xc0, 0xc1, 0xc4, 0xc5, 0xc6,
    0xc9, 0xd0, 0xd1, 0xd5, 0xd6, 0xd9, 0xdd, 0xe0, 0xe1, 0xe4, 0xe5, 0xe6,
    0xe9, 0xf0, 0xf1, 0xf5, 0xf6, 0xf9, 0xfd,
]) opcodeSize[opcode] = 2;
for (const opcode of [
    0x0d, 0x0e, 0x19, 0x1d, 0x20, 0x2c, 0x2d, 0x2e, 0x39, 0x3d, 0x3e, 0x4c,
    0x4d, 0x4e, 0x59, 0x5d, 0x5e, 0x6c, 0x6d, 0x6e, 0x79, 0x7d, 0x7e, 0x8c,
    0x8d, 0x8e, 0x99, 0x9d, 0xac, 0xad, 0xae, 0xb9, 0xbc, 0xbd, 0xbe, 0xcc,
    0xcd, 0xce, 0xd9, 0xdd, 0xde, 0xec, 0xed, 0xee, 0xf9, 0xfd, 0xfe,
]) opcodeSize[opcode] = 3;
const instructions = {
    adc: [0x61, 0x65, 0x69, 0x6d, 0x71, 0x75, 0x79, 0x7d],
    and: [0x21, 0x25, 0x29, 0x2d, 0x31, 0x35, 0x39, 0x3d],
    asl: [0x06, 0x0a, 0x0e, 0x16, 0x1e],
    bcc: [0x90],
    bcs: [0xb0],
    beq: [0xf0],
    bit: [0x24, 0x2c],
    bmi: [0x30],
    bne: [0xd0],
    bpl: [0x10],
    brk: [0x00],
    bvc: [0x50],
    bvs: [0x70],
    clc: [0x18],
    cld: [0xd8],
    cli: [0x58],
    clv: [0xb8],
    cmp: [0xc1, 0xc5, 0xc9, 0xcd, 0xd1, 0xd5, 0xd9, 0xdd],
    cpx: [0xe0, 0xe4, 0xec],
    cpy: [0xc0, 0xc4, 0xcc],
    dec: [0xc6, 0xce, 0xd6, 0xde],
    dex: [0xca],
    dey: [0x88],
    eor: [0x41, 0x45, 0x49, 0x4d, 0x51, 0x55, 0x59, 0x5d],
    inc: [0xe6, 0xee, 0xf6, 0xfe],
    inx: [0xe8],
    iny: [0xc8],
    jmp: [0x4c, 0x6c],
    jsr: [0x20],
    lda: [0xa1, 0xa5, 0xa9, 0xad, 0xb1, 0xb5, 0xb9, 0xbd],
    ldx: [0xa2, 0xa6, 0xae, 0xb6, 0xbe],
    ldy: [0xa0, 0xa4, 0xac, 0xb4, 0xbc],
    lsr: [0x46, 0x4a, 0x4e, 0x56, 0x5e],
    nop: [0xea],
    ora: [0x01, 0x05, 0x09, 0x0d, 0x11, 0x15, 0x19, 0x1d],
    pha: [0x48],
    php: [0x08],
    pla: [0x68],
    plp: [0x28],
    rol: [0x26, 0x2a, 0x2e, 0x36, 0x3e],
    ror: [0x66, 0x6a, 0x6e, 0x76, 0x7e],
    rti: [0x40],
    rts: [0x60],
    sbc: [0xe1, 0xe5, 0xe9, 0xed, 0xf1, 0xf5, 0xf9, 0xfd],
    sec: [0x38],
    sed: [0xf8],
    sei: [0x78],
    sta: [0x81, 0x85, 0x8d, 0x91, 0x95, 0x99, 0x9d],
    stx: [0x86, 0x8e, 0x96],
    sty: [0x84, 0x8c, 0x94],
    tax: [0xaa],
    tay: [0xa8],
    tsx: [0xba],
    txa: [0x8a],
    txs: [0x9a],
    tya: [0x98],
};

function indexListing(rom, asm) {
    const [prg] = readNrom(rom);
    const source = readFileSync(asm, 'latin1').replace(/\r\n?/g, '\n').split('\n');
    let pc = null;
    const labels = [];
    const unknown = [];
    let mismatch = null;
    for (const [index, line] of source.entries()) {
        const lineNumber = index + 1;
        let code = line.split(';', 1)[0].trimEnd();
        if (!code.trim()) continue;
        const continuation = code.trim();
        if (pc !== null && continuation.startsWith('+')) {
            const count = [...continuation.matchAll(/\$[0-9a-fA-F]{2}/g)].length;
            if (count) pc += count;
            else unknown.push([lineNumber, code]);
            continue;
        }
        const label = /^([A-Za-z_][A-Za-z0-9_]*):/.exec(code);
        if (label) {
            if (pc === null) continue;
            labels.push([label[1], pc, lineNumber]);
            code = code.slice(label[0].length);
            if (!code.trim()) continue;
        }
        const directive = /^\s*\.(\w+)\s*(.*)$/.exec(code);
        if (directive) {
            const name = directive[1].toLowerCase();
            const argument = directive[2];
            if (name === 'org') {
                const address = /\$([0-9a-fA-F]+)/.exec(argument);
                if (!address) throw new Error('Unsupported .org directive: ' + argument);
                pc = parseInt(address[1], 16);
            } else if (pc !== null && ['db', 'byte'].includes(name)) {
                pc += dataSize(argument, 1);
            } else if (pc !== null && ['dw', 'word'].includes(name)) {
                pc += dataSize(argument, 2);
            } else if (pc !== null && name === 'hex') {
                pc += Math.floor(argument.replace(/[^0-9a-fA-F]/g, '').length / 2);
            } else if (!['index', 'mem'].includes(name)) {
                unknown.push([lineNumber, code]);
            }
            continue;
        }
        const instruction = /^\s+([A-Za-z]{3})(?:\s+.*)?$/.exec(code);
        if (!instruction) continue;
        if (pc === null || pc < 0x8000 || pc > 0xffff) {
            throw new Error('Instruction outside NROM PRG at line ' + lineNumber);
        }
        const opcode = prg[pc - 0x8000];
        const mnemonic = instruction[1].toLowerCase();
        if (!Object.hasOwn(instructions, mnemonic) || !instructions[mnemonic].includes(opcode)) {
            mismatch = [lineNumber, pc, mnemonic, opcode];
            break;
        }
        pc += opcodeSize[opcode];
    }
    return { labels, unknown, mismatch };
}

function generate(rom, asm, destination) {
    const result = indexListing(rom, asm);
    const digest = createHash('sha256').update(readFileSync(asm)).digest('hex');
    const rows = ['format=mysmb-smbdis-index-v1', 'listing-sha256=' + digest];
    for (const [name, address, line] of result.labels) {
        rows.push(hex(address, 4) + ' ' + name + ' line=' + line);
    }
    if (result.unknown.length) rows.push('unknown-directives=' + result.unknown.length);
    if (result.mismatch) {
        const [line, address, mnemonic, opcode] = result.mismatch;
        rows.push('mismatch=line=' + line + ',cpu=' + hex(address, 4) + ',mnemonic=' + mnemonic + ',opcode=' + hex(opcode, 2));
    }
    writeFileSync(destination, rows.join(process.platform === 'win32' ? '\r\n' : '\n') +
        (process.platform === 'win32' ? '\r\n' : '\n'), 'ascii');
    return result;
}

module.exports = { generate, indexListing, readNrom };
if (require.main === module) {
    try {
        const { values: args } = parseArgs({ options: { rom: { type: 'string' }, asm: { type: 'string' },
            output: { type: 'string' }, json: { type: 'boolean' } } });
        if (!args.rom || !args.asm || Boolean(args.json) === Boolean(args.output)) {
            throw new Error('Supply --rom, --asm and either --output or --json.');
        }
        if (args.json) {
            console.log(JSON.stringify(indexListing(args.rom, args.asm)));
        } else {
            const build = realpathSync(path.join(__dirname, '../build'));
            const output = path.resolve(args.output);
            const dir = path.dirname(output);
            const parent = realpathSync(dir);
            const relative = path.relative(build, parent);
            if (path.isAbsolute(relative) || relative.split(path.sep)[0] === '..' ||
                lstatSync(output, { throwIfNoEntry: false })?.isSymbolicLink()) {
                throw new Error('Symbol report must remain below build.');
            }
            generate(args.rom, args.asm, output);
        }
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
