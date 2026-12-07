'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { addresses, branchRanges, checkScope, coverage, nativeCheck, originalProgram, sameFiles,
    check, h, ranges, recorderDirectory, requireHits } = require('../snapshot_route_io.js');

const modes = {
    control: { spans: [[0xb0e9, 0xb1c7]], branches: 23, nodes: 13, cases: 50, exe: 'boundary' },
    transition: { spans: [[0xb1c7, 0xb233]], branches: 6, nodes: 11, cases: 28, count: 'six' },
    modes: { spans: [[0xb233, 0xb2a4]], branches: 8, nodes: 14, cases: 22, count: 'eight' },
    'end-level': { spans: [[0xb2a4, 0xb2c2], [0xb2ca, 0xb329]], branches: 9, nodes: 10, cases: 29, count: 'nine' },
};

function checkEndLevel(prg, number, snapshot) {
    const world = Math.floor((number - 12) / 2);
    check(snapshot[8 + 0x75f] === world &&
        snapshot[8 + 0x748] === prg[0x32c2 + world] - Number(number % 2 === 0),
    number + ': missing Hidden1UpCoinAmts threshold witness');
}

function verify(directory, mode, config, prg, branches) {
    const at = name => path.join(directory, name);
    const hits = new Map();
    const failures = [];
    let productionMatches = 0;
    for (const number of ranges(0, config.cases)) {
        const file = suffix => at(mode + '-' + number + '.' + suffix);
        const snapshot = sameFiles([file('bin'), at('coverage-' + number + '.bin')]);
        sameFiles([file('msfr'), at('coverage-' + number + '.msfr'), at('unobserved-' + number + '.msfr')]);
        coverage(file('csv'), hits, branches);
        if (mode === 'end-level' && number >= 12 && number < 28) checkEndLevel(prg, number, snapshot);
        for (const bits of [32, 64]) {
            nativeCheck(at(mode + '-caller' + bits + '.exe'), [file('bin'), file('calls')], [0]);
            const actual = nativeCheck(at(mode + '-' + (config.exe || 'check') + bits + '.exe'), [file('bin')], [0, 1]);
            if (actual.exit === 0) productionMatches++;
            else failures.push({ case: number, bits, ...actual });
        }
    }
    return { hits, productionMatches, productionFailures: failures };
}

function main(directory, mode, config, prg) {
    const branches = branchRanges(prg, config.spans);
    check(branches.size === config.branches, 'Unexpected number of decoded branches');
    const nodes = JSON.parse(fs.readFileSync(path.join(directory, mode + '-symbols.json'), 'utf8'));
    check(Object.keys(nodes).length === config.nodes, 'Wrong source-node count');
    checkScope(directory, Object.keys(nodes));
    const { hits, productionMatches, productionFailures } = verify(directory, mode, config, prg, branches);
    const required = Object.entries(nodes).filter(([name]) => mode !== 'end-level' || name !== 'Hidden1UpCoinAmts');
    requireHits(hits, required.map(([, address]) => parseInt(address, 16)), mode);
    for (const [pc, values] of branches) check(values.every(Boolean), 'Incomplete branch at ' + h(pc));
    const callerChecks = config.cases * 2;
    const result = { callerChecks, persistentBytes: 1784, branches: addresses(branches), nodes,
        productionMatches, productionFailures, wholeCallClaim: false,
        limits: 'Caller checks use observed original child returns; production failures remain failures.' };
    fs.writeFileSync(path.join(directory, mode + '-verified.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(callerChecks + ' caller checks pass; all ' + (config.count || config.branches) +
        ' source branches have both outcomes.');
    console.log('Actual production calls:', productionMatches, 'matches,', productionFailures.length, 'failures.');
}

try {
    const [mode, input, rom, ...extra] = process.argv.slice(2);
    check(Object.hasOwn(modes, mode) && input && rom && !extra.length,
        'Usage: node verify_player_state_snapshots.js <control|transition|modes|end-level> <build-dir> <rom>');
    main(recorderDirectory(input), mode, modes[mode], originalProgram(rom));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
