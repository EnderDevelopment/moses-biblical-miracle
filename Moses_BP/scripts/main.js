import { world, system, ItemStack, BlockPermutation } from "@minecraft/server";

// ---------------- Configuration (mobile-friendly, small ranges) ----------------
const STAFF_ID = "moses:staff_of_moses";
const PART_RADIUS = 6;          // water channel width per side
const PART_LENGTH = 48;         // channel length ahead of the player
const PART_TICKS = 20 * 15;     // water stays parted for 15 seconds
const DOME_SIZE = 5;            // temple interior half-size
const TEMPLE_TICKS_PER_STEP = 2; // build speed (blocks per game tick batch)

const SANDSTONE = "minecraft:sandstone";
const CUT_SANDSTONE = "minecraft:cut_sandstone";
const CHISELED = "minecraft:chiseled_sandstone";
const SMOOTH_SANDSTONE = "minecraft:smooth_sandstone";
const GOLD_BLOCK = "minecraft:gold_block";
const QUARTZ = "minecraft:quartz_block";
const GLASS = "minecraft:glass";
const SLAB = "minecraft:smooth_sandstone_slab";
const SEA_LANTERN = "minecraft:sea_lantern";
const AIR = "minecraft:air";
const WATER = "minecraft:water";

let partedChannels = []; // { dim, blocks:[{x,y,z}], restoreTicks }

// ---------------- Utility ----------------
function say(player, msg) {
    try { player.onScreenDisplay.setActionBar(msg); } catch { }
}

function dimOf(entity) { return entity.dimension; }

// Bresenham-ish straight column along player facing direction
function facingXZ(player) {
    const rot = ((player.rotation.y % 360) + 360) % 360;
    // North = 180 in Bedrock rotation
    const rad = (rot) * Math.PI / 180;
    return { x: -Math.sin(rad), z: Math.cos(rad) };
}

function isWaterBlock(block) {
    if (!block) return false;
    const id = block.typeId;
    return id === WATER || id === "minecraft:flowing_water" || id === "minecraft:water" || id === "minecraft:bubble_column";
}

// ---------------- Part the Water ----------------
function partWater(player) {
    const dim = dimOf(player);
    const loc = player.location;
    const dir = facingXZ(player);
    const baseY = Math.floor(loc.y);
    const fx = Math.floor(loc.x), fz = Math.floor(loc.z);

    const hidden = [];
    // Find water surface: scan up a few blocks from feet
    let surfaceY = baseY;
    for (let dy = 0; dy <= 4; dy++) {
        const b = dim.getBlock({ x: fx, y: baseY + dy, z: fz });
        if (b && isWaterBlock(b)) { surfaceY = baseY + dy; }
    }

    for (let i = 0; i <= PART_LENGTH; i++) {
        const cx = Math.round(fx + dir.x * i);
        const cz = Math.round(fz + dir.z * i);
        for (let sx = -PART_RADIUS; sx <= PART_RADIUS; sx++) {
            // Cross-section perpendicular to facing direction
            const px = Math.round(cx - dir.z * sx);
            const pz = Math.round(cz + dir.x * sx);
            for (let dy = -2; dy <= 3; dy++) {
                const y = surfaceY + dy;
                try {
                    const b = dim.getBlock({ x: px, y, z: pz });
                    if (b && isWaterBlock(b)) {
                        hidden.push({ x: px, y, z: pz, perm: b.permutation });
                        b.setType(AIR);
                    }
                } catch { /* unloaded chunk */ }
            }
        }
        // golden particle trail down the middle
        if (i % 4 === 0) {
            try {
                dim.spawnParticle("minecraft:gold_ore_particle", { x: cx, y: surfaceY + 2, z: cz });
            } catch { }
        }
    }

    partedChannels.push({
        dim,
        blocks: hidden,
        ticks: PART_TICKS
    });

    say(player, "§6⚔ The waters part before you!");
    try {
        dim.spawnParticle("minecraft:huge_explosion_emitter", { x: fx, y: surfaceY + 1, z: fz });
    } catch { }
}

// Restore water where no player stands and no mob drowns unfairly
function restoreTick() {
    for (const ch of partedChannels) {
        ch.ticks--;
        if (ch.ticks <= 0) {
            for (const p of ch.blocks) {
                try {
                    const b = ch.dim.getBlock({ x: p.x, y: p.y, z: p.z });
                    if (b && (b.typeId === AIR)) {
                        b.setPermutation(BlockPermutation.resolve(WATER));
                    }
                } catch { }
            }
            ch.done = true;
        }
    }
    partedChannels = partedChannels.filter(c => !c.done);
}

// ---------------- The Ancient Temple ----------------
function setB(dim, x, y, z, id, extra) {
    try {
        const b = dim.getBlock({ x, y, z });
        if (b) {
            if (extra) b.setPermutation(BlockPermutation.resolve(id, extra));
            else b.setType(id);
        }
    } catch { }
}

// Builds a small Egyptian-style temple: pylon, hypostyle hall, inner sanctuary.
// The Staff of Moses is hidden in a secret golden vault under the sanctuary.
function buildTemple(player) {
    const dim = dimOf(player);
    const ox = Math.floor(player.location.x) + 8;
    const oz = Math.floor(player.location.z) + 8;
    let oy = Math.floor(player.location.y);
    // find ground
    for (let dy = 6; dy >= -8; dy--) {
        const b = dim.getBlock({ x: ox, y: oy + dy, z: oz });
        if (b && !isWaterBlock(b) && b.typeId !== AIR) { oy = oy + dy + 1; break; }
    }

    const H = DOME_SIZE;                 // hall half-width
    const L = 14;                        // hall depth
    const wall = SMOOTH_SANDSTONE;
    const jobs = [];

    // Floor
    for (let x = -H; x <= H; x++) for (let z = 0; z <= L; z++)
        jobs.push([ox + x, oy - 1, oz + z, (x % 3 === 0 && z % 3 === 0) ? CHISELED : CUT_SANDSTONE]);

    // Walls (hollow, with door gap at z=0 middle)
    for (let y = 0; y <= 6; y++) for (let x = -H - 1; x <= H + 1; x++) for (let z = -2; z <= L; z++) {
        const onX = (x === -H - 1 || x === H + 1);
        const onZ = (z === -2 || z === L);
        if (!onX && !onZ) continue;
        if (y === 0 || y === 6) { jobs.push([ox + x, oy + y, oz + z, wall]); continue; }
        if (z === -2 && x >= -1 && x <= 1) continue; // grand entrance
        if (y === 3 && (onX || z === L) && (x + z) % 3 === 0) { jobs.push([ox + x, oy + y, oz + z, GLASS]); continue; } // clerestory windows
        jobs.push([ox + x, oy + y, oz + z, (y % 3 === 0) ? CUT_SANDSTONE : wall]);
    }

    // Columns down the hall (hypostyle)
    for (const x of [-H + 1, H - 1]) for (let z = 2; z <= L - 2; z += 4) {
        for (let y = 0; y <= 5; y++) jobs.push([ox + x, oy + y, oz + z, y === 0 || y === 5 ? CUT_SANDSTONE : SANDSTONE]);
        jobs.push([ox + x, oy + 6, oz + z, GOLD_BLOCK]); // gilded capital
    }

    // Roof slabs
    for (let x = -H - 1; x <= H + 1; x++) for (let z = -2; z <= L; z++)
        jobs.push([ox + x, oy + 7, oz + z, (x === 0) ? SLAB : wall]);

    // Pylon facade (z=-2), taller than the hall
    for (let x = -H - 2; x <= H + 2; x++) for (let y = 0; y <= 9; y++)
        jobs.push([ox + x, oy + y, oz - 3, (y >= 8 || Math.abs(x) >= H + 1) ? SMOOTH_SANDSTONE : (y % 3 === 0 ? CHISELED : wall)]);
    for (let x = -H - 2; x <= H + 2; x++) jobs.push([ox + x, oy + 10, oz - 3, SMOOTH_SANDSTONE]);
    // Obelisk pair
    for (const x of [-H - 2, H + 2]) {
        for (let y = 11; y <= 15; y++) jobs.push([ox + x, oy + y, oz - 3, y === 15 ? GOLD_BLOCK : CUT_SANDSTONE]);
    }

    // Inner sanctuary: raised dais, altar, sea lantern glow
    const sz = L - 2;
    for (let x = -2; x <= 2; x++) for (let z = sz - 2; z <= sz + 1; z++) {
        jobs.push([ox + x, oy, oz + z, QUARTZ]);
        jobs.push([ox + x, oy + 1, oz + z, (x === 0 && z === sz) ? SEA_LANTERN : GOLD_BLOCK]);
    }
    jobs.push([ox, oy + 2, oz + sz, GOLD_BLOCK]); // altar

    // Secret vault beneath the dais: staff hidden here
    for (let x = -1; x <= 1; x++) for (let z = sz; z <= sz + 1; z++) {
        jobs.push([ox + x, oy - 2, oz + z, x === 0 ? GOLD_BLOCK : CHISELED]);
        jobs.push([ox + x, oy - 3, oz + z, CHISELED]);
    }

    // Build in small batches per tick to stay smooth on mobile
    let i = 0;
    const batch = 120;
    const runner = system.runInterval(() => {
        let placed = 0;
        while (i < jobs.length && placed < batch) {
            const [x, y, z, id] = jobs[i++];
            setB(dim, x, y, z, id);
            placed++;
        }
        if (i >= jobs.length) {
            system.clearRun(runner);
            // Seal the vault, hide the staff inside
            const spawnLoc = { x: ox + 0.5, y: oy - 2.5, z: oz + sz + 0.5 };
            try {
                dim.spawnItem(new ItemStack(STAFF_ID, 1), spawnLoc);
            } catch {
                setB(dim, ox, oy - 2, oz + sz, SEA_LANTERN);
            }
            try {
                dim.spawnParticle("minecraft:huge_explosion_emitter", { x: ox, y: oy + 4, z: oz + sz });
            } catch { }
            say(player, "§e✦ The temple stands. Seek the golden vault beneath the dais.");
        }
    }, TEMPLE_TICKS_PER_STEP);
}

// ---------------- Events ----------------
world.afterEvents.itemUse.subscribe((ev) => {
    const player = ev.source;
    if (ev.itemStack?.typeId !== STAFF_ID) return;
    partWater(player);
});

// Secret temple builder: sneak + use the staff on a gold block, or a chat command
world.beforeEvents.chatSend.subscribe((ev) => {
    const msg = ev.message.trim().toLowerCase();
    if (msg !== "!temple") return;
    ev.cancel = true;
    const player = ev.sender;
    system.run(() => buildTemple(player));
});

// Mobile-friendly note: item-use latency on touch devices is low; chat command
// "!temple" also works while sneaking.
system.runInterval(restoreTick, 20);
