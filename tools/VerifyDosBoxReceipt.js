'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { crc32 } = require('node:zlib');

const runtime = 'DOSBox0.74-3/SDL1.2 dummy';

function check(condition, message) {
    if (!condition) throw new Error(message);
}

function bitmap(file) {
    const data = fs.readFileSync(file);
    check(data.length >= 30 && data.toString('ascii', 0, 2) === 'BM' &&
        data.readUInt16LE(28) === 24, 'Expected captured 24-bit surface: ' + file);
    const offset = data.readUInt32LE(10);
    const width = data.readInt32LE(18);
    const signedHeight = data.readInt32LE(22);
    const height = Math.abs(signedHeight);
    check(width > 0 && height > 0, 'Invalid surface size: ' + file);
    const stride = Math.ceil(width * 3 / 4) * 4;
    check(offset >= 30 && stride * height <= data.length - offset, 'Truncated captured surface: ' + file);
    const rows = [];
    for (let y = 0; y < height; y++) {
        const start = offset + (signedHeight < 0 ? y : height - y - 1) * stride;
        rows.push(data.subarray(start, start + width * 3));
    }
    return { width, height, rows };
}

function colorAt(row, x) {
    return row.readUIntLE(x * 3, 3);
}

function dimensions(image) {
    return [image.width, image.height];
}

function sameSize(a, b) {
    return a.width === b.width && a.height === b.height;
}

function samePicture(a, b) {
    return sameSize(a, b) && a.rows.every((row, index) => row.equals(b.rows[index]));
}

function colorSet(image) {
    const colors = new Set();
    for (const row of image.rows) {
        for (let x = 0; x < image.width; x++) colors.add(colorAt(row, x));
    }
    return colors;
}

function colorCount(image, color, from = 0, until = image.height) {
    let count = 0;
    for (const row of image.rows.slice(from, until)) {
        for (let x = 0; x < image.width; x++) if (colorAt(row, x) === color) count++;
    }
    return count;
}

function playerBounds(image, name) {
    const { width, height } = image;
    check((width === 640 && height === 400) || (width === 512 && height === 480),
        name + ': unexpected graphics extent');
    let left = width, top = height, right = -1, bottom = -1, count = 0;
    for (let y = Math.round(60 * width / 640); y < Math.round(348 * height / 400); y++) {
        for (let x = 0; x < width; x++) {
            if (colorAt(image.rows[y], x) !== 0x982020) continue;
            left = Math.min(left, x);
            top = Math.min(top, y);
            right = Math.max(right, x);
            bottom = Math.max(bottom, y);
            count++;
        }
    }
    check(count >= 20, name + ': missing visible player');
    return [left, top, right, bottom];
}

function center(bounds) {
    return (bounds[0] + bounds[2]) / 2;
}

function snapshot(file) {
    const data = fs.readFileSync(file);
    check(data.length === 10035 && data.readUInt16LE(8) === 2, 'Unexpected snapshot size or version');
    const checksum = crc32(data.subarray(36), crc32(data.subarray(0, 32)));
    check(data.readUInt32LE(32) === checksum, 'Snapshot CRC does not match');
    return data;
}

function context(folder) {
    const locate = name => path.join(folder, name);
    const text = name => fs.readFileSync(locate(name), 'utf8');
    const exists = name => fs.existsSync(locate(name));
    const picture = name => bitmap(locate(name + '.bmp'));
    const hash = name => createHash('sha256').update(fs.readFileSync(locate(name))).digest('hex');
    const write = (name, data) => fs.writeFileSync(locate(name), JSON.stringify(data, null, 2) + '\n');
    function checkBudget() {
        let size = 0;
        for (const item of fs.readdirSync(folder)) {
            if (/\.bmp$/i.test(item)) size += fs.statSync(locate(item)).size;
        }
        check(size <= 20000000, 'Capture budget exceeded');
    }
    function checkExit() {
        check(text('exit.ok').trim() === 'MYSMB_EXIT_OK', 'Escape did not return to DOS');
    }
    return { locate, text, exists, picture, hash, write, checkBudget, checkExit };
}

function play(ctx) {
    const names = ['title', 'start', 'right-run', 'jump', 'before-left', 'release', 'stopped', 'exit'];
    const frames = Object.fromEntries(names.map(name => [name, ctx.picture(name)]));
    const player = Object.fromEntries(names.slice(1, -1).map(name => [name, playerBounds(frames[name], name)]));
    check(center(player['right-run']) > center(player.start), 'Held right did not advance');
    check(center(player['before-left']) < center(player['right-run']), 'Held left did not reverse movement');
    check(Math.abs(center(player.stopped) - center(player.release)) <= 4, 'Release did not settle');
    const titleBannerPixels = colorCount(frames.title, 0x783c00, 40, 160);
    check(titleBannerPixels > 5000, 'Title banner missing');
    const skyPixels = colorCount(frames.start, 0x787ce8);
    check(skyPixels > 100000, 'Start remains in black transition');
    const colors = colorSet(frames.exit);
    check(colors.size <= 4 && colors.has(0), 'DOS text mode not restored');
    ctx.checkExit();
    const log = ctx.text('probe.log');
    for (const name of names) {
        check(log.includes('capture ' + name + '.bmp result=0'), 'Missing capture: ' + name);
    }
    for (const symbol of [13, 100, 106, 107, 97, 27]) {
        for (const edge of [0, 1]) {
            const count = log.split('key ' + symbol + ' ' + edge + ' ').length - 1;
            check(count === 1, 'Missing or repeated key edge: ' + symbol + '/' + edge);
        }
    }
    return { runtime, playerBounds: player, skyPixels, titleBannerPixels, exitText: true,
        kEdgeInjected: true, gameplayObservationMilliseconds: 24000,
        productSha256: ctx.hash('MYSMB.EXE'), romEquivalenceCredit: 0, performanceQualification: false };
}

function textRoute(ctx) {
    ctx.checkBudget();
    const names = ['graphics-before', 'graphics-stable', 'graphics-after', 'text', 'text-held',
        'text-again', 'text-loaded', 'graphics-loaded'];
    const [before, stable, after, text, held, again, loaded, graphicsLoaded] = names.map(ctx.picture);
    const preconditions = {
        graphicsStableBeforeTab: samePicture(before, stable),
        graphicsRoundTripEqual: samePicture(before, after),
        textModeEntered: !sameSize(text, before),
        heldTabTextEqual: samePicture(text, held),
        exitToDos: ctx.exists('exit.ok'),
        snapshotCreated: ctx.exists('mysmb.sav'),
        productSha256: ctx.hash('MYSMB.EXE'),
    };
    ctx.write('preconditions.json', preconditions);
    check(preconditions.graphicsStableBeforeTab, 'Pause precondition failed before Tab; round-trip verdict unavailable');
    check(sameSize(before, after) && sameSize(before, graphicsLoaded) && preconditions.graphicsRoundTripEqual,
        'Paused graphics changed across Tab');
    check(preconditions.heldTabTextEqual && samePicture(text, again) && sameSize(text, loaded),
        'Held Tab or round trip changed paused text');
    check(text.width % 80 === 0 && text.height % 50 === 0 && preconditions.textModeEntered,
        'Text mode was not entered at the expected extent');
    const colors = colorSet(text).size;
    check(colors >= 4, 'Text lost object foreground/background colors');
    const cellWidth = text.width / 80;
    const cellHeight = text.height / 50;
    const patterns = new Set();
    for (let y = 0; y < text.height; y += cellHeight) {
        const rows = text.rows.slice(y, y + cellHeight);
        for (let x = 0; x < text.width; x += cellWidth) {
            patterns.add(rows.map(row => row.toString('hex', x * 3, (x + cellWidth) * 3)).join(''));
        }
    }
    check(patterns.size >= 12, 'Text scene has insufficient glyph/color variation');
    const save = snapshot(ctx.locate('mysmb.sav'));
    check(save[36 + 4746] === 1, 'Snapshot lost enabled source observations');
    check(preconditions.exitToDos, 'Escape did not return to DOS');
    return {
        runtime, cells: 4000, textDimensions: dimensions(text), graphicsDimensions: dimensions(before),
        textColors: colors, cellPatterns: patterns.size, pausedGraphicsRoundTripEqual: true,
        heldTabTextEqual: true, graphicsStableBeforeTab: true, secondTextEntryEqual: true,
        observedSnapshotBytes: save.length, loadRetainsTextMode: true, exitToDos: true,
        productSha256: preconditions.productSha256, romEquivalenceCredit: 0, performanceQualification: false,
    };
}

function snapshotRoute(ctx) {
    const save = snapshot(ctx.locate('GAME/mysmb.sav'));
    check(save.toString('ascii', 0, 8) === 'MYSMBSAV' && save.readUInt16LE(10) === 2 &&
        save.readUInt32LE(12) === 9999, 'Unexpected DOS snapshot schema');
    check(!save.subarray(36 + 4622, 36 + 4746).some(Boolean), 'DOS snapshot must declare absent audio renderer');
    check(save[36 + 4746] === 1, 'DOS snapshot lost enabled observations');
    const seeded = ctx.text('input.script').split(/\r?\n/).includes('6000 key 111 1');
    check(Boolean(save[36 + 5 + 0x776] & 1) === seeded, 'Snapshot did not preserve the current pause state');
    check(!ctx.exists('mysmb.sav') && !ctx.exists('GAME/mysmb.tmp') && !ctx.exists('GAME/mysmb.log'),
        'Misplaced or failed save operation');
    const names = ['saved', 'moved', 'loaded'];
    const player = Object.fromEntries(names.map(name => [name, playerBounds(ctx.picture(name), name)]));
    check(center(player.moved) > center(player.saved) + 10, 'Right did not move player');
    check(Math.abs(center(player.loaded) - center(player.saved)) <= 4, 'O did not restore position');
    const paused = ctx.exists('paused.bmp');
    check(paused === seeded, 'Seeded pause capture is missing or unexpected');
    if (paused) check(samePicture(ctx.picture('paused'), ctx.picture('paused-again')), 'Enter did not pause');
    ctx.checkExit();
    check(colorSet(ctx.picture('exit')).size <= 4, 'DOS text mode not restored');
    const log = ctx.text('probe.log');
    for (const name of [...names, 'exit']) {
        check(log.includes('capture ' + name + '.bmp result=0'), 'Missing capture: ' + name);
    }
    return { runtime, saveBytes: save.length, exeDirectoryIndependentOfCwd: true, playerBounds: player,
        saveFrame: save.readUInt32LE(36), audioRenderer: 'unavailable', exitText: true,
        pausedCacheAndTitleSeed: paused, productSha256: ctx.hash('GAME/MYSMB.EXE'),
        romCredit: 0, performanceQualification: false };
}

function coldInput(ctx) {
    ctx.checkBudget();
    const script = ctx.text('input.script').split(/\r?\n/);
    check(script.includes('7000 key 13 1') && !script.includes('7000 key 111 1'),
        'Seeded route is not cold-start evidence');
    const title = ctx.picture('title');
    const graphics = ctx.picture('graphics-before');
    const text = ctx.picture('text');
    check(title.width === 640 && title.height === 400, 'Unexpected title extent');
    check(text.width === 720 && text.height === 400, 'Tab was not consumed');
    check(!samePicture(title, graphics), 'Cold-start picture did not progress');
    ctx.checkExit();
    const save = snapshot(ctx.locate('mysmb.sav'));
    const log = ctx.text('probe.log');
    for (const symbol of [13, 9, 112, 111, 27]) {
        check(log.includes('key ' + symbol + ' 1 ') && log.includes('key ' + symbol + ' 0 '),
            'Missing key edges: ' + symbol);
    }
    return { contract: 'unseeded cold-start progress,Tab,save and Escape',
        coldStart: true, graphicsProgressed: true, textEntered: true, runningSnapshotCreated: true,
        snapshotBytes: save.length, exitToDos: true, loadRequestsInjected: true,
        loadEqualityProved: false, pauseAcceptanceProved: false, historicalFailureCauseProved: false,
        productSha256: ctx.hash('MYSMB.EXE'), romEquivalenceCredit: 0, performanceQualification: false };
}

try {
    check(typeof crc32 === 'function', 'DOSBox receipts require Node.js 22.2 or newer');
    const [route, directory, ...extra] = process.argv.slice(2);
    const verifiers = new Map([['Play', play], ['Text', textRoute], ['Snapshot', snapshotRoute], ['ColdInput', coldInput]]);
    check(directory && verifiers.has(route) && !extra.length,
        'Usage: node VerifyDosBoxReceipt.js Play|Text|Snapshot|ColdInput DIRECTORY');
    const root = fs.realpathSync(path.join(__dirname, '../build'));
    const folder = fs.realpathSync(directory);
    const relative = path.relative(root, folder);
    check(relative && !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..',
        'Protected receipts must remain below ignored build');
    const ctx = context(folder);
    const receipt = verifiers.get(route)(ctx);
    ctx.write(route === 'ColdInput' ? 'cold-input-receipt.json' : 'receipt.json', receipt);
    console.log(JSON.stringify(receipt));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
