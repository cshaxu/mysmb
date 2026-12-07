'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { verify } = require('../../../../../tools/VerifyDos16CacheReceipt.js');

const tiers = ['111', '000', '100', '110', '111', '100', '110'];
const rows = tiers.flatMap((tier, mode) => {
    const sizes = [8192, 63488, 61440];
    const peak = 1000 + [...tier].reduce((sum, value, i) => sum + Number(value) * sizes[i], 0);
    const flags = [...tier].map((value, i) => 'ABC'[i] + '=' + value).join(' ');
    const exit = [1, 2, 5].includes(mode) ? 1 : 0;
    const denied = mode === 1 ? 2 : Number(mode !== 0);
    const bands = exit ? 0 : 15;
    return [
        `mode=${mode} result=0 observed=1 ${flags} exit=${exit} live=0 errors=0 denied=${denied} near_try=1 far_try=1 bands=${bands} peak=${peak}`,
        'before valid=1 psp=400000 free=200000 largest=190000',
        'during valid=1 psp=400000 free=20000 largest=19000',
        'after valid=1 psp=400000 free=25000 largest=24000',
        'fit count=2 B=120000 C=60000',
    ];
});
const baseline = rows.join('\n');

test('complete allocation matrix', () => {
    assert.equal(verify(baseline).root_workspace_bytes, 1000);
    assert.throws(() => verify(rows.slice(0, -5).join('\n')), /seven bounded/);
});
test('reject contradictory observations', () => {
    for (const [before, after] of [['live=0', 'live=1'], ['bands=15', 'bands=0'], ['exit=1', 'exit=0'],
        ['denied=0', 'denied=1'], ['valid=1', 'valid=0'], ['largest=190000', 'largest=210000'],
        ['A=1 B=1 C=1', 'A=0 B=1 C=1']]) {
        assert.throws(() => verify(baseline.replace(before, after)), Error, after);
    }
});
test('pressure witness requires successful AB and accepts optional C', () => {
    const pressure = rows.slice(0, 5).join('\r\n') + '\r\n';
    assert.equal(verify(pressure, true).resident_pressure_bytes, 65536);
    assert.equal(verify(pressure.replace('C=1', 'C=0'), true).case.C, 0);
    assert.throws(() => verify(pressure.replace('B=1', 'B=0'), true), /Natural pressure/);
    assert.throws(() => verify(pressure.replace('valid=1', 'valid=0'), true), /invalid MCB census/);
});
