'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');
const { isDeepStrictEqual, parseArgs } = require('node:util');

const profiles = [0, 1, 2, 3, 6, 7];
const caches = [{ bit: 1, name: 'A', bytes: 8192 }, { bit: 2, name: 'B', bytes: 63488 },
    { bit: 4, name: 'C', bytes: 61440 }];
const phases = ['title', 'gameplay'];
const stages = ['prepare', 'compose', 'publish'];
const timed = [...stages, ...stages.map(stage => 'raw_' + stage)];
const margins = [...stages, 'total', 'raw_total'];
const recordBytes = 32 + 2048 + 61440;

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function hash(data) {
    return createHash('sha256').update(data).digest('hex');
}

function sum(values) {
    return values.reduce((total, value) => total + value, 0);
}

function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function fields(line) {
    const fields = {};
    for (const cell of line.trim().split(/\s+/)) {
        const match = /^([^=]+)=([+-]?\d+)$/.exec(cell);
        check(match && Number.isSafeInteger(Number(match[2])), 'Invalid timing field: ' + cell);
        fields[match[1]] = Number(match[2]);
    }
    return fields;
}

function readTiming(file, mask) {
    const lines = fs.readFileSync(file, 'utf8').replace(/\r?\n$/, '').split(/\r?\n/);
    check(lines.length === 18, 'Expected header, 16 frames and completion');
    const header = fields(lines[0]);
    check(header.mask === mask && header.PIT_HZ === 1193182, 'Wrong mask or PIT scale');
    const rows = lines.slice(1, -1).map(fields);
    const final = fields(lines[17].replace(/^done /, ''));
    check(final.title === 8 && final.gameplay === 8 && final.submitted === 32 &&
        final.bytes === 32 * 61440, 'Incomplete warmed route');
    check(rows.every((row, index) => row.phase === Math.floor(index / 8)), 'Wrong phase ordering');
    check(rows.every(row => stages.every(stage => row[stage] >= 0 && row[stage] <= row['raw_' + stage])),
        'Invalid raw/calibrated clock costs');
    check(Number.isSafeInteger(header.overhead) && Number.isSafeInteger(final.ticks), 'Missing timing metadata');
    const report = { mask, clock_overhead_ticks: header.overhead, logical_ticks: final.ticks,
        submitted_frames: 32, submitted_bytes: final.bytes, phases: {} };
    for (const [phase, name] of phases.entries()) {
        const subset = rows.filter(row => row.phase === phase);
        const costs = Object.fromEntries(timed.map(key => [key,
            sum(subset.map(row => row[key])) / subset.length * 1000 / 1193182]));
        costs.total = sum(stages.map(key => costs[key]));
        costs.raw_total = sum(stages.map(key => costs['raw_' + key]));
        report.phases[name] = costs;
    }
    return report;
}

function summarize(rows) {
    const grouped = new Map();
    for (const row of rows) {
        if (!grouped.has(row.mask)) grouped.set(row.mask, new Map());
        grouped.get(row.mask).set(row.repeat, row);
    }
    const data = {};
    for (const [mask, repeatMap] of grouped) {
        const repeats = [...repeatMap.values()];
        const size = sum(caches.filter(cache => mask & cache.bit).map(cache => cache.bytes));
        const profile = { cache_bytes: size, phases: {} };
        for (const phase of phases) {
            profile.phases[phase] = {};
            for (const key of Object.keys(repeats[0].phases[phase])) {
                const values = repeats.map(row => row.phases[phase][key]);
                profile.phases[phase][key] = { median: median(values), min: Math.min(...values), max: Math.max(...values) };
            }
        }
        data[mask] = profile;
    }
    const pairs = [];
    for (const { bit, name, bytes } of caches) {
        for (const without of profiles) {
            const withCache = without | bit;
            if ((without & bit) || !grouped.has(withCache) || !grouped.has(without)) continue;
            const left = grouped.get(without);
            const right = grouped.get(withCache);
            const matched = [...left.keys()].filter(repeat => right.has(repeat));
            check(matched.length, 'No matching repeats for cache pair');
            const pair = { cache: name, without, with: withCache, added_KiB: bytes / 1024, phases: {} };
            for (const phase of phases) {
                const costs = {};
                for (const key of margins) {
                    const saved = matched.map(repeat =>
                        left.get(repeat).phases[phase][key] - right.get(repeat).phases[phase][key]);
                    costs[key + '_saved_ms'] = median(saved);
                    costs[key + '_saved_range'] = [Math.min(...saved), Math.max(...saved)];
                }
                costs.saved_ms_per_KiB = costs.total_saved_ms / pair.added_KiB;
                pair.phases[phase] = costs;
            }
            pairs.push(pair);
        }
    }
    return { profiles: data, margins: pairs };
}

function label(mask) {
    return caches.filter(cache => mask & cache.bit).map(cache => cache.name).join('') || 'none';
}

function fixed(value, places = 3) {
    return value.toFixed(places);
}

function signed(value, places = 3) {
    return (value >= 0 && !Object.is(value, -0) ? '+' : '') + fixed(value, places);
}

function reportText(result) {
    const text = ['# DOS16 cache factorial timing', '',
        'Controlled warmed rendering costs, milliseconds per frame; not gameplay FPS.',
        'PIT boundary overhead is calibrated. File I/O, startup and pacing are excluded.', '',
        '| Profile | Cache KiB | Title total ms | Gameplay total ms |',
        '| --- | ---: | ---: | ---: |'];
    const row = (...cells) => '| ' + cells.join(' | ') + ' |';
    for (const [mask, profile] of Object.entries(result.profiles)) {
        text.push(row(label(mask), profile.cache_bytes / 1024, fixed(profile.phases.title.total.median),
            fixed(profile.phases.gameplay.total.median)));
    }
    text.push('', 'Positive savings mean faster; negative savings mean slower.', '',
        '| Added | Context | Added KiB | Title saved ms | Gameplay saved ms | Gameplay ms/KiB |',
        '| --- | --- | ---: | ---: | ---: | ---: |');
    for (const pair of result.margins) {
        text.push(row(pair.cache, label(pair.without), pair.added_KiB, signed(pair.phases.title.total_saved_ms),
            signed(pair.phases.gameplay.total_saved_ms), signed(pair.phases.gameplay.saved_ms_per_KiB, 4)));
    }
    text.push('', '## Phase costs and repeat spread', '',
        'Three repeats; each phase is the mean of eight measured frames. Ranges below are repeat means.', '',
        '| Profile | Phase | Prepare ms | Compose ms | Publish ms | Total range ms | Raw total ms |',
        '| --- | --- | ---: | ---: | ---: | --- | ---: |');
    for (const [mask, profile] of Object.entries(result.profiles)) {
        for (const [phase, costs] of Object.entries(profile.phases)) {
            text.push(row(label(mask), phase, ...stages.map(key => fixed(costs[key].median)),
                fixed(costs.total.min) + ' to ' + fixed(costs.total.max), fixed(costs.raw_total.median)));
        }
    }
    text.push('', '## Paired timing sensitivity', '',
        'All profiles use the same bounded RAM-band composition/publication path.',
        'Raw costs retain PIT boundary overhead; calibrated costs subtract it.', '',
        '| Added | Context | Phase | Saved range ms | Raw saved ms |',
        '| --- | --- | --- | --- | ---: |');
    for (const pair of result.margins) {
        for (const [phase, costs] of Object.entries(pair.phases)) {
            text.push(row(pair.cache, label(pair.without), phase,
                costs.total_saved_range.map(value => signed(value)).join(' to '), signed(costs.raw_total_saved_ms)));
        }
    }
    if (result.runs.every(row => Object.hasOwn(row, 'approx_launch_to_done_seconds'))) {
        const intervals = result.runs.map(row => row.approx_launch_to_done_seconds);
        text.push('', 'Approximate batch-launch-to-DONE intervals: ' + fixed(Math.min(...intervals)) +
            ' to ' + fixed(Math.max(...intervals)) + ' seconds.',
        'These are filesystem timestamp intervals, not stopwatch samples or per-frame costs.',
        'They include startup, game/audio work, warmup and file output; no pacing wait was requested.');
    }
    return text.join('\n') + '\n';
}

function runDirectory(output, mask, repeat) {
    return path.join(output, 'm' + mask.toString(16).padStart(2, '0') + 'r' + repeat);
}

function writeReport(output, result) {
    fs.writeFileSync(path.join(output, 'matrix.json'), JSON.stringify(result, null, 2) + '\n');
    fs.writeFileSync(path.join(output, 'report.md'), reportText(result));
}

function finalize(output) {
    const result = JSON.parse(fs.readFileSync(path.join(output, 'matrix.json'), 'utf8'));
    const rows = result.runs;
    const expected = profiles.flatMap(mask => [0, 1, 2].map(repeat => mask + ':' + repeat));
    check(isDeepStrictEqual(rows.map(row => row.mask + ':' + row.repeat).sort(), expected),
        'Final qualification requires all six profiles and three repeats');
    check(new Set(rows.map(row => row.logical_ticks)).size === 1, 'Different logical route lengths');
    let reference;
    for (const row of rows) {
        const directory = runDirectory(output, row.mask, row.repeat);
        const measured = readTiming(path.join(directory, 'TIME.LOG'), row.mask);
        check(Object.entries(measured).every(([key, value]) => isDeepStrictEqual(row[key], value)),
            'Summary differs from retained timing receipt');
        const data = fs.readFileSync(path.join(directory, 'FRAME.BIN'));
        check(data.length === 16 * recordBytes && (!reference || reference.equals(data)),
            'Final exact-output audit failed');
        reference = data;
        if (!Object.hasOwn(row, 'host_process_seconds')) {
            row.approx_launch_to_done_seconds = (fs.statSync(path.join(directory, 'DONE')).mtimeMs -
                fs.statSync(path.join(directory, 'RUN.BAT')).mtimeMs) / 1000;
        }
    }
    Object.assign(result, summarize(rows));
    check(caches.every(({ name }, index) => result.margins.filter(pair => pair.cache === name).length === [3, 2, 2][index]),
        'Incomplete marginal-pair universe');
    result.complete = true;
    result.exact_frame_records = rows.length * 16;
    result.raw_output_bytes = rows.length * 16 * recordBytes;
    writeReport(output, result);
    return result;
}

function execute(args, output, requested, repeats) {
    const original = hash(fs.readFileSync(args.configuration));
    const dosbox = path.resolve(args.dosbox);
    const configuration = path.resolve(args.configuration);
    const rows = [];
    let reference;
    let bytes = 0;
    for (let repeat = 0; repeat < repeats; repeat++) {
        for (const mask of requested) {
            const directory = runDirectory(output, mask, repeat);
            fs.mkdirSync(directory, { recursive: true });
            fs.copyFileSync(args.probe, path.join(directory, 'BENCH.EXE'));
            for (const name of ['DONE', 'FAILED', 'FRAME.BIN', 'TIME.LOG']) {
                fs.rmSync(path.join(directory, name), { force: true });
            }
            fs.writeFileSync(path.join(directory, 'RUN.BAT'),
                '@echo off\r\nBENCH.EXE ' + mask.toString(16).toUpperCase() +
                '\r\nif errorlevel 1 goto failed\r\necho done>DONE\r\ngoto end\r\n:failed\r\necho failed>FAILED\r\n:end\r\nexit\r\n');
            fs.writeFileSync(path.join(directory, 'probe.conf'),
                '[autoexec]\nmount c "' + directory + '"\nc:\nRUN.BAT\nexit\n');
            const begun = performance.now();
            const result = spawnSync(dosbox, ['-conf', configuration, '-conf', 'probe.conf', '-noconsole'], {
                cwd: directory, env: { ...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy' },
                timeout: 180000, windowsHide: true, stdio: 'ignore',
            });
            const seconds = (performance.now() - begun) / 1000;
            if (result.error) throw result.error;
            check(result.status === 0 && fs.existsSync(path.join(directory, 'DONE')) &&
                !fs.existsSync(path.join(directory, 'FAILED')), 'Failed mask ' + mask + ' repeat ' + repeat);
            const data = fs.readFileSync(path.join(directory, 'FRAME.BIN'));
            check(data.length === 16 * recordBytes, 'Incomplete output stream');
            if (reference && !reference.equals(data)) {
                const offset = data.findIndex((byte, index) => byte !== reference[index]);
                throw new Error('Exact output mismatch mask ' + mask + ' repeat ' + repeat +
                    ' record ' + Math.floor(offset / recordBytes) + ' offset ' + offset % recordBytes);
            }
            reference = data;
            bytes += data.length;
            check(bytes <= 48 * 1024 * 1024, 'Protected output budget exceeded');
            check(hash(fs.readFileSync(configuration)) === original, 'DOSBox configuration changed');
            const row = readTiming(path.join(directory, 'TIME.LOG'), mask);
            rows.push({ ...row, host_process_seconds: seconds, repeat, output_sha256: hash(data) });
            writeReport(output, { configuration_sha256: original, runs: rows, ...summarize(rows) });
            console.log('mask=' + mask.toString(16).toUpperCase().padStart(2, '0') + ' repeat=' + repeat +
                ' exact=1 title_ms=' + fixed(row.phases.title.total) + ' gameplay_ms=' + fixed(row.phases.gameplay.total));
        }
    }
    if (requested.length === profiles.length && repeats === 3) finalize(output);
}

function main() {
    const { values: args } = parseArgs({ options: {
        probe: { type: 'string' }, dosbox: { type: 'string' }, configuration: { type: 'string' },
        output: { type: 'string' }, profiles: { type: 'string', default: profiles.join(',') },
        repeats: { type: 'string', default: '3' },
    } });
    check(args.probe && args.dosbox && args.configuration && args.output,
        'Supply --probe, --dosbox, --configuration and --output.');
    const requested = args.profiles.split(',').map(value => /^\d+$/.test(value) ? Number(value) : NaN);
    const repeats = Number(args.repeats);
    check(requested.every(mask => profiles.includes(mask)) && new Set(requested).size === requested.length &&
        Number.isInteger(repeats) && repeats >= 1 && repeats <= 3, 'Invalid factorial masks or repeats');
    const output = path.resolve(args.output);
    const build = fs.realpathSync(path.join(__dirname, '../build'));
    let ancestor = output;
    while (!fs.existsSync(ancestor)) ancestor = path.dirname(ancestor);
    const below = directory => {
        const relative = path.relative(build, directory);
        return !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..';
    };
    check(output !== build && below(output) && below(fs.realpathSync(ancestor)), 'Output must be below build');
    fs.mkdirSync(output, { recursive: true });
    execute(args, output, requested, repeats);
}

module.exports = { profiles, label, readTiming, summarize, reportText, finalize };
if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
