'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { createHash } = require('node:crypto');

const facets = ['producerConsumer', 'addressAlias', 'overwrite', 'crossPhaseLifetime',
    'registerFlagStack', 'callerReturn', 'sourceBinding'];
const statuses = ['exact', 'infeasible', 'mismatch', 'needs-evidence', 'unclassified'];
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const exists = file => fs.statSync(file, { throwIfNoEntry: false })?.isFile();
const hash = text => createHash('sha256').update(text).digest('hex');
const digest = values => hash([...values].sort().join('\n'));
const sum = values => values.reduce((total, value) => total + value, 0);
const subset = (values, allowed) => [...values].every(value => allowed.has(value));
function equalSet(a, b) {
    const left = new Set(a);
    const right = new Set(b);
    return left.size === right.size && subset(left, right);
}
const unique = values => new Set(values).size === values.length;
function check(ok, message) { if (!ok) throw new Error(message); }

function validateLedger(ledger, registry, root) {
    check(ledger.schemaVersion === 1, 'unknown ledger schema');
    const { universe, uses, groups, findings, coverageSlots: routes, executionPlan: plan, sourceSnapshot } = ledger;
    const useIds = uses.map(use => use.id);
    check(uses.length === universe.instructionSites && uses.length === 10691, 'missing instruction site');
    check(unique(useIds) && unique(uses.map(use => use.pc)), 'duplicate use ID or PC');
    check(digest(uses.map(use => use.id + ':' + use.pc)) === universe.instructionIdentitySha256, 'source universe changed');
    const nodePaths = new Map(registry.nodes.map(node => [node.label, node.currentSourcePaths]));
    const regions = {};
    const groupMap = new Map(groups.map(group => [group.id, group]));
    check(groupMap.size === groups.length, 'duplicate group');
    check(digest(groupMap.keys()) === universe.groupIdentitySha256, 'obligation group universe changed');
    const groupUses = new Map(groups.map(group => [group.id, []]));
    for (const use of uses) {
        check(nodePaths.has(use.label), 'unknown inventory label');
        if (use.memoryRegion !== 'none') regions[use.memoryRegion] = (regions[use.memoryRegion] || 0) + 1;
        check(groupMap.has(use.group), 'unassigned use');
        check(groupMap.get(use.group).currentOwner === use.currentOwner, 'wrong group owner: ' + use.id);
        check(['accepted-scoped', 'needs-evidence'].includes(use.localDisposition), 'unknown local disposition');
        check(use.localDisposition !== 'accepted-scoped' || use.localReceipt, 'accepted site without receipt');
        groupUses.get(use.group).push(use);
    }
    check(equalSet(Object.keys(regions), Object.keys(universe.memoryRegions)) &&
        Object.entries(regions).every(([name, count]) => universe.memoryRegions[name] === count), 'memory universe changed');
    const explicitMemorySites = sum(Object.values(regions));
    check(explicitMemorySites === universe.explicitMemorySites && explicitMemorySites === 4171, 'memory site count changed');
    const knownPaths = new Set(Object.keys(sourceSnapshot));
    for (const group of groups) {
        check(equalSet(Object.keys(group.facets), facets), 'missing integration facet');
        const members = groupUses.get(group.id);
        const paths = new Set(members.flatMap(use => nodePaths.get(use.label)));
        check(equalSet(group.currentSourcePaths, paths) && subset(paths, knownPaths),
            'missing concrete source dependency for group');
        check(group.useCount === members.length, 'group membership count changed');
        for (const facet of Object.values(group.facets)) {
            check(['pending-reconciliation', 'closed'].includes(facet.status), 'unknown facet status');
            check(facet.status !== 'closed' || (facet.domain && facet.staticEvidence && facet.romEvidence),
                'closed facet without domain and dual evidence');
        }
    }
    for (const [file, fingerprint] of Object.entries(sourceSnapshot)) {
        const source = path.join(root, file);
        check(exists(source), 'missing source dependency: ' + file);
        check(hash(fs.readFileSync(source, 'utf8').replace(/\r\n?/g, '\n')) === fingerprint,
            'source dependency changed; reconcile affected proofs: ' + file);
    }
    const findingIds = findings.map(finding => finding.id);
    const knownUses = new Set(useIds);
    check(unique(findingIds), 'duplicate finding');
    for (const finding of findings) {
        check(['open', 'closed'].includes(finding.status), 'unknown finding status');
        check(subset(finding.useIds, knownUses), 'finding outside fixed universe');
        check(['oldEvidence', 'missingCondition', 'gameplayImpact', 'receiver', 'exit'].every(key => finding[key]),
            'incomplete finding');
        check(finding.status !== 'closed' || (finding.repairOrExclusionEvidence && finding.reAuditEvidence),
            'unsupported finding closure');
    }
    check(registry.nodeTotal === 1992 && registry.rawControlEdgeTotal === 4342, 'node/control universe changed');
    check(digest(nodePaths.keys()) === universe.nodeIdentitySha256, 'node identity universe changed');
    check(digest(registry.controlEdges.map(edge => [edge.id, edge.from, edge.to, edge.type].join(':'))) ===
        universe.controlIdentitySha256, 'control identity universe changed');
    const routeIds = routes.map(route => route.id);
    check(unique(routeIds), 'duplicate coverage slot');
    if (plan.state === 'queued-owner-approved-deferral') {
        check(plan.activeReceiver === null && plan.historicalReceiver === ledger.taskId,
            'queued plan must not retain an active receiver');
        check(plan.queuedProposal && exists(path.join(root, plan.queuedProposal)), 'queued plan needs an existing proposal');
        const handoff = plan.handoff || {};
        check(handoff.evidence && exists(path.join(root, handoff.evidence)), 'queued plan needs accepted closure evidence');
        const pending = groups.filter(group => Object.values(group.facets).some(facet => facet.status !== 'closed'));
        const pendingIds = pending.map(group => group.id);
        function partition(actual, expected, message) {
            check(actual.length === expected.length && equalSet(actual, expected), message);
        }
        partition(handoff.pendingGroupIds || [], pendingIds, 'handoff omits or duplicates pending groups');
        check(handoff.pendingFacets === pending.flatMap(group => Object.values(group.facets))
            .filter(facet => facet.status !== 'closed').length, 'handoff pending facet count changed');
        const slots = plan.queuedSlots || [];
        check(slots.length && unique(slots.map(slot => slot.id)), 'queued slots missing or duplicated');
        partition(slots.flatMap(slot => slot.groupIds || []), pendingIds, 'queued slots omit or duplicate pending groups');
        partition(slots.flatMap(slot => slot.coverageIds || []), routeIds, 'queued slots omit or duplicate coverage');
        check(equalSet(handoff.findingIds || [], findingIds) && equalSet(handoff.coverageIds || [], routeIds),
            'handoff loses finding or coverage identities');
    } else {
        check(plan.activeReceiver === ledger.taskId && ledger.taskId === 'M2 T70 S17', 'wrong current plan receiver');
    }
    const order = plan.groupOrder;
    check(order.length === groups.length && equalSet(order, groupMap.keys()), 'plan misses or duplicates owner obligations');
    const phases = Object.fromEntries(plan.phases.map(phase => [phase.key, phase]));
    check(equalSet(Object.keys(phases), ['material', 'pixels', 'routes', 'snapshot']), 'missing continuation phase');
    check(JSON.stringify(phases.material.groupIds) === JSON.stringify(order) &&
        equalSet(phases.material.findingIds, findingIds), 'current material plan misses existing obligations');
    const assigned = [...phases.pixels.coverageIds, ...phases.routes.coverageIds];
    check(assigned.length === routes.length && equalSet(assigned, routeIds), 'coverage slot omitted or duplicated in successor plan');
    check(equalSet(phases.snapshot.packageKeys, registry.finalCertification.gapClosure.map(gap => gap.key)),
        'final plan misses a certification package');
    for (const route of routes) {
        check(['pending', 'closed'].includes(route.status), 'unknown coverage status');
        check(route.status !== 'closed' || ['manifest', 'terminalCheckpoint', 'branchContract', 'evidence']
            .every(key => route[key]), 'unsupported route closure');
    }
    const integrations = groups.flatMap(group => Object.values(group.facets));
    const acceptedScopedSites = uses.filter(use => use.localDisposition === 'accepted-scoped').length;
    const closedIntegrationFacets = integrations.filter(facet => facet.status === 'closed').length;
    const openFindings = findings.filter(finding => finding.status === 'open').length;
    const closedCoverageSlots = routes.filter(route => route.status === 'closed').length;
    if (registry.finalCertification.status === 'complete') {
        check(acceptedScopedSites === uses.length && closedIntegrationFacets === integrations.length &&
            !openFindings && closedCoverageSlots === routes.length, 'final certificate leaves ledger obligations open');
    }
    return { metadataValidationOnly: true, instructionSites: uses.length, acceptedScopedSites, explicitMemorySites,
        groups: groups.length, integrationFacets: integrations.length, closedIntegrationFacets, openFindings,
        coverageSlots: routes.length, closedCoverageSlots, localExactNodes: registry.nodeCounts.exact,
        feasibleControlTotal: registry.feasibleControlEdgeTotal, materialReceipts: registry.materialEdges.length,
        materialReceiptTotalIsNotAnAuditDenominator: true };
}

function auditFields(record, identity, root) {
    check(statuses.includes(record.status), identity + ' has an unknown disposition');
    const paths = record.currentSourcePaths;
    check(Array.isArray(paths) && paths.length && unique(paths), identity + ' has missing or duplicate currentSourcePaths');
    for (const file of paths) {
        check(typeof file === 'string' && file.startsWith('src/app-mario/') && file.endsWith('.c') &&
            exists(path.join(root, file)), identity + ' references an invalid current source path ' + file);
    }
    if (record.status !== 'unclassified') {
        for (const key of ['currentCounterpart', 'semanticContract', 'semanticEvidence']) {
            check(record[key] && (!Array.isArray(record[key]) || record[key].length), identity + ' has no ' + key);
        }
    }
    if (record.status === 'exact') check(record.operationalEvidence &&
        (!Array.isArray(record.operationalEvidence) || record.operationalEvidence.length),
    identity + ' is exact without operational evidence');
}

function validateRegistry(registry, root) {
    const { nodes, controlEdges: edges, materialEdges: material = [], finalCertification: final } = registry;
    check(nodes.length === 1992 && registry.nodeTotal === 1992, 'node total must be the canonical 1,992');
    check(edges.length === 4342 && registry.controlEdgeTotal === 4342 && registry.rawControlEdgeTotal === 4342,
        'raw control-edge total must retain 4,342 source relations');
    const infeasible = edges.filter(edge => edge.status === 'infeasible');
    const feasible = edges.filter(edge => edge.status !== 'infeasible').map(edge => edge.id);
    check(registry.infeasibleControlEdgeTotal === infeasible.length && registry.feasibleControlEdgeTotal === feasible.length &&
        equalSet(registry.infeasibleControlEdgeIds || [], infeasible.map(edge => edge.id)), 'stale feasible-edge accounting');
    const labels = nodes.map(node => node.label);
    check(unique(labels) && unique(edges.map(edge => edge.id)) && unique(material.map(edge => edge.id)),
        'duplicate node or relation identity');
    for (const node of nodes) {
        auditFields(node, 'node ' + node.label, root);
        check(node.status === 'unclassified' || node.currentOwner, 'node has no current owner: ' + node.label);
    }
    for (const edge of edges) auditFields(edge, 'control edge ' + edge.id, root);
    for (const edge of material) {
        check(['producer', 'consumer', 'storage', 'feasiblePath'].every(key => edge[key]), 'incomplete material edge ' + edge.id);
        auditFields(edge, 'material edge ' + edge.id, root);
    }
    check(final, 'final-certificate boundary must be explicit');
    if (final.auditLedger) {
        const file = path.join(root, final.auditLedger);
        check(exists(file), 'fixed-universe audit ledger is missing');
        validateLedger(json(file), registry, root);
    }
    for (const [reviewed, expected, universe, key] of [[final.reviewedNodeLabels, labels, final.nodeUniverse, 'nodeLabels'],
        [final.reviewedControlEdgeIds, feasible, final.feasibleControlUniverse, 'feasibleControlIds']]) {
        check(unique(reviewed) && subset(reviewed, new Set(expected)), 'final reviewed identities must be unique and known');
        check(universe === expected.length, 'final-review universe must agree with source registry');
        const covered = final.cohortReview.flatMap(cohort => cohort[key]);
        check(covered.length === expected.length && equalSet(covered, expected), 'review cohorts do not partition ' + key);
    }
    check(['incomplete', 'complete'].includes(final.status), 'unknown final-certificate status');
    const gapMode = final.executionMode === 'bounded-gap-closure-no-new-audit-round';
    const gaps = final.gapClosure || [];
    if (gapMode) {
        check(gaps.length === 6 && equalSet(gaps.map(gap => gap.key),
            ['startup', 'bindings', 'material', 'pixels', 'routes', 'snapshot']), 'bounded gap register must retain six unique packages');
        for (const gap of gaps) {
            check(['pending', 'closed'].includes(gap.status), 'unknown gap disposition');
            check(gap.status !== 'closed' || gap.evidence, 'a closed gap needs scoped closure evidence');
        }
    }
    if (final.status === 'complete') {
        const covered = gapMode ? gaps.every(gap => gap.status === 'closed') && final.snapshotEvidence :
            equalSet(final.reviewedNodeLabels, labels) && equalSet(final.reviewedControlEdgeIds, feasible);
        check(covered && registry.dataEdges.status === 'complete' && final.materialTotal === material.length &&
            !final.blockers.length && [...nodes, ...edges, ...material].every(record => ['exact', 'infeasible'].includes(record.status)),
        'partial evidence cannot be a complete final certificate');
    }
    const counts = entries => Object.fromEntries(statuses.map(status => [status, entries.filter(item => item.status === status).length]));
    return { nodes: counts(nodes), controlEdges: counts(edges), rawControlEdges: edges.length,
        feasibleControlEdges: feasible.length, materialEdges: material.length, materialEnumeration: registry.dataEdges.status,
        ledgerMeaning: 'Scoped evidence dispositions, not full certification', metadataValidationOnly: true,
        finalCertificate: final.status, executionMode: final.executionMode || 'final-review',
        reviewAccounting: gapMode ? 'Superseded restart arrays;not active progress counters' :
            { finalReviewedNodes: final.reviewedNodeLabels.length, finalReviewedControls: final.reviewedControlEdgeIds.length },
        remainingWork: final.blockers };
}

if (require.main === module) try {
    const [mode, ...args] = process.argv.slice(2);
    const { values } = parseArgs({ args, options: { ledger: { type: 'string' }, registry: { type: 'string' } } });
    check(mode === 'ledger' || (mode === 'registry' && values.registry), 'Use <ledger|registry> [--ledger path] --registry path');
    const ledger = path.resolve(values.ledger || 'docs/states/M2_AUDIT_LEDGER.json');
    const registry = path.resolve(values.registry || 'docs/states/M2_CURRENT_EQUIVALENCE.json');
    const root = file => path.resolve(path.dirname(fs.realpathSync(file)), '../..');
    const data = json(registry);
    const report = mode === 'ledger' ? validateLedger(json(ledger), data, root(ledger)) : validateRegistry(data, root(registry));
    console.log(JSON.stringify(report, null, 2));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}

module.exports = { validateLedger, validateRegistry };
