'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { mapListingAddress, reconciledData, romOnlyData } = require('../../../tools/smb_prg_reports.js');

test('listing and revision spans preserve break boundaries', () => {
    assert.equal(mapListingAddress(0xaeb7), 0xaeb7);
    assert.equal(mapListingAddress(0xaeb8), 0xaedc);
    assert.deepEqual(reconciledData({ data: [[0xaeb7, 3, 1]] }), new Set([0xaeb7, 0xaedc, 0xaedd]));
    const expected = new Set();
    for (const [start, stop] of [[0xaeb8, 0xaedc], [0xff86, 0xfff0], [0xfff3, 0xfffa]]) {
        for (let address = start; address < stop; address++) expected.add(address);
    }
    assert.deepEqual(romOnlyData(), expected);
});
