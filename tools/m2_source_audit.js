'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

const labelDef = /^\s*([A-Za-z_][A-Za-z0-9_]*):/;
const control = { jsr: 'call', jmp: 'jump', bcc: 'branch', bcs: 'branch', beq: 'branch',
    bne: 'branch', bmi: 'branch', bpl: 'branch', bvc: 'branch', bvs: 'branch' };
const reads = new Set(['adc', 'and', 'bit', 'cmp', 'cpx', 'cpy', 'eor', 'lda', 'ldx', 'ldy', 'ora', 'sbc']);
const writes = new Set(['sta', 'stx', 'sty']);
const modifies = new Set(['asl', 'dec', 'inc', 'lsr', 'rol', 'ror']);
const bounds = [699, 1386, 1825, 3991, 5315, 5901, 6298, 6730, 7788, 9150, 13023, 14460, 15070, 15821];
const cohorts = bounds.map((startLine, index) => ({
    id: String.fromCharCode(65 + index), startLine,
    endLine: index + 1 === bounds.length ? null : bounds[index + 1] - 1,
}));
const readLines = file => fs.readFileSync(file, 'utf8').split(/\r\n|[\r\n]/);
function check(ok, message) { if (!ok) throw new Error(message); }

function inventory(file) {
    return readLines(file).flatMap(line => {
        const match = /^\|\s*(\d+)\s*\|\s*`([^`]+)`\s*\|/.exec(line);
        return match ? [{ label: match[2], asmLine: Number(match[1]) }] : [];
    });
}

function cohortFor(line) {
    const cohort = cohorts.find(({ startLine, endLine }) => line >= startLine && (endLine === null || line <= endLine));
    check(cohort, 'Inventory label outside approved source plan: ' + line);
    return cohort.id;
}

function countBy(items, property) {
    const counts = new Map();
    for (const item of items) counts.set(item[property], (counts.get(item[property]) || 0) + 1);
    return Object.fromEntries([...counts.keys()].sort().map(key => [key, counts.get(key)]));
}

function sourceRows(file, known) {
    let owner = null;
    return readLines(file).map((raw, index) => {
        const source = raw.split(';', 1)[0];
        const label = labelDef.exec(source)?.[1];
        const starts = known.has(label);
        if (starts) owner = label;
        return { owner, starts, source, code: source.replace(labelDef, ''), line: index + 1 };
    });
}

function graph(nodes, rows, known) {
    const blocks = [];
    for (const row of rows) {
        if (row.starts) blocks.push({ label: row.owner, instructions: [] });
        if (!row.owner) continue;
        const inst = /^\s*([A-Za-z]{3})(?:\s+([^\s,]+))?/.exec(row.code);
        if (inst) blocks.at(-1).instructions.push([row.line, inst[1].toLowerCase(), inst[2]]);
    }
    const edges = [];
    const seen = new Set();
    function add(from, to, type, asmLine, instruction, selector) {
        if (!to) return;
        const key = JSON.stringify([from, to, type, asmLine, selector]);
        if (seen.has(key)) return;
        seen.add(key);
        const edge = { from, to, type, asmLine, instruction };
        if (selector !== undefined) edge.selector = selector;
        edges.push(edge);
    }
    const calls = [];
    for (const [index, block] of blocks.entries()) {
        for (const [line, opcode, operand] of block.instructions) {
            if (!Object.hasOwn(control, opcode) || !known.has(operand)) continue;
            add(block.label, operand, control[opcode], line, opcode);
            if (opcode === 'jsr') calls.push([operand, block.label, line]);
        }
        const last = block.instructions.at(-1);
        if (!last || ['jmp', 'rts', 'rti', 'brk'].includes(last[1])) continue;
        add(block.label, blocks[index + 1]?.label, 'fallthrough', last[0], last[1]);
    }
    for (const [from, to, line] of calls) add(from, to, 'return', line, 'rts/rti');
    for (const to of ['Start', 'NonMaskableInterrupt']) add('<vector>', to, 'vector', 0, 'vector');
    for (const [index, row] of rows.entries()) {
        if (!row.owner || !/\bjsr\s+JumpEngine\b/.test(row.source)) continue;
        let selector = 0;
        for (let probe = index + 1; probe < rows.length; probe++) {
            const source = rows[probe].source.trim();
            if (!source) continue;
            const target = /^\.word\s+([A-Za-z_][A-Za-z0-9_]*)/.exec(source)?.[1];
            if (!target) break;
            if (known.has(target)) add(row.owner, target, 'jump-engine-dispatch', row.line, 'jsr JumpEngine', selector);
            selector++;
        }
    }
    return { schema: 1, inventoryNodes: nodes.length, edges, counts: countBy(edges, 'type'), totalEdges: edges.length };
}

function accessMode(opcode) {
    if (reads.has(opcode)) return ['read'];
    if (writes.has(opcode)) return ['write'];
    return modifies.has(opcode) ? ['read', 'write'] : [];
}

function storage(token, definitions, known) {
    const address = token.startsWith('$') ? parseInt(token.slice(1), 16) : definitions.get(token);
    if (address !== undefined) {
        if (address > 0x401f) return [];
        const kind = address < 0x2000 ? 'ram' : 'hardware';
        return [kind + ':' + address.toString(16).padStart(4, '0'), kind];
    }
    return known.has(token) ? ['table:' + token, 'table'] : [];
}

function dataAccess(nodes, rows, known) {
    const definitions = new Map();
    for (const { source } of rows) {
        const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*\$([0-9a-fA-F]+)/.exec(source);
        if (match) definitions.set(match[1], parseInt(match[2], 16));
    }
    const nodeLines = new Map(nodes.map(node => [node.label, node.asmLine]));
    const accesses = [];
    for (const { owner, code, line } of rows) {
        const match = /^\s*([A-Za-z]{3})\s+(.+?)\s*$/.exec(code);
        if (!owner || !match) continue;
        const opcode = match[1].toLowerCase();
        const operand = match[2].trim();
        if (operand.startsWith('#')) continue;
        const access = accessMode(opcode);
        if (!access.length) continue;
        const token = /[A-Za-z_][A-Za-z0-9_]*|\$[0-9a-fA-F]+/.exec(operand)?.[0];
        if (!token) continue;
        const [address, kind] = storage(token, definitions, known);
        if (!address) continue;
        for (const mode of access) accesses.push({ node: owner, cohort: cohortFor(nodeLines.get(owner)), storage: address,
            storageKind: kind, mode, asmLine: line, instruction: opcode, indirect: operand.startsWith('(') });
    }
    const material = accesses.filter(access => access.storageKind !== 'hardware');
    return { schemaVersion: 1, purpose: 'M2 data-edge audit atoms; not producer-consumer edges', accesses,
        accessCount: accesses.length, materialAccessCount: material.length, storageKindCounts: countBy(accesses, 'storageKind'),
        materialStorageCount: new Set(material.map(access => access.storage)).size };
}

function blankAudit() {
    return { status: 'unclassified', currentCounterpart: null, semanticContract: null,
        semanticEvidence: [], operationalEvidence: [] };
}

function baseline(nodes, controlGraph) {
    const nodeLines = new Map(nodes.map(node => [node.label, node.asmLine]));
    check(nodes.length === 1992 && nodeLines.size === nodes.length, 'Inventory must contain 1,992 unique labels');
    const resolved = nodes.map(node => ({ ...node, cohort: cohortFor(node.asmLine), currentOwner: null, ...blankAudit() }));
    const edges = controlGraph.edges.map((edge, index) => ({
        ...edge, id: 'control-' + String(index + 1).padStart(5, '0'),
        cohort: cohortFor(nodeLines.get(edge.from === '<vector>' || edge.type === 'return' ? edge.to : edge.from)),
        ...blankAudit(),
    }));
    check(edges.length === controlGraph.totalEdges, 'Control graph total changed');
    return { schemaVersion: 1, purpose: 'M2 current node and control-edge equivalence audit',
        nodeTotal: resolved.length, controlEdgeTotal: edges.length,
        dataEdges: { status: 'not-yet-enumerated',
            rule: 'Material RAM/table producer-consumer edges require source-path proof; writer-reader cartesian candidates are not audit edges.' },
        materialEdges: [], cohorts, nodeCounts: countBy(resolved, 'cohort'),
        controlEdgeCounts: countBy(edges, 'cohort'), controlEdgeTypeCounts: countBy(edges, 'type'),
        nodes: resolved, controlEdges: edges };
}

try {
    const [mode, ...args] = process.argv.slice(2);
    const { values } = parseArgs({ args, options: {
        inventory: { type: 'string' }, asm: { type: 'string' },
        'control-graph': { type: 'string' }, output: { type: 'string' },
    } });
    check(['graph', 'access', 'baseline'].includes(mode) && values.inventory && values.output,
        'Expected graph|access|baseline, --inventory and --output');
    const nodes = inventory(values.inventory);
    const known = new Set(nodes.map(node => node.label));
    let result, summary;
    if (mode === 'baseline') {
        check(values['control-graph'], 'Baseline requires --control-graph');
        result = baseline(nodes, JSON.parse(fs.readFileSync(values['control-graph'], 'utf8')));
        summary = { nodes: result.nodeTotal, nodeCohorts: result.nodeCounts, controlEdges: result.controlEdgeTotal,
            controlEdgeCohorts: result.controlEdgeCounts, controlEdgeTypes: result.controlEdgeTypeCounts };
    } else {
        check(values.asm, 'Extraction requires --asm');
        const rows = sourceRows(values.asm, known);
        if (mode === 'graph') {
            result = graph(nodes, rows, known);
            summary = { total: result.totalEdges, ...result.counts };
        } else {
            result = dataAccess(nodes, rows, known);
            const { accessCount, materialAccessCount, storageKindCounts, materialStorageCount } = result;
            summary = { accessCount, materialAccessCount, storageKindCounts, materialStorageCount };
        }
    }
    fs.mkdirSync(path.dirname(values.output), { recursive: true });
    fs.writeFileSync(values.output, JSON.stringify(result, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify(summary, null, 2));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
