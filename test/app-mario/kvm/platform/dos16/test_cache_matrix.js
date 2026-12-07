'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '../../../../..');
const { profiles, label, readTiming, summarize, finalize } = require(path.join(root, 'tools/MeasureDos16CacheMatrix.js'));
const phases = ['title', 'gameplay'];
const metrics = ['prepare', 'compose', 'publish', 'total', 'raw_total'];

function rows() {
    const values = [];
    for (let repeat = 0; repeat < 3; repeat++) {
        for (const mask of profiles) {
            const a = Number(Boolean(mask & 1));
            const b = Number(Boolean(mask & 2));
            const c = Number(Boolean(mask & 4));
            const cost = 100 + repeat - 5 * a - 20 * b - 10 * c + 7 * a * b;
            values.push({ mask, repeat, phases: Object.fromEntries(phases.map(phase =>
                [phase, Object.fromEntries(metrics.map(metric => [metric, cost]))])) });
        }
    }
    return values;
}

test('enumerates the six legal profiles and seven cache comparisons', () => {
    const result = summarize(rows());
    assert.deepEqual(['A', 'B', 'C'].map(name => result.margins.filter(pair => pair.cache === name).length),
        [3, 2, 2]);
    assert.equal(Object.keys(result.profiles).some(mask => (mask & 4) && !(mask & 2)), false);
    assert.equal(label(0), 'none');
    assert.equal(label(7), 'ABC');
});

test('pairs like repeats and preserves signed interaction costs', () => {
    const result = summarize(rows());
    const plain = result.margins.find(pair => pair.cache === 'A' && pair.without === 0);
    const context = result.margins.find(pair => pair.cache === 'A' && pair.without === 2);
    assert.equal(plain.phases.gameplay.total_saved_ms, 5);
    assert.equal(context.phases.gameplay.total_saved_ms, -2);
    assert.deepEqual(context.phases.gameplay.total_saved_range, [-2, -2]);
    assert.equal(context.phases.gameplay.saved_ms_per_KiB, -0.25);
});

function fixture(run) {
    const scratch = path.join(root, 'build/cache-matrix-unit');
    fs.mkdirSync(scratch, { recursive: true });
    const directory = fs.mkdtempSync(path.join(scratch, 'case-'));
    try {
        run(directory);
    } finally {
        fs.rmSync(directory, { recursive: true });
    }
}

const header = 'mask=0 overhead=1 PIT_HZ=1193182';
const frame = 'phase=0 frame=0 prepare=1 compose=2 publish=3 raw_prepare=2 raw_compose=3 raw_publish=4';
const lines = [header, ...Array(8).fill(frame), ...Array(8).fill(frame.replace('phase=0', 'phase=1')),
    'done title=8 gameplay=8 ticks=309 submitted=32 bytes=1966080'];

test('timing parser checks count, scale, phase, completeness and calibration', () => fixture(directory => {
    const destination = path.join(directory, 'TIME.LOG');
    fs.writeFileSync(destination, lines.join('\n'));
    const result = readTiming(destination, 0);
    assert.equal(result.logical_ticks, 309);
    assert.ok(Math.abs(result.phases.title.total - 6000 / 1193182) < 1e-10);
    const corrupt = [
        ['truncated', lines.slice(0, -1)],
        ['wrong mask', [header.replace('mask=0', 'mask=1'), ...lines.slice(1)]],
        ['wrong clock', [header.replace('1193182', '1000'), ...lines.slice(1)]],
        ['missing output', [...lines.slice(0, -1), lines.at(-1).replace('1966080', '0')]],
        ['wrong phase', [header, lines[1].replace('phase=0', 'phase=1'), ...lines.slice(2)]],
        ['impossible timing', [header, lines[1].replace('prepare=1 ', 'prepare=9 '), ...lines.slice(2)]],
    ];
    for (const [name, changed] of corrupt) {
        fs.writeFileSync(destination, changed.join('\n'));
        assert.throws(() => readTiming(destination, 0), Error, name);
    }
}));

test('final audit checks all six profiles, 18 repeats and byte-identical output', () => fixture(directory => {
    const runs = [];
    const image = Buffer.alloc(16 * (32 + 2048 + 61440));
    for (let repeat = 0; repeat < 3; repeat++) {
        for (const mask of profiles) {
            const run = path.join(directory, 'm0' + mask + 'r' + repeat);
            fs.mkdirSync(run);
            const log = path.join(run, 'TIME.LOG');
            fs.writeFileSync(log, [header.replace('mask=0', 'mask=' + mask), ...lines.slice(1)].join('\n'));
            fs.writeFileSync(path.join(run, 'FRAME.BIN'), image);
            runs.push({ ...readTiming(log, mask), repeat, host_process_seconds: 1 });
        }
    }
    const manifest = path.join(directory, 'matrix.json');
    fs.writeFileSync(manifest, JSON.stringify({ runs }));
    const receipt = finalize(directory);
    assert.equal(receipt.complete, true);
    assert.equal(receipt.exact_frame_records, 288);
    assert.equal(receipt.raw_output_bytes, 18 * image.length);
    const bytes = path.join(directory, 'm07r2/FRAME.BIN');
    image[100] = 1;
    fs.writeFileSync(bytes, image);
    assert.throws(() => finalize(directory), /exact-output audit/);
    fs.writeFileSync(manifest, JSON.stringify({ runs: runs.slice(1) }));
    assert.throws(() => finalize(directory), /all six profiles/);
}));
