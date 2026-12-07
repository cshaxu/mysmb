'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { decode } = require('../../../tools/smb_static_analysis.js');
const { check, counts, hex, ranges, recorderDirectory, requireHits } = require('./area/area_route_records.js');

const h = value => '0x' + hex(value);
const addresses = values => Object.fromEntries([...values].map(([key, value]) => [h(key), value]));

function originalProgram(file) {
    const image = fs.readFileSync(file);
    check(image.subarray(0, 4).equals(Buffer.from([78, 69, 83, 26])) && image[4] === 2 &&
        !(image[6] & 4), 'Expected untrained two-bank iNES PRG');
    return image.subarray(16, 32784);
}

function sameFiles(files) {
    const [original, ...others] = files.map(file => fs.readFileSync(file));
    check(others.every(bytes => bytes.equals(original)), 'Recorder output differs: ' + files.join(', '));
    return original;
}

function coverage(file, visits, branches) {
    for (const [pc, hits] of counts(file, 'pc', 'hits')) visits.set(pc, (visits.get(pc) || 0) + hits);
    for (const [index, column] of ['fallthrough2', 'other'].entries()) {
        for (const [pc, hits] of counts(file, 'pc', column)) {
            if (branches.has(pc)) branches.get(pc)[index] += hits;
        }
    }
}

function branchRanges(prg, segments) {
    const branches = new Map();
    for (const [start, end] of segments) {
        let pc = start;
        while (pc < end) {
            const entry = decode(prg, pc);
            check(entry, 'Invalid instruction at ' + h(pc));
            if (entry.mode === 'rel') branches.set(pc, [0, 0]);
            pc += entry.size;
        }
        check(pc === end, 'Wrong instruction boundary at ' + h(end));
    }
    return branches;
}

function checkScope(directory, names) {
    const actual = new Set(JSON.parse(fs.readFileSync(path.join(directory, 'node-admission.json'), 'utf8')).scope);
    check(actual.size === names.length && names.every(name => actual.has(name)), 'Wrong admitted node scope');
}

function nativeCheck(exe, args, accepted, timeout = 10000) {
    const result = spawnSync(exe, args, { encoding: 'utf8', timeout, windowsHide: true });
    if (result.error) throw result.error;
    check(result.status !== null && (!accepted || accepted.includes(result.status)), path.basename(exe) + ' exited with ' + result.status + ': ' + result.stderr);
    return { exit: result.status, differences: result.stdout.replace(/\r\n?/g, '\n') };
}

module.exports = { addresses, branchRanges, checkScope, coverage, nativeCheck, originalProgram, sameFiles,
    check, h, ranges, recorderDirectory, requireHits };
