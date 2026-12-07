'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { parseArgs } = require('node:util');
const { ranges, excluded, check, hex, counts, readFrames, compareRam, recorderDirectory } =
    require('./area/area_route_records.js');

const matrices = {
    dispatch: {
        family: 31, limit: 2000000,
        cases: { 'game-entry': [0, 1, 2, 3], 'engine-tail': [0, 2, 3], scroll: [0, 5, 19], entrance: [0, 7, 18] },
        joins: [0xaedc, 0xaeea, 0xaefe, 0xaf93, 0xb04a, 0xb069],
    },
    player: {
        family: 32, limit: 4000000,
        cases: { control: [0, 5], transition: [0, 6, 14, 26], modes: [0, 2, 5, 7, 10, 13, 18],
            'end-level': [0, 2, 4, 12, 13, 28], movement: [0, 19, 27, 37, 109] },
        joins: [0xb04a, 0xb0e9, 0xb1c7, 0xb1e5, 0xb233, 0xb245, 0xb269, 0xb27d, 0xb288,
            0xb2a4, 0xb2ca, 0xb315, 0xb329, 0xb3cf, 0xb450, 0xb58f, 0xb5cc],
    },
};
const address = value => '0x' + hex(value);
const sha256 = data => createHash('sha256').update(data).digest('hex');

function launch(exe, args, showOutput = false) {
    const run = spawnSync(exe, args.map(String), {
        timeout: 20000, stdio: ['ignore', showOutput ? 'inherit' : 'ignore', 'inherit'],
    });
    if (run.error) throw run.error;
    check(run.status === 0, path.basename(exe) + ' exited with ' + run.status);
}

function sizeOf(directory, match, recursive = false) {
    return fs.readdirSync(directory, { withFileTypes: true }).reduce((total, entry) => {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) return total + (recursive ? sizeOf(file, match, true) : 0);
        return total + (match(entry.name) ? fs.statSync(file).size : 0);
    }, 0);
}

function writesJson(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

function compareFrames(original, native) {
    return original.map((a, frame) => {
        const b = native[frame];
        const ramAddresses = [];
        let outputDifferences = 0;
        for (let i = 8; i < 2048; i++) {
            if ((i < 256 || i >= 512) && a[i + 4] !== b[i + 4]) ramAddresses.push(address(i));
        }
        for (let i = 2052; i < a.length; i++) {
            if (a[i] !== b[i]) outputDifferences++;
        }
        return { frame, ramDifferences: ramAddresses.length, ramAddresses, outputDifferences };
    });
}

function matrix(directory, rom, mode) {
    const config = matrices[mode];
    const at = name => path.join(directory, name);
    const routes = [];
    for (const [family, cases] of Object.entries(config.cases)) {
        for (const number of cases) {
            const name = family + '-' + number;
            const fixture = '--fixture=t' + (family === 'movement' ? 33 : config.family) + '-' + family + '=' + number;
            const originalFile = at('cross-' + name + '.msfr');
            const coverage = at('cross-' + name + '.csv');
            launch(at('reference.exe'), [rom, originalFile, 4, 0, '--warmup=1', fixture, '--pc-coverage=' + coverage]);
            const original = readFrames(originalFile, 'rom', 4);
            const comparisons = [];
            const widths = [32, 64].map(bits => {
                const file = at('cross-' + name + '-' + bits + '.msfr');
                launch(at('native' + bits + '.exe'), [file, 4, 0, 1, '--warmup=1', fixture, '--bootstrap-title', '0:0']);
                comparisons.push({ bits, frames: compareFrames(original, readFrames(file, 'native', 4)) });
                return fs.readFileSync(file);
            });
            check(widths[0].equals(widths[1]), name + ': native width divergence');
            const hits = counts(coverage, 'pc', 'hits');
            const originalJoins = Object.fromEntries(config.joins.map(pc => [address(pc), hits.get(pc) || 0]));
            routes.push({ route: name, widthIdentical: true, originalJoins, comparisons });
            const first = comparisons[0].frames[0];
            console.log(name, 'widths identical; first frame RAM/output deltas', first.ramDifferences, first.outputDifferences);
        }
    }
    const rawBytes = sizeOf(directory, name => /\.(bin|msfr|csv|calls)$/.test(name));
    check(rawBytes <= config.limit, 'Matrix evidence size limit exceeded');
    if (mode === 'player') {
        check(routes.length === 24 && config.joins.every(pc => routes.some(row => row.originalJoins[address(pc)] > 0)),
            'Player matrix missed original joins');
    }
    writesJson(at('cross-chain.json'), { routes, rawBytes, fullGameClaim: false });
    console.log('Raw evidence bytes', rawBytes);
}

function areaScene(options, reference, output, family, subtask, routeCount, referenceHashes) {
    const source = path.join(reference, 'm2-t30-s' + subtask);
    const target = path.join(output, family);
    fs.mkdirSync(target, { recursive: true });
    for (const number of ranges(0, routeCount)) {
        const samples = family === 'ground' && number === 22 ? 257 : 129;
        for (const file of ['rom-' + number + '.msfr', 'pc-' + number + '.txt', 'reads-' + number + '.csv']) {
            const origin = path.join(source, file);
            const bytes = fs.readFileSync(origin);
            referenceHashes[path.relative(reference, origin)] = sha256(bytes);
            fs.writeFileSync(path.join(target, file), bytes);
        }
        launch(options.recorder, [path.join(target, 'native-' + number + '.msfn'), samples, 0, 1, '--warmup=1',
            '--fixture=t30-' + family + '-scene=' + number, '--bootstrap-title']);
    }
    launch(process.execPath, [path.join(__dirname, 'area', 'verify_area_routes.js'), 'scene', target,
        '--family', family, '--rom', options.rom, '--asm', options.asm], true);
    const summary = JSON.parse(fs.readFileSync(path.join(target, 'route-summary.json'), 'utf8'));
    return { family, routes: routeCount, samples: summary.samples, bytes: summary.bytesBoundAndConsumed };
}

function areaMatrix(options) {
    const reference = recorderDirectory(options.references);
    const requested = path.resolve(options.output);
    const build = fs.realpathSync(path.join(__dirname, '../../../build'));
    const relative = path.relative(build, requested);
    check(relative && !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..', 'Output must be below build');
    let ancestor = requested;
    while (!fs.existsSync(ancestor)) ancestor = path.dirname(ancestor);
    if (ancestor !== build) recorderDirectory(ancestor);
    fs.mkdirSync(requested, { recursive: true });
    const output = recorderDirectory(requested);
    const referenceHashes = {};
    const families = [['castle', 16, 7], ['ground', 17, 23], ['underground', 18, 3], ['water', 19, 3]];
    const sceneFamilies = families.map(([family, subtask, count]) =>
        areaScene(options, reference, output, family, subtask, count, referenceHashes));
    const target = path.join(output, 'pointers');
    fs.mkdirSync(target, { recursive: true });
    for (const number of ranges(0, 71)) {
        const count = number === 70 ? 1 : 2;
        const original = path.join(reference, 'm2-t30-s14', 'rom-' + number + '.msfr');
        const native = path.join(target, 'native-' + number + '.msfn');
        launch(options.recorder, [native, count, 0, 1, '--warmup=1', '--fixture=t30-area-pointer=' + number]);
        const frames = readFrames(native, 'native', count);
        for (const [index, frame] of readFrames(original, 'rom', count).entries()) {
            compareRam(frame.subarray(4, 2052), frames[index].subarray(4, 2052), offset => excluded.has(offset), number);
        }
        referenceHashes[path.relative(reference, original)] = sha256(fs.readFileSync(original));
    }
    const rawBytes = sizeOf(output, name => /\.msf/.test(name), true);
    check(rawBytes < 45000000, 'Area evidence size limit exceeded');
    writesJson(path.join(output, 'summary.json'), {
        sceneFamilies, sceneSamples: sceneFamilies.reduce((sum, family) => sum + family.samples, 0),
        pointerRoutes: 71, pointerSamples: 141, rawBytes, recorderSha256: sha256(fs.readFileSync(options.recorder)),
        referenceHashes,
        limits: 'Scenes: original persistent RAM and full output. Pointers: original persistent RAM only; the fixture does not establish renderer caller state.',
    });
    console.log('Area integration: 36 scene routes, 71 pointer/terminal routes passed');
}

try {
    const [mode, ...args] = process.argv.slice(2);
    if (mode === 'area') {
        const options = Object.fromEntries(['recorder', 'references', 'output', 'rom', 'asm'].map(key =>
            [key, { type: 'string' }]));
        const { values } = parseArgs({ args, options });
        for (const key of Object.keys(options)) check(values[key], 'Missing --' + key);
        values.recorder = path.resolve(values.recorder);
        areaMatrix(values);
    } else {
        check(Object.hasOwn(matrices, mode) && args.length === 2,
            'Usage: node verify_cross_chain_regression.js <dispatch|player> <build-dir> <rom>, or area with named arguments');
        matrix(recorderDirectory(args[0]), path.resolve(args[1]), mode);
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
