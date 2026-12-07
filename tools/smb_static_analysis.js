'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { parseArgs } = require('node:util');
const { readNrom } = require('./smb_asm_index.js');
const { mnemonicByOpcode, modeByOpcode, sizeByMode } = require('./smb_6502_metadata.js');

const branches = new Set([0x10, 0x30, 0x50, 0x70, 0x90, 0xb0, 0xd0, 0xf0]);
const terminal = new Set([0, 0x40, 0x60]);
const range = (start, end) => Array.from({ length: end - start }, (_, index) => start + index);
const sorted = values => [...values].sort((a, b) => a - b);
const h = value => value.toString(16).toUpperCase().padStart(4, '0');
const cpu = address => address >= 0x8000 && address <= 0xffff;
const sha256 = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

function decode(prg, address) {
    const offset = address - 0x8000;
    if (!cpu(address) || offset >= prg.length) return null;
    const opcode = prg[offset];
    const mode = modeByOpcode[opcode];
    const mnemonic = mnemonicByOpcode[opcode];
    const size = sizeByMode[mode];
    if (!mnemonic || !size || offset + size > prg.length) return null;
    let operand = null;
    if (size === 2) operand = prg[offset + 1];
    else if (size === 3) operand = prg.readUInt16LE(offset + 1);
    if (mode === 'rel') operand = (address + 2 + prg.readInt8(offset + 1)) & 0xffff;
    return { address, opcode, mnemonic, mode, size, operand };
}

function directSuccessors({ address, size, opcode, operand }) {
    if (terminal.has(opcode) || opcode === 0x6c) return [];
    if (branches.has(opcode)) return [operand, address + size];
    return opcode === 0x4c ? [operand] : [address + size];
}

function controlFlow(prg, seeds) {
    const work = sorted(new Set(seeds));
    const instructions = new Map();
    const edges = new Set();
    const indirect = [];
    const invalid = new Set();
    for (let index = 0; index < work.length; index++) {
        const address = work[index];
        if (instructions.has(address) || !cpu(address)) continue;
        const entry = decode(prg, address);
        if (!entry) {
            invalid.add(address);
            continue;
        }
        instructions.set(address, entry);
        if (entry.opcode === 0x6c) indirect.push(address);
        if (entry.opcode === 0x20) {
            edges.add([address, entry.operand, 'call'].join(':'));
            work.push(entry.operand);
        }
        for (const target of directSuccessors(entry)) {
            if (!cpu(target)) continue;
            edges.add([address, target, branches.has(entry.opcode) ? 'branch' : 'flow'].join(':'));
            work.push(target);
        }
    }
    return { instructions, edges, indirect, invalid };
}

function jumpEngineTargets(prg, instructions) {
    const targets = new Set();
    const edges = new Set();
    const tables = [];
    for (const entry of instructions.values()) {
        if (entry.opcode !== 0x20 || entry.operand !== 0x8e04) continue;
        const offset = entry.address + entry.size - 0x8000;
        const entries = [];
        for (let index = 0; index < 64; index++) {
            const word = offset + index * 2;
            if (!cpu(word + 0x8000) || word + 1 >= prg.length) break;
            const target = prg.readUInt16LE(word);
            if (!cpu(target)) break;
            entries.push(target);
            targets.add(target);
            edges.add([entry.address, target, 'jump_engine'].join(':'));
        }
        if (entries.length) tables.push([entry.address, entries]);
    }
    return { targets, edges, tables };
}

function contiguousRanges(addresses) {
    const results = [];
    for (const address of sorted(addresses)) {
        const last = results.at(-1);
        if (last && last[1] === address - 1) last[1] = address;
        else results.push([address, address]);
    }
    return results;
}

function classifyAccess({ mode, operand, mnemonic }) {
    if (!['zp', 'zp_x', 'zp_y', 'abs', 'abs_x', 'abs_y'].includes(mode)) return null;
    let space = 'other';
    if (mode.startsWith('zp') || operand < 0x800) space = 'ram';
    else if (operand >= 0x2000 && operand <= 0x2007) space = 'ppu';
    else if (operand >= 0x4000 && operand <= 0x4017) space = 'apu_io';
    else if (operand >= 0x8000) space = 'prg';
    let direction = 'read';
    if (['sta', 'stx', 'sty'].includes(mnemonic)) direction = 'write';
    else if (['asl', 'dec', 'inc', 'lsr', 'rol', 'ror'].includes(mnemonic)) direction = 'read_write';
    return { space, direction, operand };
}

function listingClaims(prg, file) {
    let pc;
    let trusted = true;
    const result = { labels: [], code: new Set(), data: new Set(), mismatch: [], unknown: [] };
    const source = fs.readFileSync(file, 'latin1').split(/\r\n|[\r\n]/);
    for (const [index, line] of source.entries()) {
        const number = index + 1;
        let text = line.split(';', 1)[0].trimEnd();
        if (!text.trim()) continue;
        const directive = /^\s*\.(\w+)\s*(.*)$/.exec(text);
        if (directive) {
            const name = directive[1].toLowerCase();
            const argument = directive[2];
            const operands = argument.split(',').filter(value => value.trim()).length;
            let bytes;
            if (name === 'org') {
                const address = /\$([0-9a-fA-F]+)/.exec(argument);
                pc = address ? parseInt(address[1], 16) : undefined;
                trusted = true;
            } else if (pc !== undefined && ['db', 'byte'].includes(name)) bytes = operands;
            else if (pc !== undefined && ['dw', 'word'].includes(name)) bytes = 2 * operands;
            else if (pc !== undefined && name === 'hex') bytes = Math.floor(argument.replace(/[^0-9a-f]/gi, '').length / 2);
            else if (!['index', 'mem'].includes(name)) result.unknown.push(number);
            if (bytes !== undefined) {
                if (trusted && cpu(pc)) for (const value of range(pc, Math.min(pc + bytes, 0x10000))) result.data.add(value);
                pc += bytes;
            }
            continue;
        }
        const label = /^([A-Za-z_][A-Za-z0-9_]*):/.exec(text);
        if (label) {
            if (trusted && cpu(pc)) result.labels.push([pc, label[1]]);
            text = text.slice(label[0].length);
        }
        const operation = /^\s+([A-Za-z]{3})(?:\s+.*)?$/.exec(text);
        if (!operation || !cpu(pc)) continue;
        const entry = decode(prg, pc);
        if (!entry || entry.mnemonic !== operation[1].toLowerCase()) {
            result.mismatch.push([pc, number]);
            trusted = false;
        } else if (trusted) {
            for (const address of range(pc, pc + entry.size)) result.code.add(address);
        }
        pc += entry ? entry.size : 1;
    }
    return result;
}

function analyze(prg, listing) {
    const vectors = { nmi: prg.readUInt16LE(0x7ffa), reset: prg.readUInt16LE(0x7ffc), irq: prg.readUInt16LE(0x7ffe) };
    const claims = listing ? listingClaims(prg, listing) :
        { labels: [], code: new Set(), data: new Set(), mismatch: [], unknown: [] };
    const seeds = [...Object.values(vectors), ...claims.labels.filter(([address]) => claims.code.has(address)).map(([address]) => address)];
    let cfg = controlFlow(prg, seeds);
    let dispatch;
    const jumpEdges = new Set();
    for (;;) {
        dispatch = jumpEngineTargets(prg, cfg.instructions);
        for (const edge of dispatch.edges) jumpEdges.add(edge);
        const additions = [...dispatch.targets].filter(address => !cfg.instructions.has(address) && !cfg.invalid.has(address));
        if (!additions.length) break;
        cfg = controlFlow(prg, [...cfg.instructions.keys(), ...cfg.invalid, ...additions]);
    }
    for (const edge of jumpEdges) cfg.edges.add(edge);
    const code = new Set(claims.code);
    const access = new Map();
    const operandBases = new Map();
    const callTargets = new Map();
    for (const entry of cfg.instructions.values()) {
        for (const address of range(entry.address, entry.address + entry.size)) code.add(address);
        const operand = classifyAccess(entry);
        if (operand) {
            const key = operand.space + '-' + operand.direction;
            access.set(key, (access.get(key) || 0) + 1);
            if (!operandBases.has(operand.space)) operandBases.set(operand.space, new Set());
            operandBases.get(operand.space).add(operand.operand);
        }
        if (entry.opcode === 0x20) callTargets.set(entry.operand, (callTargets.get(entry.operand) || 0) + 1);
    }
    const data = new Set([...claims.data].filter(address => address < 0xfffa && !code.has(address)));
    const unresolved = new Set(range(0x8000, 0xfffa).filter(address => !code.has(address) && !data.has(address)));
    const labels = new Map();
    for (const [address, label] of claims.labels) {
        if (!labels.has(address)) labels.set(address, []);
        labels.get(address).push(label);
    }
    return { ...cfg, vectors, code, data, unresolved, access, operandBases, callTargets, labels,
        dispatchTables: dispatch.tables, listingClaimCount: claims.code.size,
        listingMismatch: claims.mismatch, listingUnknown: claims.unknown };
}

function emit(result, digest, output) {
    const missing = contiguousRanges(result.unresolved);
    const rows = [
        'format=mysmb-static-analysis-v1', 'rom-sha256=' + digest, 'prg-bytes=32768',
        ...Object.entries(result.vectors).map(([name, address]) => 'vector-' + name + '=' + h(address)),
        'code-bytes=' + result.code.size, 'data-bytes=' + result.data.size, 'vector-bytes=6',
        'unclassified-bytes=' + result.unresolved.size, 'decoded-instructions=' + result.instructions.size,
        'cfg-edges=' + result.edges.size, 'jump-engine-tables=' + result.dispatchTables.length,
        'jump-engine-targets=' + new Set(result.dispatchTables.flatMap(([, entries]) => entries)).size,
        'indirect-jumps=' + result.indirect.length, 'invalid-opcode-frontiers=' + result.invalid.size,
        'listing-matched-code-bytes=' + result.listingClaimCount,
        'listing-mismatch-sites=' + result.listingMismatch.length,
        'listing-unknown-directives=' + result.listingUnknown.length,
        'code-ranges=' + contiguousRanges(result.code).length, 'data-ranges=' + contiguousRanges(result.data).length,
        'unclassified-ranges=' + missing.length,
    ];
    for (const key of [...result.access.keys()].sort()) rows.push('access-' + key + '=' + result.access.get(key));
    for (const key of [...result.operandBases.keys()].sort()) rows.push('operand-bases-' + key + '=' + result.operandBases.get(key).size);
    const targets = [...result.callTargets].sort(([a, ac], [b, bc]) => bc - ac || a - b).slice(0, 64);
    const names = addr => (result.labels.get(addr) || []).slice().sort().join(',') || 'none';
    const id = (value, length) => String(value).padStart(length, '0');
    for (const [i, [addr, count]] of targets.entries()) {
        rows.push('call-target-' + id(i, 2) + '=' + h(addr) + ',count=' + count + ',label=' + names(addr));
    }
    for (const [i, addr] of sorted(result.indirect).entries()) {
        rows.push('indirect-jump-' + id(i, 2) + '=' + h(addr) + ',label=' + names(addr));
    }
    for (const [i, [addr, entries]] of result.dispatchTables.entries()) {
        rows.push('jump-engine-table-' + id(i, 2) + '=callsite:' + h(addr) + ',entries:' + entries.length);
    }
    for (const [i, [addr, line]] of result.listingMismatch.slice(0, 128).entries()) {
        rows.push('listing-mismatch-' + id(i, 3) + '=cpu:' + h(addr) + ',line:' + line);
    }
    for (const [i, [first, end]] of missing.entries()) {
        rows.push('unclassified-range-' + id(i, 3) + '=cpu:' + h(first) + '-' + h(end) + ',bytes:' + (end - first + 1));
    }
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, rows.join('\n') + '\n', 'ascii');
}

if (require.main === module) {
    try {
        const { values: { rom, listing, output } } = parseArgs({ options: {
            rom: { type: 'string' }, listing: { type: 'string' }, output: { type: 'string' },
        } });
        if (!rom || !output) throw new Error('Required: --rom <file> --output <file>; optional --listing <file>');
        const [prg] = readNrom(rom);
        emit(analyze(prg, listing), sha256(rom), output);
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}

module.exports = { analyze, decode, contiguousRanges, emit, sha256 };
