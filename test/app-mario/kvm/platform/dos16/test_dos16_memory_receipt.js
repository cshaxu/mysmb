'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const repository = path.resolve(__dirname, '../../../../..');
const tool = path.join(repository, 'tools/VerifyDos16Memory.js');
const build = path.join(repository, 'build');
fs.mkdirSync(build, { recursive: true });
const directory = fs.mkdtempSync(path.join(build, 'memory-contract-'));
const exe = path.join(directory, 'mysmb-dos16.exe');
const map = path.join(directory, 'mysmb-dos16.map');
const validMap = ' 00000H 000FFH 00100H _DATA DATA\n 00100H 0017FH 00080H STACK STACK\n 0000:0 DGROUP\n';

function withWord(image, offset, word) {
    const result = Buffer.from(image);
    result.writeUInt16LE(word, offset);
    return result;
}

function run(data, linkMap, limit, extra = []) {
    fs.writeFileSync(exe, data);
    fs.writeFileSync(map, linkMap);
    return invoke(limit, extra);
}

function invoke(limit, extra) {
    const args = limit ? ['--limit-loader-allocation', ...extra] : extra;
    const result = spawnSync(process.execPath, [tool, directory, ...args], { encoding: 'utf8' });
    if (result.error) throw result.error;
    return result;
}

try {
    const image = Buffer.alloc(64);
    image.write('MZ');
    image.writeUInt16LE(64, 2);
    image.writeUInt16LE(1, 4);
    image.writeUInt16LE(2, 8);
    image.writeUInt16LE(22, 10);
    image.writeUInt16LE(65535, 12);
    const normal = [
        ['valid', image, validMap, true],
        ['length', withWord(image, 2, 63), validMap, false],
        ['header', withWord(image, 8, 5), validMap, false],
        ['segment', image, ' 00000H 10000H 10001H STACK STACK\n 0000:0 DGROUP\n', false],
        ['group', image, ' 10000H 10000H 00001H STACK STACK\n 0000:0 DGROUP\n', false],
        ['missing-group', image, validMap.replace(' 0000:0 DGROUP\n', ''), false],
        ['bounds', image, validMap.replace('0017FH', '00180H'), false],
    ];
    for (const [name, data, linkMap, accepted] of normal) {
        const result = run(data, linkMap, false);
        assert.equal(result.status === 0, accepted, name + ': ' + result.stderr);
        if (accepted) {
            const receipt = JSON.parse(result.stdout);
            assert.equal(receipt.dgroupBytesIncludingStack, 384);
            assert.equal(receipt.stackBytes, 128);
            assert.equal(receipt.dynamicHeapIncluded, false);
            assert.equal(receipt.hardwarePerformanceQualified, false);
        }
    }
    const caps = [
        ['cap-valid', image, validMap, true],
        ['checksum', withWord(image, 18, 1), validMap, true],
        ['small-max', withWord(image, 12, 22), validMap, false],
        ['inverted', withWord(image, 12, 21), validMap, false],
        ['map-minimum', withWord(image, 10, 0), validMap, false],
        ['minimum-above-arena', withWord(image, 10, 4095), validMap, false],
        ['empty-pages', withWord(image, 4, 0), validMap, false],
        ['bad-last-page', withWord(image, 2, 512), validMap, false],
        ['truncated', image.subarray(0, 20), validMap, false],
        ['malformed-map', image, validMap.replace('0017FH', '00180H'), false],
    ];
    for (const [name, data, linkMap, accepted] of caps) {
        const result = run(data, linkMap, true);
        assert.equal(result.status === 0, accepted, name + ': ' + result.stderr);
        const limited = fs.readFileSync(exe);
        assert.deepEqual(limited, accepted ? withWord(data, 12, 4094) : data, name);
        if (!accepted) continue;
        const receipt = JSON.parse(result.stdout);
        assert.equal(receipt.loaderBoundSatisfied, true);
        assert.equal(receipt.previousMaximumExtraParagraphs, 65535);
        assert.equal(receipt.minimumLoadedBytes, 384);
        assert.equal(receipt.dosPageRoundedMinimumLoadedBytes, 832);
        assert.equal(receipt.maximumLoadedBytes, 65536);
        const again = invoke(true, []);
        assert.equal(again.status, 0);
        assert.deepEqual(fs.readFileSync(exe), limited);
        assert.equal(JSON.parse(again.stdout).previousMaximumExtraParagraphs, 4094);
    }
    const capped = run(image, validMap, true, ['--near-heap-reserve=4096']);
    assert.equal(capped.status, 0);
    assert.equal(JSON.parse(capped.stdout).maximumExtraParagraphs, 278);
    assert.deepEqual(fs.readFileSync(exe), withWord(image, 12, 278));
    const invalidReserve = run(image, validMap, true, ['--near-heap-reserve=1']);
    assert.notEqual(invalidReserve.status, 0);
    assert.deepEqual(fs.readFileSync(exe), image);
    console.log('7 MZ/map and 12 loader-bound cases plus idempotence pass');
} finally {
    fs.rmSync(directory, { recursive: true });
}
