'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { addresses, branchRanges, checkScope, coverage, nativeCheck, originalProgram, sameFiles,
    check, h, ranges, recorderDirectory, requireHits } = require('./snapshot_route_io.js');
const dynamic = ['vine-actor', 'coin-allocation', 'score-hud', 'power-up-actor'];
const configs = {
    'vine-setup': { cases: 16, start: 0xb91e, end: 0xb949, symbols: 'vine', count: 3, exe: 'vine' },
    'vine-actor': { cases: 42, start: 0xb94b, end: 0xb9ba, count: 6 },
    'coin-allocation': { cases: 48, start: 0xbb38, end: 0xbb96, count: 6 },
    'score-hud': { cases: 56, start: 0xbbfe, end: 0xbc49, nodes: {
        GiveOneCoin: 0xbbfe, CoinPoints: 0xbc22, AddToScore: 0xbc27, GetSBNybbles: 0xbc30,
        UpdateNumber: 0xbc36, NoZSup: 0xbc46 }, data: [0xbbf8, [0x17, 0x1d, 0x0b, 0x11, 2, 0x13]] },
    'power-up-init': { cases: 36, start: 0xbc49, end: 0xbc85, nodes: {
        SetupPowerUp: 0xbc49, PwrUpJmp: 0xbc60, StrType: 0xbc79, PutBehind: 0xbc7b } },
    'power-up-actor': { cases: 50, start: 0xbc85, end: 0xbceb, nodes: {
        PowerUpObjHandler: 0xbc85, ShroomM: 0xbcaa, GrowThePowerUp: 0xbcb3, ChkPUSte: 0xbcd2,
        RunPUSubs: 0xbcd8, ExitPUp: 0xbcea } },
};

function sameSet(actual, values, label) {
    check(actual.size === values.length && values.every(value => actual.has(value)), 'Wrong witness set: ' + label);
}

function witness(mode, number, ram, file, state) {
    switch (mode) {
    case 'vine-setup':
        check(ram[6] === 5 && ram[7] === 0, 'Wrong vine slot or return register');
        state.registrations.add(ram[8 + 0x398]);
        break;
    case 'coin-allocation':
        state.entries.add(ram[5] + ':' + ram[6] + ':' + ram[7]);
        state.slots.add(ram[2056 + 0x6b7]);
        if (ram[5] === 2) state.carries.add((ram[14] >> 4) & 1);
        break;
    case 'score-hud':
        state.entries.add(ram[5]);
        state.players.add(ram[8 + 0x753]);
        state.returns.add(ram[7]);
        break;
    case 'power-up-init':
        state.entries.add(ram[5]);
        state.slots.add(ram[6]);
        state.types.add(ram[8 + 0x39]);
        state.statuses.add(ram[8 + 0x756]);
        check(fs.readFileSync(file).equals(Buffer.from([77, 83, 54, 67, 1, 0, 0, 0])), 'Unexpected power-up child');
        break;
    case 'power-up-actor': {
        const calls = fs.readFileSync(file);
        check(calls.length >= 8 && calls.length >= 8 + calls[5] * 4098, 'Truncated power-up calls');
        for (const index of ranges(0, calls[5])) state.children.add(calls[8 + index * 4098]);
        if (number >= 44 && ram[2056 + 0x14] === 0) {
            if (number < 48) state.collected.push(number);
            else state.retired.push(number);
        }
        break;
    }
    }
}

function validateWitnesses(mode, state) {
    if (mode === 'vine-setup') sameSet(state.registrations, [0, 1, 2, 255], 'registrations');
    if (mode === 'coin-allocation') {
        sameSet(state.entries, ['1:0:0', '1:1:0', '2:0:0', '2:1:0'], 'coin entry');
        sameSet(state.slots, [6, 7, 8], 'allocated coin slots');
        sameSet(state.carries, [0, 1], 'setup carry');
    }
    if (mode === 'score-hud') {
        sameSet(state.entries, [1, 2, 3, 4], 'score entry');
        sameSet(state.players, [0, 1], 'current player');
    }
    if (mode === 'power-up-init') {
        sameSet(state.entries, [1, 2], 'initialization entry');
        sameSet(state.slots, [0, 1], 'block slot');
        sameSet(state.types, [0, 2, 3], 'power-up type');
        sameSet(state.statuses, [0, 1, 2], 'player status');
    }
    if (mode === 'power-up-actor') {
        sameSet(state.children, ranges(1, 11), 'power-up child');
        check(state.collected.length === 4 && state.retired.length === 2, 'Missing collection or retirement');
    }
}

function checks(directory, mode, config, branches, heightData, state) {
    const visits = new Map();
    const rows = [];
    const caller = dynamic.includes(mode);
    const at = name => path.join(directory, name);
    for (const number of ranges(0, config.cases)) {
        const record = (kind, ext) => at(kind + '-' + number + '.' + ext);
        const bin = record(mode, 'bin');
        const calls = record(mode, 'calls');
        const data = sameFiles([bin, record('coverage', 'bin')]);
        sameFiles([record(mode, 'msfr'), record('coverage', 'msfr'), record('unobserved', 'msfr')]);
        witness(mode, number, data, calls, state);
        coverage(record(mode, 'csv'), visits, branches);
        const native = [32, 64].map(bits => {
            if (caller) nativeCheck(at(mode + '-caller' + bits + '.exe'), [bin, calls], [0]);
            const result = nativeCheck(at((config.exe || mode) + '-check' + bits + '.exe'), [bin],
                caller ? [0, 1] : mode === 'vine-setup' ? [0] : undefined);
            if (mode === 'vine-setup') check(result.differences.trim() === 'height-data=' + heightData, 'Vine height differs');
            return { case: number, bits, ...result };
        });
        if (caller) check(native[0].exit === native[1].exit && native[0].differences === native[1].differences,
            number + ': widths disagree');
        rows.push(...native);
    }
    return { visits, rows };
}

function main(directory, mode, config, prg) {
    const heightData = prg.subarray(0x3949, 0x394b).toString('hex');
    if (config.data) {
        const [address, expected] = config.data;
        check(prg.subarray(address - 0x8000, address - 0x8000 + expected.length).equals(Buffer.from(expected)), 'Score tables differ');
    }
    const branches = branchRanges(prg, [[config.start, config.end]]);
    const nodes = config.nodes ?
        Object.fromEntries(Object.entries(config.nodes).map(([name, address]) => [name, h(address)])) :
        JSON.parse(fs.readFileSync(path.join(directory, (config.symbols || mode) + '-symbols.json'), 'utf8'));
    if (!config.nodes) check(Object.keys(nodes).length === config.count, 'Wrong number of source nodes');
    if (mode !== 'score-hud') checkScope(directory, Object.keys(nodes));
    const state = { registrations: new Set(), entries: new Set(), slots: new Set(), carries: new Set(), players: new Set(),
        returns: new Set(), types: new Set(), statuses: new Set(), children: new Set(), collected: [], retired: [] };
    const { visits, rows } = checks(directory, mode, config, branches, heightData, state);
    validateWitnesses(mode, state);
    const required = Object.entries(nodes).filter(([name]) => mode !== 'vine-setup' || name !== 'VineHeightData');
    requireHits(visits, required.map(([, value]) => parseInt(value, 16)), mode);
    for (const [pc, values] of branches) check(values.every(Boolean), 'Incomplete branch at ' + h(pc));
    const productionFailures = rows.filter(row => row.exit !== 0);
    const productionMatches = rows.length - productionFailures.length;
    const sorted = values => [...values].sort((a, b) => a - b);
    const common = { nodes, branches: addresses(branches) };
    let result;
    let summaryName = mode;
    if (mode === 'vine-setup') {
        summaryName = 'vine';
        result = { actualChecks: rows.length, persistentBytes: 1791, ...common,
            registrationCounts: sorted(state.registrations), heightData, substitutedChildren: false,
            limits: 'Setup entry/return and height binding only; growth consumer not certified.' };
        console.log('32 actual vine setup returns and both height bytes match; branch outcomes:', branches.size);
    } else if (mode === 'power-up-init') {
        result = { checks: rows.length, ramBytes: 2048, ...common, matches: productionMatches, failures: productionFailures,
            entries: sorted(state.entries), slots: sorted(state.slots), types: sorted(state.types), statuses: sorted(state.statuses) };
        console.log('Power-up initialization', productionMatches, '/72 matches;', addresses(branches));
    } else {
        result = { callerChecks: rows.length, persistentBytes: 1791, ...common, productionMatches, productionFailures };
        if (mode === 'power-up-actor') {
            Object.assign(result, { collected: state.collected, retired: state.retired });
            console.log('100 caller checks passed; actual-child', productionMatches, 'matches,', productionFailures.length,
                'failures; branches', branches.size);
        } else if (mode === 'score-hud') {
            Object.assign(result, { tables: { CoinTallyOffsets: 'BBF8', ScoreOffsets: 'BBFA', StatusBarNybbles: 'BBFC' },
                entries: sorted(state.entries), players: sorted(state.players), returnX: sorted(state.returns),
                limits: 'Scoped chain evidence; child algorithms and whole-game equivalence are not credited.' });
            console.log('112 caller checks pass; actual production', productionMatches, 'matches;',
                productionFailures.length, 'failures; branches', addresses(branches));
        } else {
            Object.assign(result, { wholeCallClaim: false,
                limits: 'Caller checks use observed original child returns; production failures remain failures.' });
            console.log(rows.length + ' ' + mode + ' caller checks pass; source branch outcomes:', branches.size);
            console.log('Actual production calls:', productionMatches, 'matches,', productionFailures.length, 'failures.');
        }
    }
    fs.writeFileSync(path.join(directory, summaryName + '-verified.json'), JSON.stringify(result, null, 2) + '\n');
    if (mode === 'power-up-init') check(!productionFailures.length, 'Power-up initialization mismatches remain');
}

try {
    const [mode, input, rom, ...extra] = process.argv.slice(2);
    check(Object.hasOwn(configs, mode) && input && rom && !extra.length,
        'Usage: node verify_collectible_snapshots.js <vine-setup|vine-actor|coin-allocation|score-hud|power-up-init|power-up-actor> <build-dir> <rom>');
    main(recorderDirectory(input), mode, configs[mode], originalProgram(rom));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
