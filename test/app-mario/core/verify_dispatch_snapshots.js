'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { counts } = require('./area/area_route_records.js');
const { addresses, nativeCheck, originalProgram, sameFiles, check, h, ranges,
    recorderDirectory, requireHits } = require('./snapshot_route_io.js');

const configurations = {
    scroll: {
        nodes: { ScrollHandler: 0xaf93, ChkNearMid: 0xafba, ScrollScreen: 0xafc4,
            InitScrlAmt: 0xaffb, ChkPOffscr: 0xb000, KeepOnscr: 0xb013, InitPlatScrl: 0xb02e, GetScreenPosition: 0xb038 },
        branches: [0xafa0, 0xafa7, 0xafac, 0xafb2, 0xafb7, 0xafbf, 0xb00a, 0xb011, 0xb028],
        cases: 24,
    },
    entrance: {
        nodes: { PlayerEntrance: 0xb069, ChkBehPipe: 0xb083, IntroEntr: 0xb08d, EntrMode2: 0xb09b,
            VineEntr: 0xb0ac, OffVine: 0xb0c7, PlayerRdy: 0xb0d3, ExitEntr: 0xb0e5, AutoControlPlayer: 0xb0e6 },
        branches: [0xb06e, 0xb076, 0xb07d, 0xb081, 0xb086, 0xb093, 0xb09e, 0xb0a9, 0xb0b1, 0xb0bb, 0xb0d1],
        cases: 22,
    },
};

function checkVectors(directory, prg, mode) {
    if (mode === 'scroll') {
        check(prg.subarray(0x3034, 0x3038).equals(Buffer.from([0, 16, 1, 2])), 'Wrong scroll table');
        return;
    }
    const targets = [0x9131, 0xb1c7, 0xb206, 0xb1e5, 0xb2a4, 0xb2ca, 0x91cd, 0xb069,
        0xb0e9, 0xb233, 0xb245, 0xb269, 0xb27d];
    for (const [index, target] of targets.entries()) {
        check(prg.readUInt16LE(0x304f + 2 * index) === target, index + ': wrong entrance vector');
        requireHits(counts(path.join(directory, 'vector-' + index + '.csv'), 'pc', 'hits'), [0xb04a, target], index);
    }
}

function readCoverage(file, visits, branches, prg) {
    const falls = counts(file, 'pc', 'fallthrough2');
    const taken = counts(file, 'pc', 'other');
    for (const [pc, hits] of counts(file, 'pc', 'hits')) {
        if (!hits) continue;
        visits.set(pc, (visits.get(pc) || 0) + hits);
        if (!branches.has(pc)) continue;
        check([0x10, 0x30, 0x50, 0x70, 0x90, 0xb0, 0xd0, 0xf0].includes(prg[pc - 0x8000]),
            'Wrong source branch at ' + h(pc));
        branches.get(pc)[0] += falls.get(pc);
        branches.get(pc)[1] += taken.get(pc);
    }
}

function scrollWitness(data, number) {
    check(data.length === 4104 && data.subarray(0, 8).equals(Buffer.from([77, 83, 83, 67, 1, 0, 0, 0])),
        'Invalid scroll snapshot');
    if (number === 4 || number === 5) check(data[8 + 0x6ff] === 0x80 &&
        data[2056 + 0x775] === (number === 4 ? 0x7f : 0x80), 'Wrong scroll high-bit witness');
    if (number >= 20) check(data[2056] === 0x7f && data[2056 + 0x6d] === 0xff && data[2056 + 0x86] === 0xff,
        'Wrong negative scroll witness');
}

function verify(directory, mode, config, prg) {
    checkVectors(directory, prg, mode);
    const visits = new Map();
    const branches = new Map(config.branches.map(pc => [pc, [0, 0]]));
    const snapshots = [];
    const production = [];
    const scroll = mode === 'scroll';
    const at = file => path.join(directory, file);
    for (const number of ranges(0, config.cases)) {
        const record = (name, ext) => at(name + '-' + number + '.' + ext);
        const traces = [record(mode, 'msfr'), record('unobserved', 'msfr')];
        if (!scroll) traces.push(record('children', 'msfr'));
        sameFiles(traces);
        const bin = record(mode, 'bin');
        if (scroll) {
            const data = fs.readFileSync(bin);
            scrollWitness(data, number);
            snapshots.push({ case: number, sha256: createHash('sha256').update(data).digest('hex') });
        } else {
            sameFiles([bin, record('children', 'bin')]);
        }
        readCoverage(record(mode, 'csv'), visits, branches, prg);
        for (const bits of [32, 64]) {
            if (!scroll) nativeCheck(at('entrance-caller' + bits + '.exe'), [bin, record('children', 'calls')], [0]);
            const actual = nativeCheck(at(mode + '-check' + bits + '.exe'), [bin], scroll ? [0] : [0, 1]);
            production.push({ case: number, bits, ...actual });
        }
    }
    requireHits(visits, Object.values(config.nodes), mode);
    for (const [pc, hits] of branches) check(hits.every(Boolean), 'Incomplete branch at ' + h(pc));
    const common = { persistentBytes: 1784, branches: addresses(branches) };
    if (scroll) {
        console.log('Ten labels: original tables and both outcomes of all nine branches; 48 native matches.');
        return { nodes: [...Object.keys(config.nodes), 'X_SubtracterData', 'OffscrJoypadBitsData'],
            originalEntries: 24, nativeChecks: 48, ...common, snapshots, wholeFrameClaim: false,
            limits: 'Scroll chain only; upstream player physics and GetXOffscreenBits family retain separate proof status.' };
    }
    const productionFailures = production.filter(row => row.exit !== 0);
    const productionMatches = production.length - productionFailures.length;
    console.log('13 original vector targets; 11 branches with both outcomes; 44 caller checks pass.');
    console.log('Production whole-call:', productionMatches, 'matches,', productionFailures.length, 'failures retained.');
    return { nodes: ['GameRoutines', ...Object.keys(config.nodes)], originalSelectors: 13, originalEntrances: 22,
        callerChecks: 44, ...common, productionMatches, productionFailures, wholeCallClaim: false,
        limits: 'Caller-only proof uses original executed child returns. Native child failures remain failures; no completion credit for those children.' };
}

try {
    const [mode, input, rom, ...extra] = process.argv.slice(2);
    check(Object.hasOwn(configurations, mode) && input && rom && !extra.length,
        'Usage: node verify_dispatch_snapshots.js <scroll|entrance> <build-dir> <rom>');
    const directory = recorderDirectory(input);
    const result = verify(directory, mode, configurations[mode], originalProgram(rom));
    fs.writeFileSync(path.join(directory, mode + '-verified.json'), JSON.stringify(result, null, 2) + '\n');
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
