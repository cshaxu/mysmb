'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

function requireCheck(condition, message) {
    if (!condition) throw new Error(message);
}

function readText(file) {
    return fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n');
}

function readJson(file) {
    return JSON.parse(readText(file).replace(/^\uFEFF/, ''));
}

function subset(labels, known) {
    return labels.every(label => known.has(label));
}

function equalSets(left, right) {
    return left.size === right.size && subset([...left], right);
}

function uniqueLabels(labels, known, context) {
    requireCheck(Array.isArray(labels), context + ' must be a label array');
    requireCheck(new Set(labels).size === labels.length, context + ' contains duplicate nodes');
    requireCheck(subset(labels, known), context + ' contains unknown nodes');
}

function evidenceChecker(root) {
    const checked = new Set();
    return relative => {
        if (checked.has(relative)) return;
        requireCheck(typeof relative === 'string' && relative, 'Missing evidence path');
        requireCheck(!path.isAbsolute(relative) && !relative.includes(':') &&
            !relative.split(/[\\/]/).includes('..'), 'Evidence must be repository-relative: ' + relative);
        requireCheck(fs.statSync(path.join(root, relative), { throwIfNoEntry: false })?.isFile(),
            'Missing evidence: ' + relative);
        checked.add(relative);
    };
}

function readInventory(root, relative) {
    const inventory = new Map();
    for (const row of readText(path.join(root, relative)).split('\n')) {
        if (!/^\|\s*\d+\s*\|/.test(row)) continue;
        const [line, name, , status] = row.split('|').slice(1, -1).map(cell => cell.trim());
        const label = name.replace(/^`+|`+$/g, '');
        requireCheck(!inventory.has(label), 'Duplicate inventory node: ' + label);
        inventory.set(label, { line: Number(line), status });
    }
    return inventory;
}

function checkPackages(root, packages, inventory, evidence) {
    const ids = new Set();
    for (const item of packages) {
        requireCheck(!ids.has(item.id), 'Duplicate future package');
        ids.add(item.id);
        evidence(item.proposal);
        requireCheck(item.reason, 'Future package needs a reason');
        if (!Object.hasOwn(item, 'plans')) continue;
        uniqueLabels(item.scope, inventory, 'Queued package scope');
        requireCheck(item.scopeCount === item.scope.length, 'Queued package scope count differs');
        const scope = new Set(item.scope);
        requireCheck(equalSets(new Set(Object.keys(item.incomingStates)), scope),
            'Queued package incoming-state snapshot incomplete');
        const primary = [];
        const planIds = new Set();
        for (const plan of item.plans) {
            requireCheck(/^S[1-9]\d*$/.test(plan.id), 'Invalid planned S slot');
            requireCheck(!planIds.has(plan.id), 'Duplicate planned S slot');
            requireCheck(subset(plan.dependsOn, planIds), 'Planned S dependency is missing or forward/cyclic');
            planIds.add(plan.id);
            uniqueLabels(plan.scope, inventory, 'Planned S scope');
            uniqueLabels(plan.expectedMatches, inventory, 'Planned S expected matches');
            requireCheck(plan.scopeCount === plan.scope.length, 'Planned S count differs');
            requireCheck(subset(plan.expectedMatches, new Set(plan.scope)), 'Planned forecast outside scope');
            requireCheck(plan.focusedTests?.length && plan.romRoute, 'Planned S needs validation targets');
            requireCheck(['primary', 'integration'].includes(plan.scopeRole), 'Unknown planned S scope role');
            if (plan.scopeRole === 'primary') primary.push(...plan.scope);
            else requireCheck(!plan.scope.length, 'Integration S must not duplicate primary node credit');
        }
        const primarySet = new Set(primary);
        requireCheck(primarySet.size === primary.length, 'Node assigned to multiple planned primary S slots');
        requireCheck(equalSets(primarySet, scope), 'Queued S plans omit or add package nodes');
        const named = [...readText(path.join(root, item.proposal)).matchAll(/^\|\s*\d+\s*\|\s*`([^`]+)`\s*\|/gm)]
            .map(match => match[1]);
        const namedSet = new Set(named);
        requireCheck(named.length === namedSet.size && equalSets(namedSet, primarySet),
            'Proposal exact-node rows differ from queued plan');
    }
    return ids;
}

function applyEvent(event, owners, registry, inventory, evidence) {
    requireCheck(['accept', 'transfer'].includes(event.type), 'Unknown ownership event');
    uniqueLabels(event.nodes, inventory, 'Event nodes');
    requireCheck(event.nodes.length, 'Empty ownership event');
    requireCheck(event.acceptedBy, 'Unaccepted handoff');
    evidence(event.evidence);
    requireCheck(registry.get(event.to)?.canReceive, 'Unregistered receiving S');
    if (event.type === 'accept') {
        requireCheck(event.from === null, 'Initial acceptance must start without an owner');
        requireCheck(event.nodes.every(node => !owners.has(node)), 'Duplicate initial acceptance');
    } else {
        requireCheck(registry.has(event.from) && event.from !== event.to, 'Invalid transfer source/target');
        requireCheck(event.nodes.every(node => owners.get(node) === event.from),
            'Transfer sender does not own every node');
    }
    for (const node of event.nodes) owners.set(node, event.to);
}

function validate(root, data) {
    requireCheck(data.schemaVersion === 1, 'Unsupported ledger schema');
    const inventory = readInventory(root, data.inventory);
    requireCheck(inventory.size === data.total, 'Ledger denominator differs from inventory');
    const evidence = evidenceChecker(root);
    const tasks = new Set();
    const registry = new Map();
    for (const task of data.tasks) {
        requireCheck(/^M\d+ T(?:\d+|d)$/.test(task.id), 'Invalid task ID: ' + task.id);
        requireCheck(!tasks.has(task.id), 'Duplicate task: ' + task.id);
        tasks.add(task.id);
        requireCheck(task.evidence.length, 'Task needs evidence: ' + task.id);
        task.evidence.forEach(evidence);
        for (const sub of task.subtasks) {
            requireCheck(sub.id.startsWith(task.id + ' ') && /^S[1-9]\d*$/.test(sub.id.slice(task.id.length + 1)),
                'Wrong subtask parent: ' + sub.id);
            requireCheck(!registry.has(sub.id), 'Duplicate subtask: ' + sub.id);
            registry.set(sub.id, sub);
            requireCheck(sub.evidence.length, 'S needs evidence: ' + sub.id);
            sub.evidence.forEach(evidence);
            requireCheck(['audit', 'implementation'].includes(sub.admissionRole), 'Unknown S role');
            if (sub.canReceive) requireCheck(sub.receipt, 'Receiving S needs acceptance: ' + sub.id);
        }
    }
    const packages = checkPackages(root, data.futurePackages, inventory, evidence);
    const nodes = new Map();
    for (const node of data.nodes) {
        const label = node.label;
        requireCheck(!nodes.has(label), 'Duplicate node ownership: ' + label);
        requireCheck(inventory.has(label) && inventory.get(label).line === node.line, 'Unknown/moved node: ' + label);
        nodes.set(label, node);
        const receiver = registry.get(node.receiver);
        requireCheck(receiver?.canReceive, 'No registered receiver: ' + label);
        requireCheck(node.receivingBasis, 'Missing responsibility basis: ' + label);
        if (node.futurePackage !== null) {
            requireCheck(packages.has(node.futurePackage), 'Unknown future package: ' + label);
            requireCheck(receiver.admissionRole === 'audit', 'Future candidate needs explicit audit custody');
        }
        requireCheck(node.history.length, 'Node needs historical evidence or an explicit audit record');
        for (const entry of node.history) {
            requireCheck(tasks.has(entry.task), 'Unknown historical task');
            if (entry.subtask !== null) {
                requireCheck(registry.has(entry.subtask) && entry.subtask.startsWith(entry.task + ' S'),
                    'Unknown/misparented historical S');
            }
            requireCheck(entry.relation, 'Historical relation must state its evidence boundary');
            evidence(entry.evidence);
        }
    }
    requireCheck(nodes.size === inventory.size, 'Inventory has nodes without receivers');
    const owners = new Map();
    const events = new Set();
    for (const event of data.events) {
        requireCheck(!events.has(event.id), 'Duplicate event ID');
        events.add(event.id);
        applyEvent(event, owners, registry, inventory, evidence);
    }
    requireCheck(owners.size === nodes.size && data.nodes.every(node => owners.get(node.label) === node.receiver),
        'Current owners differ from accepted event history');
    const runs = new Map();
    for (const run of data.runs) {
        requireCheck(registry.has(run.subtask), 'Unknown run S');
        requireCheck(run.kind === registry.get(run.subtask).admissionRole, 'Run role differs from S registry');
        for (const field of ['scope', 'expectedMatches', 'actualMatches', 'incomingComplete']) {
            uniqueLabels(run[field], inventory, 'Run ' + field);
        }
        const scope = new Set(run.scope);
        const incoming = new Set(run.incomingComplete);
        requireCheck(subset(run.expectedMatches, scope), 'Run forecast outside scope');
        requireCheck(subset(run.actualMatches, scope), 'Run actual outside scope');
        requireCheck(incoming.size === run.baseline, 'Run incoming completed-name count differs');
        requireCheck(!run.expectedMatches.some(label => incoming.has(label)), 'Run forecast double-counts existing matches');
        requireCheck(!run.actualMatches.some(label => incoming.has(label)), 'Run actual double-counts existing matches');
        requireCheck(run.maximumComplete === run.baseline + run.expectedMatches.length, 'Run forecast count differs');
        evidence(run.evidence);
        if (!runs.has(run.subtask)) runs.set(run.subtask, []);
        runs.get(run.subtask).push(run);
    }
    const current = readText(path.join(root, 'docs/states/CURRENT.md'));
    for (const [, id] of current.matchAll(/^## (M\d+ T(?:\d+|d) S\d+) Packet\s*$/gm)) {
        requireCheck(registry.has(id), 'Active packet S must be registered: ' + id);
        requireCheck(runs.has(id), 'Active S needs a registered exact scope and forecast: ' + id);
    }
    const complete = new Set([...inventory].filter(([, item]) => item.status === 'ROM-match complete')
        .map(([label]) => label));
    return { inventory, registry, nodes, owners, events, runs, complete, evidence };
}

function sameList(left, right) {
    return left.length === right.length && left.every((value, index) => value === right[index]);
}

function checkAdmission(context, admission) {
    const { inventory, registry, nodes, complete, runs } = context;
    const { taskId, kind, scope, expectedMatches } = admission;
    requireCheck(registry.has(taskId), 'Admission must name a registered taskId including S');
    requireCheck(['audit', 'implementation'].includes(kind), 'Admission needs kind');
    requireCheck(kind === registry.get(taskId).admissionRole, 'Admission role differs from registry');
    uniqueLabels(scope, inventory, 'Admission scope');
    uniqueLabels(expectedMatches, inventory, 'Admission forecast');
    requireCheck(admission.baseline === complete.size && admission.total === inventory.size, 'Stale admission baseline');
    requireCheck(subset(expectedMatches, new Set(scope)) && !expectedMatches.some(label => complete.has(label)),
        'Invalid forecast subset');
    requireCheck(admission.maximumComplete === complete.size + expectedMatches.length, 'Wrong closing forecast');
    requireCheck(admission.focusedTests?.length && admission.romRoute, 'Admission needs validation baseline');
    if (kind === 'implementation') {
        requireCheck(scope.every(label => nodes.get(label).receiver === taskId),
            'S must receive nodes before implementation admission');
    }
    const matching = (runs.get(taskId) || []).filter(run =>
        sameList(run.scope, scope) && sameList(run.expectedMatches, expectedMatches) &&
        run.baseline === admission.baseline && run.maximumComplete === admission.maximumComplete);
    requireCheck(matching.length, 'Admission scope/forecast must first be registered in ledger runs');
    requireCheck(matching.some(run => !run.actualMatches.length &&
        equalSets(new Set(run.incomingComplete), complete)),
        'Admission needs a fresh incoming-complete snapshot and no claimed actual matches');
}

function checkClosure(context, closure) {
    const { inventory, registry, nodes, complete, runs, evidence } = context;
    const { taskId, actualMatches } = closure;
    requireCheck(registry.has(taskId), 'Closure has unknown S');
    evidence(closure.evidence);
    uniqueLabels(actualMatches, inventory, 'Closure actual matches');
    requireCheck(subset(actualMatches, complete), 'Closure claims unverified matches');
    requireCheck(closure.complete === complete.size && closure.total === inventory.size, 'Closure aggregate is stale');
    requireCheck((runs.get(taskId) || []).some(run =>
        sameList(run.actualMatches, actualMatches) && subset(actualMatches, new Set(run.scope))),
        'Closure actual set not recorded in S run');
    const retained = [...nodes.values()].filter(node => node.receiver === taskId && !complete.has(node.label));
    requireCheck(!retained.length, 'S cannot close while retaining unfinished nodes: ' +
        retained.slice(0, 5).map(node => node.label).join(', '));
}

const headings = [
    `# Node-to-task responsibility ledger

Generated from [NODE_TASK_LEDGER.json](NODE_TASK_LEDGER.json) by
\`node tools/node_task_ledger.js --write\`. JSON owns responsibility/history;
the [inventory](../etc/architecture/smb1-rom-migration-inventory.md) alone owns
conformance. This view must not be edited independently.

Every node has exactly one receiving S. Receipt is accountable backlog
ownership, not simultaneous active execution or a completion claim. Historical
mentions can overlap; historical T-only records retain an unknown S instead
of inventing one. Future tasks register and accept transfers on admission.
T24 S2 retains explicit custody of closed-root/unallocated candidates until
an admitted successor accepts them; it cannot close with unfinished custody.

## Receiving subtasks

| Receiving S | Exact node count | Exact node set |
| --- | ---: | --- |
`,
    `
## Future admission packages and queued plans

Custody is a current receipt. Planned coverage is a queued scope and does not
transfer existing ownership or allocate a numeric T.

| Candidate | Nodes held in custody | Queued scope / S slots | Admission path / reason |
| --- | ---: | --- | --- |
`,
    `
## Every node

| ROM line | Node | Current receiving S | Future package / basis | Historical T/S records |
| ---: | --- | --- | --- | --- |
`,
    `
## All known historical and planned T/S

Zero exact labels means the record supplies no exact per-node binding, not
that the task did no work. Consult its evidence; never manufacture an S or
claim the whole slice was completed. Future IDs are added here on admission.

| T or S | Exact historically mentioned nodes | Current received nodes | Evidence / record boundary |
| --- | ---: | ---: | --- |
`,
    `
## Accepted ownership events

| Event | From | Receiving S | Nodes | Acceptance evidence |
| --- | --- | --- | ---: | --- |
`,
    `
## Recorded S estimates and actual matches

Only runs with retained exact evidence appear here; older missing estimates
are not reconstructed as historical promises. Exact scope arrays are in JSON.

| S | Scope count | Incoming complete | Expected new names / count | Actual new names / count | State / evidence |
| --- | ---: | ---: | --- | --- | --- |
`
];

function appendToSet(index, key, label) {
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(label);
}

function markdown(data) {
    const received = new Map();
    const byTask = new Map();
    const bySubtask = new Map();
    const custody = new Map();
    for (const node of data.nodes) {
        appendToSet(received, node.receiver, node.label);
        appendToSet(custody, node.futurePackage, node.label);
        for (const record of node.history) {
            appendToSet(byTask, record.task, node.label);
            if (record.subtask) appendToSet(bySubtask, record.subtask, node.label);
        }
    }
    const count = (index, key) => index.get(key)?.size ?? 0;
    const link = file => '[record](../../' + file + ')';
    const code = name => '`' + name + '`';
    const row = (...values) => '| ' + values.join(' | ') + ' |\n';
    const text = [headings[0]];
    for (const id of [...received.keys()].sort()) {
        text.push(row(id, count(received, id), [...received.get(id)].map(code).join(', ')));
    }
    text.push(headings[1]);
    for (const item of data.futurePackages) {
        const plan = Object.hasOwn(item, 'plans')
            ? item.scope.length + ' nodes / ' + item.plans.length + ' planned S'
            : 'not decomposed here';
        text.push(row(item.id, count(custody, item.id), plan, link(item.proposal) + '; ' + item.reason));
    }
    text.push(headings[2]);
    for (const node of data.nodes) {
        const history = new Set(node.history.map(record => record.subtask || record.task + ' / S not recorded'));
        text.push(row(node.line, code(node.label), node.receiver,
            (node.futurePackage || 'existing closure backlog') + '; ' + node.receivingBasis,
            [...history].sort().join('; ')));
    }
    text.push(headings[3]);
    const taskOrder = data.tasks.map(task => task.id).sort();
    const tasks = new Map(data.tasks.map(task => [task.id, task]));
    for (const id of taskOrder) {
        const task = tasks.get(id);
        const records = task.evidence.map(link).join('; ');
        text.push(row(id, count(byTask, id), '-', records + (task.subtasks.length ? '' : '; S not recorded')));
        for (const sub of task.subtasks) {
            text.push(row(sub.id, count(bySubtask, sub.id), count(received, sub.id),
                sub.recordKinds.join(', ') + '; ' + sub.evidence.map(link).join('; ')));
        }
    }
    text.push(headings[4]);
    for (const event of data.events) {
        text.push(row(event.id, event.from || 'initial ledger', event.to, event.nodes.length,
            event.acceptedBy + '; ' + link(event.evidence)));
    }
    text.push(headings[5]);
    const forecast = labels => (labels.map(code).join(', ') || 'none') + ' / ' + labels.length;
    for (const run of data.runs) {
        text.push(row(run.subtask, run.scope.length, run.baseline, forecast(run.expectedMatches),
            forecast(run.actualMatches), run.state + '; ' + link(run.evidence)));
    }
    return text.join('');
}

function main() {
    const { values: args } = parseArgs({
        options: {
            root: { type: 'string', default: path.join(__dirname, '..') },
            ledger: { type: 'string' },
            write: { type: 'boolean' },
            admission: { type: 'string' },
            closure: { type: 'string' },
            transfer: { type: 'string' },
            subtask: { type: 'string' },
            help: { type: 'boolean', short: 'h' },
        },
    });
    if (args.help) {
        console.log('Validate and render the node/T/S responsibility ledger.\n' +
            'Usage: node tools/node_task_ledger.js [--root DIR] [--ledger FILE] [--write]\n' +
            '       [--admission FILE] [--closure FILE] [--transfer FILE] [--subtask ID]');
        return;
    }
    const root = path.resolve(args.root);
    const data = readJson(args.ledger || path.join(root, 'docs/states/NODE_TASK_LEDGER.json'));
    const context = validate(root, data);
    if (args.admission) checkAdmission(context, readJson(args.admission));
    if (args.closure) checkClosure(context, readJson(args.closure));
    if (args.transfer) {
        const event = readJson(args.transfer);
        requireCheck(!context.events.has(event.id), 'Transfer event ID already exists');
        applyEvent(event, context.owners, context.registry, context.inventory, context.evidence);
    }
    const view = path.join(root, 'docs/states/NODE_TASK_LEDGER.md');
    if (args.write) {
        fs.writeFileSync(view, markdown(data), 'utf8');
    } else if (!args.ledger) {
        requireCheck(fs.existsSync(view) && readText(view) === markdown(data), 'Ledger Markdown is stale; run --write');
    }
    if (args.subtask) {
        requireCheck(context.registry.has(args.subtask), 'Unknown queried S');
        console.log(JSON.stringify({
            subtask: args.subtask,
            received: data.nodes.filter(node => node.receiver === args.subtask).map(node => node.label),
            historical: data.nodes.filter(node => node.history.some(item => item.subtask === args.subtask))
                .map(node => node.label),
            runs: context.runs.get(args.subtask) || [],
        }, null, 2));
        return;
    }
    const receivers = new Map();
    for (const node of data.nodes) receivers.set(node.receiver, (receivers.get(node.receiver) || 0) + 1);
    console.log(JSON.stringify({
        nodes: context.inventory.size,
        receivers: Object.fromEntries(receivers),
        tasks: data.tasks.length,
        subtasks: context.registry.size,
        orphanNodes: 0,
        custodyNodes: data.nodes.filter(node => node.futurePackage !== null).length,
    }, null, 2));
}

try {
    main();
} catch (error) {
    console.error('Node task ledger check failed: ' + error.message);
    process.exitCode = 1;
}
