import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preserve } from '../../../tools/bind_win16_mz.mjs';

function inputs() {
    const stub = Buffer.alloc(96);
    stub.write('MZ');
    for (const [offset, value] of [
        [2, 96], [4, 1], [6, 1], [8, 4], [10, 20], [12, 30],
        [14, 1], [16, 128], [20, 2], [22, 1], [24, 28],
    ])
        stub.writeUInt16LE(value, offset);
    stub[30] = 1;
    for (let index = 0; index < 32; ++index)
        stub[64 + index] = index;
    const hybrid = Buffer.concat([stub, Buffer.alloc(96)]);
    hybrid.writeUInt16LE(112, 2);
    hybrid.writeUInt32LE(128, 60);
    hybrid.write('NE', 128);
    return { stub, hybrid };
}

test('repair preserves the image and resident size', () => {
    const { stub, hybrid } = inputs();
    const { result, receipt } = preserve(stub, hybrid, true);
    assert.deepEqual(result.subarray(64, 96), stub.subarray(64, 96));
    assert.equal(result.readUInt16LE(10), 19);
    assert.equal(result.readUInt16LE(12), 29);
    assert.equal(receipt.dos_minimum_resident_bytes, 608);
    assert.deepEqual(preserve(stub, result).result, result);
});

test('verification rejects unrepaired bounds', () => {
    const { stub, hybrid } = inputs();
    assert.throws(() => preserve(stub, hybrid), /allocation changed/);
});

test('repair rejects altered DOS image, relocation or entry state', () => {
    for (const offset of [64, 28, 14, 16, 20, 22]) {
        const { stub, hybrid } = inputs();
        hybrid[offset] ^= 1;
        assert.throws(() => preserve(stub, hybrid, true), `offset ${offset}`);
    }
});

test('repair rejects invalid MZ or NE headers', () => {
    for (const offset of [0, 4, 8, 24, 60, 128]) {
        const { stub, hybrid } = inputs();
        hybrid[offset] = 255;
        assert.throws(() => preserve(stub, hybrid, true), `offset ${offset}`);
    }
});
