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

const { mnemonics: instructions, sizeByMode, modeByOpcode } = require('./smb_6502_metadata.js');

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
        pc += sizeByMode[modeByOpcode[opcode]];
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
