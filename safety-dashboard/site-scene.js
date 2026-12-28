import {
    WebGLRenderer, Scene, OrthographicCamera, DirectionalLight, HemisphereLight,
    MeshLambertMaterial, BoxGeometry, CylinderGeometry, InstancedMesh, Matrix4,
    Color, Shape, ShapeGeometry, ExtrudeGeometry, Mesh, CanvasTexture, SRGBColorSpace
} from './vendor/three.js';
import {
    BUILDINGS, DEPTH, ELEVATION, LAWNS, NORTH_ROAD, PIPE_RACKS, PLAN_HEIGHT,
    PLAN_UNIT, PLAN_WIDTH, RACK_HEIGHT, SITE_POLYGON, SOUTH_ROAD, YAW
} from './site-model.js';

// Rebuilt from the uploaded 2690×1558 site plan. A locally drawn ground layer
// avoids baked-in text and file:// image texture restrictions in the offline build.
const toX = x => (x - PLAN_WIDTH / 2) * PLAN_UNIT;
const toZ = y => (y - PLAN_HEIGHT / 2) * PLAN_UNIT;
const pixels = ([u, v]) => [u * PLAN_WIDTH, v * PLAN_HEIGHT];

function groundTexture() {
    const surface = document.createElement('canvas');
    surface.width = PLAN_WIDTH;
    surface.height = PLAN_HEIGHT;
    const ctx = surface.getContext('2d');
    const trace = (points) => {
        ctx.beginPath();
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    };
    const stroke = (width, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
    };
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#506676';
    ctx.fillRect(0, 0, PLAN_WIDTH, PLAN_HEIGHT);
    for (const area of LAWNS) {
        trace(area.map(pixels));
        ctx.closePath();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#42785c';
        ctx.fillRect(0, 0, PLAN_WIDTH, PLAN_HEIGHT);
        ctx.fillStyle = 'rgba(168,210,144,.08)';
        for (let x = 0; x < PLAN_WIDTH; x += 116) ctx.fillRect(x, 0, 58, PLAN_HEIGHT);
        ctx.restore();
        stroke(8, '#2b5f4c');
    }
    // Perimeter, entrances, connecting streets and service yards.
    const roads = [
        NORTH_ROAD, SOUTH_ROAD,
        [[541, 1025], [541, 30], [1262, 31], [2255, 38], [2335, 334], [2409, 597], [2567, 595], [2618, 854], [2643, 1510], [2179, 1510]],
        [[541, 320], [541, 1025], SOUTH_ROAD[2]], [[752, 31], [752, 1025]],
        [[1262, 31], [1262, 324]], [[1262, 167], [1545, 167], [1545, 31]], [[1545, 167], [1545, 325]],
        [[1700, 31], [1700, 326]], [[1896, 36], [1896, 327], [2335, 334]],
        [[2109, 37], [2109, 329]], [[1896, 181], [2109, 182]],
        [[1895, 711], [1894, 1029]], [[752, 847], [1344, 848]],
        [[1569, 849], [1895, 851], [2618, 854]], [[2455, 596], [2455, 1511]],
        [[2127, 851], [2127, 1513], [1894, 1513], [1739, 1513]],
        [[752, 1558], [752, 1511], [1221, 1513]], [[1894, 1513], [1894, 1558]],
        [[983, 848], [969, 1512]], [[1222, 848], [1221, 1558]], [[1569, 849], [1569, 1558]],
        [[1764, 1029], [1764, 1396], [1894, 1396]], [[1221, 1155], [1764, 1155]],
        [[1221, 1273], [1569, 1273]], [[1221, 1420], [1569, 1420]],
        [[969, 1201], [1221, 1201]], [[969, 1312], [1221, 1312]],
        [[1894, 1215], [2055, 1215], [2055, 964], [1894, 964]],
        [[2179, 1510], [2179, 1195], [2637, 1195]], [[2455, 1044], [2628, 1044]],
        [[90, 327], [232, 289], [477, 287], [477, 34], [109, 31], [109, 287], [232, 289]],
        [[234, 33], [234, 289]], [[355, 34], [355, 288]], [[141, 623], [260, 623]],
        [[189, 842], [252, 835], [252, 695], [465, 695], [465, 1370], [373, 1370], [252, 835]],
        [[320, 1114], [465, 1114]], [[350, 1230], [465, 1230]]
    ];
    for (const [width, color] of [[29, '#a0b5ba'], [25, '#243746'], [1.8, '#dcc894']]) {
        if (width < 2) ctx.setLineDash([13, 12]);
        for (const road of roads) {
            trace(road);
            stroke(width, color);
        }
    }
    ctx.setLineDash([]);
    ctx.fillStyle = '#c0d3d4';
    for (const [x, y] of [[541, 320], [752, 321], [1262, 324], [1896, 327], [752, 847],
        [752, 1025], [1222, 848], [1222, 1028], [1895, 851], [1894, 1029], [2455, 854]]) {
        for (let i = -10; i <= 10; i += 5) {
            ctx.fillRect(x + i, y + 28, 3, 13);
            ctx.fillRect(x + 28, y + i, 13, 3);
        }
    }
    // Firewater ponds, stormwater basins and office parking.
    for (const [x, y, w, d, color] of [[439, 1400, 67, 116, '#407e9b'], [2473, 1397, 86, 90, '#42849a'],
        [2565, 1221, 56, 53, '#5e9c92'], [2565, 1290, 56, 177, '#c6a452']]) {
        ctx.fillStyle = '#b5ced1';
        ctx.fillRect(x - 4, y - 4, w + 8, d + 8);
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, d);
    }
    ctx.fillStyle = '#bdcbd1';
    for (let i = 0; i < 16; i++) ctx.fillRect(276, 803 + 13 * i, 68, 3);
    trace(SITE_POLYGON.map(pixels));
    ctx.closePath();
    stroke(32, '#265c50');
    stroke(6, '#7ad2dc');
    const texture = new CanvasTexture(surface);
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

function buildGround(scene) {
    const outline = new Shape();
    SITE_POLYGON.forEach(([u, v], i) => {
        const x = (u - 0.5) * 1000, z = (v - 0.5) * DEPTH;
        if (i) outline.lineTo(x, -z);
        else outline.moveTo(x, -z);
    });
    outline.closePath();
    const base = new ExtrudeGeometry(outline, { depth: 12, bevelEnabled: false });
    base.rotateX(-Math.PI / 2);
    const slab = new Mesh(base, new MeshLambertMaterial({ color: 0x29617a }));
    slab.position.y = -12.2;
    const surface = new ShapeGeometry(outline);
    const { position, uv } = surface.attributes;
    for (let i = 0; i < position.count; i++) {
        uv.setXY(i, 0.5 + position.getX(i) / 1000, 0.5 + position.getY(i) / DEPTH);
    }
    surface.rotateX(-Math.PI / 2);
    const map = groundTexture();
    const ground = new Mesh(surface, new MeshLambertMaterial({ map }));
    ground.receiveShadow = true;
    scene.add(slab, ground);
    return () => {
        map.dispose();
        for (const mesh of [ground, slab]) {
            mesh.geometry.dispose();
            mesh.material.dispose();
        }
    };
}

function buildPark(scene) {
    const releaseGround = buildGround(scene);
    const blocks = [], drums = [], trees = [];
    // All horizontal positions and spans use source pixels. Y is model height.
    function put(group, x, y, base, width, depth, h, color, angle = 0) {
        const matrix = new Matrix4().makeRotationY(-angle);
        matrix.scale({ x: width * PLAN_UNIT, y: h, z: depth * PLAN_UNIT });
        matrix.setPosition(toX(x), base + h / 2, toZ(y));
        group.push({ matrix, color });
    }
    const box = (...args) => put(blocks, ...args);
    const drum = (x, y, base, diameter, h, color) => put(drums, x, y, base, diameter, diameter, h, color);
    const steel = 0x91a9ba, dark = 0x244359, silver = 0xcad9df, gold = 0xedbb67;

    for (const [u0, v0, u1, v1, h, color, style, name] of BUILDINGS) {
        const x = (u0 + u1) * PLAN_WIDTH / 2, y = (v0 + v1) * PLAN_HEIGHT / 2;
        const w = (u1 - u0) * PLAN_WIDTH, d = (v1 - v0) * PLAN_HEIGHT;
        box(x, y, 0, w + 5, d + 5, 1, dark);
        box(x, y, 1, w, d, h - 2, steel);
        for (let level = 5; level < h - 2; level += 7) {
            box(x, y, level, w + 1, d + 1, 1.9, dark);
        }
        box(x, y, h - 1, w + 3, d + 3, 0.8, silver);
        box(x, y, h - 0.2, w, d, 0.6, color);
        if (style === 'process') {
            // Low process decks carry skids, access aisles and exposed vessels.
            if (name === '循环水站') continue;
            for (let dx = -w / 2 + 15; dx < w / 2 - 9; dx += 36) {
                box(x + dx, y, h + 0.4, 18, d * 0.78, 2, dark);
                for (let dy = -d / 2 + 18; dy < d / 2 - 6; dy += 32) {
                    drum(x + dx, y + dy, h + 2.4, 13, 3.5, silver);
                }
            }
            box(x, y, h + 6, w * 0.95, 3, 1, steel);
        } else if (style === 'flat') {
            box(x, y, h + 0.4, w - 6, d - 6, 0.5, 0x647f91);
            box(x - w / 4, y + d / 5, h + 0.9, Math.min(28, w / 3), 14, 1.8, silver);
        } else {
            const wide = w > d;
            const length = wide ? w : d;
            for (let n = -length / 2 + 10; n < length / 2; n += 16) {
                box(x + (wide ? n : 0), y + (wide ? 0 : n), h + 0.4,
                    wide ? 1.8 : w - 3, wide ? d - 3 : 1.8, 0.45, 0x95bacc);
            }
            if (style === 'hall') {
                for (const side of [-1, 1]) {
                    box(x + (wide ? 0 : side * w / 4), y + (wide ? side * d / 4 : 0), h + 0.85,
                        wide ? w * 0.81 : 6, wide ? 6 : d * 0.81, 0.8, 0xb2d7e2);
                }
            }
        }
    }
    // Rooftop ducts and processing bays on the synthesis hall.
    for (const x of [815, 873, 909, 948, 985]) box(x, 166, 34, 15, 207, 4, silver);
    for (const y of [83, 127, 178, 232, 256]) {
        box(899, y, 38, 165, 6, 2, 0xacc5d7);
        box(1145, y, 34, 121, 9, 3, silver);
        box(1205, y + 10, 34, 9, 29, 3, silver);
    }
    function tank(x, y, size, h) {
        drum(x, y, 0, size + 4, 1.5, dark);
        drum(x, y, 1.5, size, h - 1.5, 0xa8bfce);
        drum(x, y, h * 0.68, size + 1, 1, 0x427596);
        drum(x, y, h, size + 1, 0.8, silver);
        drum(x, y, h + 0.8, size * 0.36, 0.7, 0x7897ab);
    }
    for (const [x, y, nx, ny, stepX, stepY, size, h] of [
        [1440, 72, 4, 3, 24, 23, 19, 17], [1356, 204, 6, 1, 24, 0, 20, 14],
        [1737, 175, 1, 4, 0, 30, 25, 17], [1730, 94, 2, 5, 16, 14, 11, 13],
        [2178, 247, 1, 1, 0, 0, 51, 20], [2401, 694, 1, 1, 0, 0, 60, 12],
        [1703, 918, 1, 4, 0, 19, 15, 13], [1645, 1084, 5, 2, 19, 34, 16, 12],
        [2532, 940, 2, 2, 34, 34, 29, 19], [2496, 1147, 1, 1, 0, 0, 30, 14],
        [2241, 1280, 1, 5, 0, 22, 18, 14], [2422, 1280, 1, 9, 0, 15, 12, 16]
    ]) {
        for (let i = 0; i < nx; i++) {
            for (let j = 0; j < ny; j++) tank(x + i * stepX, y + j * stepY, size, h);
        }
    }
    // Cooling fans, air separation columns and the treatment stack.
    for (const [y, count] of [[890, 4], [952, 6]]) {
        for (let i = 0; i < count; i++) {
            const x = 1270 + 32 * i;
            drum(x, y, 9, 28, 6, steel);
            drum(x, y, 15, 23, 0.6, dark);
            for (const a of [0.4, 2]) box(x, y, 15.6, 20, 3, 0.5, silver, a);
        }
    }
    for (const [x, y, h] of [[680, 774, 57], [680, 818, 51], [680, 868, 40], [2523, 706, 54]]) {
        tank(x, y, 22, h);
        for (let level = 10; level < h - 2; level += 10) drum(x, y, level, 25, 1.4, gold);
    }
    // Gantries carry two pipes. The elevated patrol uses the same
    // centre line and top elevation, including at elbows and when the camera tilts.
    for (const rack of PIPE_RACKS) {
        for (let i = 1; i < rack.length; i++) {
            const [x0, y0] = rack[i - 1], [x1, y1] = rack[i];
            const angle = Math.atan2(y1 - y0, x1 - x0);
            const length = Math.hypot(x1 - x0, y1 - y0);
            const count = Math.ceil(length / 80);
            for (let k = 0; k < count; k++) {
                const x = x0 + (x1 - x0) * k / count, y = y0 + (y1 - y0) * k / count;
                box(x, y, 0, 4, 5, RACK_HEIGHT - 2, dark, angle);
                box(x, y, RACK_HEIGHT - 2, 5, 18, 1, gold, angle);
            }
            for (const offset of [-4, 4]) {
                box((x0 + x1) / 2 - offset * Math.sin(angle), (y0 + y1) / 2 + offset * Math.cos(angle),
                    RACK_HEIGHT - 1, length + 6, 4, 1, silver, angle);
            }
        }
    }
    for (const [x0, y0, x1, y1] of [[42, 13, 2236, 14], [68, 69, 181, 559], [783, 348, 1861, 354],
        [779, 819, 1538, 820], [778, 376, 778, 798], [1870, 377, 1869, 671], [1920, 361, 2304, 361],
        [2156, 910, 2156, 1493], [215, 690, 229, 785], [635, 378, 718, 378], [473, 546, 236, 546]]) {
        const count = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 20);
        for (let i = 0; i <= count; i++) {
            put(trees, x0 + (x1 - x0) * i / count, y0 + (y1 - y0) * i / count,
                0, 15, 15, 5 + i % 4, [0x489875, 0x39795c, 0x5e9961][i % 3]);
        }
    }

    const material = new MeshLambertMaterial();
    const batches = [];
    function batch(geometry, items) {
        if (!items.length) return;
        const mesh = new InstancedMesh(geometry, material, items.length);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        items.forEach(({ matrix, color }, index) => {
            mesh.setMatrixAt(index, matrix);
            mesh.setColorAt(index, new Color(color));
        });
        scene.add(mesh);
        batches.push(mesh);
    }
    batch(new BoxGeometry(), blocks);
    batch(new CylinderGeometry(0.5, 0.5, 1, 20), drums);
    batch(new CylinderGeometry(0.08, 0.5, 1, 6), trees);
    return () => {
        for (const mesh of batches) {
            mesh.geometry.dispose();
            mesh.dispose();
        }
        material.dispose();
        releaseGround();
    };
}

export function createPark(canvas, context) {
    const renderer = new WebGLRenderer({ canvas, context });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 4200);
    function setCamera(yaw, elevation) {
        const horizontal = Math.cos(elevation) * 1400;
        camera.position.set(Math.sin(yaw) * horizontal, Math.sin(elevation) * 1400, Math.cos(yaw) * horizontal);
        camera.lookAt(0, 0, 0);
    }
    setCamera(YAW, ELEVATION);
    const scene = new Scene();
    const sun = new DirectionalLight(0xfff4dc, 2.35);
    sun.position.set(-490, 830, 380);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -600, right: 600, top: 550, bottom: -550, far: 1800 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.45;
    renderer.shadowMap.enabled = true;
    // Only the camera moves. Reuse the same light-space depth map for orbiting.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    const refreshShadow = () => { renderer.shadowMap.needsUpdate = true; };
    canvas.addEventListener('webglcontextrestored', refreshShadow);
    scene.add(new HemisphereLight(0xd8eeff, 0x7791af, 1.75), sun);
    const release = buildPark(scene);
    return {
        render({ width, height, cx, cy, scale, yaw = YAW, elevation = ELEVATION }) {
            if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) || canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
                renderer.setSize(width, height);
            }
            setCamera(yaw, elevation);
            camera.left = -cx / scale;
            camera.right = (width - cx) / scale;
            camera.top = cy / scale;
            camera.bottom = (cy - height) / scale;
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
        },
        dispose() {
            canvas.removeEventListener('webglcontextrestored', refreshShadow);
            release();
            sun.shadow.dispose();
            renderer.dispose();
        }
    };
}
