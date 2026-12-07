'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const [root, count] = process.argv.slice(2);
const runs = Number(count);
assert([1, 2, 3].includes(runs), 'Invalid repeat count');
const variants = ['current', 'i86'];
const fields = ['logic', 'prepare', 'compose', 'publish', 'whole_raw'];
const masks = [3, 7];
const hashes = {};
const samples = [];

for (let repeat = 1; repeat <= runs; repeat++) {
    const output = path.join(root, 'run-' + repeat);
    const artifact = (variant, mask, ext) => path.join(output, variant[0].toUpperCase() + mask + '.' + ext);
    for (const mask of masks) {
        const current = fs.readFileSync(artifact('current', mask, 'BIN'));
        const candidate = fs.readFileSync(artifact('i86', mask, 'BIN'));
        assert.equal(current.length, 16 * (32 + 2048 + 61440), 'Unexpected frame record count or size');
        assert(current.equals(candidate), 'RAM, palette or pixels differ at repeat ' + repeat + ' mask ' + mask);
        const digest = createHash('sha256').update(current).digest('hex');
        assert(!hashes[mask] || hashes[mask] === digest, 'Non-deterministic repeat at mask ' + mask);
        hashes[mask] = digest;
        for (const variant of variants) {
            const lines = fs.readFileSync(artifact(variant, mask, 'LOG'), 'ascii').replace(/\r?\n$/, '').split(/\r?\n/);
            assert(lines.at(-1).startsWith('done title=8 gameplay=8'), 'Incomplete ISA route');
            for (const line of lines.filter(line => line.startsWith('phase='))) {
                const row = {};
                for (const field of line.trim().split(/\s+/)) {
                    const parts = /^([^=]+)=([+-]?\d+)$/.exec(field);
                    assert(parts && Number.isSafeInteger(Number(parts[2])), 'Invalid benchmark field ' + field);
                    row[parts[1]] = Number(parts[2]);
                }
                assert(fields.every(key => Number.isSafeInteger(row[key])), 'Missing benchmark stage');
                samples.push({ ...row, variant, mask, repeat });
            }
        }
    }
    console.log('repeat', repeat, 'AB/ABC RAM/palette/pixels match');
}

const summaries = [];
for (const mask of masks) {
    for (const phase of [0, 1]) {
        for (const variant of variants) {
            const rows = samples.filter(sample => sample.variant === variant && sample.mask === mask && sample.phase === phase);
            assert(rows.length, 'Missing timing phase');
            const stages = Object.fromEntries(fields.map(key => {
                const values = rows.map(row => row[key] * 1000 / 1193182).sort((a, b) => a - b);
                const mid = Math.floor(values.length / 2);
                const medianMs = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
                return [key, { medianMs, meanMs: values.reduce((n, value) => n + value, 0) / values.length,
                    minimumMs: values[0], maximumMs: values.at(-1) }];
            }));
            summaries.push({ mask, phase, variant, samples: rows.length, stages });
        }
    }
}
const result = { configUnchanged: true, cycles: 3000, runs, hashes, samples, summaries,
    scope: 'fixed-budget instruction-cost comparison; not cycle-accurate 8088 hardware timing' };
fs.writeFileSync(path.join(root, 'benchmark.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(summaries, null, 2));
