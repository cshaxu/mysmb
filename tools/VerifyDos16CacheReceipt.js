'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

const sizes = { A: 8192, B: 63488, C: 61440 };
const tiers = ['111', '000', '100', '110', '111', '100', '110'];
const censusNames = ['before', 'during', 'after'];

function check(condition, message) {
    if (!condition) throw new Error(message);
}

function fields(line) {
    const values = {};
    for (const entry of line.trim().split(/\s+/)) {
        const separator = entry.indexOf('=');
        if (separator < 0) continue;
        const value = entry.slice(separator + 1);
        check(/^[+-]?\d+$/.test(value) && Number.isSafeInteger(Number(value)), 'Invalid numeric field: ' + entry);
        values[entry.slice(0, separator)] = Number(value);
    }
    return values;
}

function validateFields(row, expected, tag) {
    for (const [key, value] of Object.entries(expected)) {
        check(row[key] === value, tag + ': ' + key + '=' + row[key] + ', expected ' + value);
    }
}

function fillCensus(row, group, tag, pressure) {
    for (const [index, name] of censusNames.entries()) {
        const census = fields(group[index + 1]);
        check(census.valid === 1 && (pressure || census.largest <= census.free), tag + ': invalid MCB census');
        row[name] = census;
    }
    row.fit = fields(group[4]);
}

function verify(text, pressure) {
    const lines = text.replace(/\r?\n$/, '').split(/\r?\n/);
    const common = { all_root_owned_allocations_released: true, production_psp_measured: false,
        rom_equivalence_credit: 0 };
    if (pressure) {
        check(lines.length === 5, 'Expected one natural memory-pressure case');
        const row = fields(lines[0]);
        validateFields(row, { mode: 0, result: 0, observed: 1, A: 1, B: 1, bands: 15,
            exit: 0, live: 0, errors: 0, denied: 0 }, 'Natural pressure');
        check(row.C === 0 || row.C === 1, 'Natural pressure did not retain a clean AB presenter');
        fillCensus(row, lines, 'Pressure case', true);
        return { case: row, resident_pressure_bytes: 65536, ...common };
    }
    check(lines.length === 35, 'Expected seven bounded five-line cases');
    const cases = [];
    let base;
    for (const [mode, tier] of tiers.entries()) {
        const group = lines.slice(mode * 5, mode * 5 + 5);
        const row = fields(group[0]);
        const tag = 'case' + mode;
        const exit = [1, 2, 5].includes(mode) ? 1 : 0;
        validateFields(row, { mode, result: 0, observed: 1, live: 0, errors: 0,
            exit, near_try: 1, denied: mode === 1 ? 2 : Number(mode !== 0), bands: exit ? 0 : 15 }, tag);
        const actual = [row.A, row.B, row.C];
        check(actual.every((flag, index) => flag === Number(tier[index])), tag + ': wrong retained tier');
        check(![1, 4].includes(mode) || row.far_try === 1, tag + ': near/far fallback missing');
        row.cache_bytes = Object.entries(sizes).reduce((sum, [slot, size]) => sum + row[slot] * size, 0);
        const workspace = row.peak - row.cache_bytes;
        if (base === undefined) base = workspace;
        check(workspace === base && workspace > 0, tag + ': unaccounted live root allocation');
        fillCensus(row, group, tag, false);
        cases.push(row);
    }
    return { cases, root_workspace_bytes: base, required_cache_bytes: 71680, full_cache_bytes: 133120, ...common };
}

function main() {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: { pressure: { type: 'boolean' } } });
    check(positionals.length === 1, 'Supply one DOS cache receipt directory');
    const directory = fs.realpathSync(positionals[0]);
    const build = fs.realpathSync(path.join(__dirname, '../build'));
    const relative = path.relative(build, directory);
    check(relative && !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..',
        'Receipts must remain below build');
    const result = verify(fs.readFileSync(path.join(directory, 'CACHE.LOG'), 'utf8'), values.pressure);
    fs.writeFileSync(path.join(directory, 'cache-receipt.json'), JSON.stringify(result, null, 2) + '\n');
    const { cases, ...summary } = result;
    console.log(JSON.stringify(summary));
}

module.exports = { verify };
if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
