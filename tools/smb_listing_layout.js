'use strict';

const { readFileSync } = require('node:fs');
const { mnemonics, modeByOpcode, sizeByMode } = require('./smb_6502_metadata.js');
const branches = new Set(['bcc', 'bcs', 'beq', 'bmi', 'bne', 'bpl', 'bvc', 'bvs']);
const accumulator = new Set(['asl', 'lsr', 'rol', 'ror']);
const opcodes = new Map();
for (const [mnemonic, values] of Object.entries(mnemonics)) {
    for (const value of values) opcodes.set(mnemonic + ':' + modeByOpcode[value], value);
}

function stripComment(line) {
    return line.split(';', 1)[0].trimEnd();
}

function parseValue(input, constants) {
    const text = input.trim();
    const expression = /^(.+?)([+-])\s*(\$[0-9a-fA-F]+|%[01]+|\d+)$/.exec(text);
    if (expression) {
        const base = parseValue(expression[1], constants);
        const delta = parseValue(expression[3], constants);
        if (base === undefined || delta === undefined) return undefined;
        return expression[2] === '+' ? base + delta : base - delta;
    }
    if (/^\$[\da-f]+$/i.test(text)) return Number.parseInt(text.slice(1), 16);
    if (/^%[01]+$/.test(text)) return Number.parseInt(text.slice(1), 2);
    if (/^\d+$/.test(text)) return Number(text);
    return constants.get(text);
}

function dataSize(argument, unit) {
    return argument.split(',').reduce((bytes, item) => {
        const token = item.trim();
        if (token.length >= 2 && token.startsWith('"') && token.endsWith('"')) {
            return bytes + (token.length - 2) * unit;
        }
        return bytes + (token ? unit : 0);
    }, 0);
}

function operandMode(mnemonic, input, constants) {
    let operand = input.trim();
    if (branches.has(mnemonic)) return 'rel';
    if (!operand) return accumulator.has(mnemonic) ? 'acc' : 'imp';
    if (operand.toLowerCase() === 'a') return 'acc';
    if (operand.startsWith('#')) return 'imm';
    if (operand.startsWith('(')) {
        if (operand.endsWith('),y')) return 'ind_y';
        if (operand.endsWith(',x)')) return 'ind_x';
        if (operand.endsWith(')')) return 'ind';
    }
    const suffix = /,([xy])$/i.exec(operand);
    const indexed = suffix ? '_' + suffix[1].toLowerCase() : '';
    if (suffix) operand = operand.slice(0, -2).trim();
    const value = parseValue(operand, constants);
    const page = value >= 0 && value <= 0xff && opcodes.has(mnemonic + ':zp' + indexed);
    return (page ? 'zp' : 'abs') + indexed;
}

function constantsFrom(lines) {
    const constants = new Map();
    for (let pass = 0; pass < 4; pass++) {
        let changed = false;
        for (const line of lines) {
            const definition = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/.exec(stripComment(line).trim());
            if (!definition) continue;
            const value = parseValue(definition[2], constants);
            if (value !== undefined && constants.get(definition[1]) !== value) {
                constants.set(definition[1], value);
                changed = true;
            }
        }
        if (!changed) break;
    }
    return constants;
}

function layout(file) {
    const lines = readFileSync(file, 'latin1').split(/\r\n|[\r\n]/);
    const constants = constantsFrom(lines);
    const labels = [];
    const instructions = [];
    const data = [];
    const unknown = [];
    let pc;
    for (const [index, raw] of lines.entries()) {
        const number = index + 1;
        let source = stripComment(raw);
        const trimmed = source.trim();
        if (!trimmed || /^[A-Za-z_][A-Za-z0-9_]*\s*=/.test(trimmed)) continue;
        if (pc !== undefined && trimmed.startsWith('+')) {
            const count = [...source.matchAll(/\$[0-9a-fA-F]{2}/g)].length;
            if (!count) unknown.push(number);
            else {
                data.push([pc, count, number]);
                pc += count;
            }
            continue;
        }
        const directive = /^\s*\.(\w+)\s*(.*)$/.exec(source);
        if (directive) {
            const [, rawName, argument] = directive;
            const name = rawName.toLowerCase();
            let count;
            if (name === 'org') pc = parseValue(argument, constants);
            else if (pc !== undefined && ['db', 'byte'].includes(name)) count = dataSize(argument, 1);
            else if (pc !== undefined && ['dw', 'word'].includes(name)) count = dataSize(argument, 2);
            else if (pc !== undefined && name === 'hex') count = Math.floor(argument.replace(/[^\da-f]/gi, '').length / 2);
            else if (!['index', 'mem'].includes(name)) unknown.push(number);
            if (count !== undefined) {
                data.push([pc, count, number]);
                pc += count;
            }
            continue;
        }
        const label = /^([A-Za-z_][A-Za-z0-9_]*):/.exec(source);
        if (label) {
            if (pc !== undefined) {
                labels.push([pc, label[1], number]);
                constants.set(label[1], pc);
            }
            source = source.slice(label[0].length);
        }
        const instruction = /^\s+([A-Za-z]{3})(?:\s+(.*?))?$/.exec(source);
        if (!instruction || pc === undefined) continue;
        const mnemonic = instruction[1].toLowerCase();
        const mode = operandMode(mnemonic, instruction[2] || '', constants);
        const opcode = opcodes.get(mnemonic + ':' + mode);
        if (opcode === undefined) unknown.push(number);
        else {
            instructions.push([pc, opcode, sizeByMode[mode], mnemonic, number]);
            pc += sizeByMode[mode];
        }
    }
    return { labels, instructions, data, unknown, constants: Object.fromEntries(constants) };
}

module.exports = { layout };
