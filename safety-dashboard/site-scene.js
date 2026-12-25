import {
    WebGLRenderer, Scene, OrthographicCamera, DirectionalLight, HemisphereLight,
    MeshLambertMaterial, BoxGeometry, CylinderGeometry, InstancedMesh, Matrix4, Color
} from './vendor/three.js';
import { DEPTH, ELEVATION, YAW } from './site-model.js';

// Positions use thousandths of the site plan. Heights and dimensions use scene units.
function buildPark(scene) {
    const blocks = [];
    const cylinders = [];
    const trees = [];
    function place(group, x, z, base, width, depth, height, color) {
        const matrix = new Matrix4().makeScale(width, height, depth);
        matrix.setPosition(x - 500, base + height / 2, (z - 500) * DEPTH / 1000);
        group.push({ matrix, color });
    }
    const box = (...args) => place(blocks, ...args);
    const drum = (x, z, base, width, height, color) => place(cylinders, x, z, base, width, width, height, color);
    const edge = 0x50c7ec;
    const road = 0x193043;
    const trim = 0x88bedd;
    const pad = 0x304e63;
    const steel = 0x54748e;
    const dark = 0x13263a;

    // Stepped foundation, illuminated perimeter and lane markings.
    box(500, 500, -32, 914, 662, 12, 0x0d2036);
    box(500, 500, -20, 912, 660, 2, edge);
    box(500, 500, -18, 910, 658, 14, 0x234764);
    box(500, 500, -4, 904, 652, 2, trim);
    box(500, 500, -2, 900, 648, 2, road);
    for (const z of [170, 480, 810]) {
        for (let x = 112; x < 890; x += 20) box(x, z, 0, 10, 1.5, 0.4, trim);
    }
    for (const x of [115, 345, 580, 885]) {
        for (let z = 185; z < 810; z += 25) box(x, z, 0, 1.5, 10, 0.5, trim);
    }
    for (const [x, width] of [[230, 190], [462, 193], [732, 263]]) {
        for (const z of [325, 645]) {
            box(x, z, 0, width, 202, 1.5, 0x67879b);
            box(x, z, 1.5, width - 4, 198, 0.7, pad);
        }
    }
    for (let i = 0; i < 43; i++) {
        const height = 12 + (i * 31 % 12);
        for (const z of [121, 872]) {
            if (i % 11 === 0) continue;
            place(trees, 85 + i * 20, z, 0, 14, 14, height, i % 3 ? 0x247579 : 0x33908d);
        }
        if (i % 2 === 0) box(86 + i * 20, 902, -14, 14, 1, 4, edge);
    }
    for (let z = 160; z < 865; z += 24) {
        for (const x of [75, 925]) place(trees, x, z, 0, 15, 15, 18, 0x277e7e);
    }

    function hall(x, z, width, depth, h, roof) {
        box(x + 6, z + 6, 2.2, width + 8, depth + 8, 0.5, dark);
        box(x, z, 2.7, width, depth, h, steel);
        for (let y = 10; y < h - 3; y += 13) {
            box(x, z, y, width + 1, depth + 1, 6, dark);
            for (let i = 8; i < width - 5; i += 14) {
                box(x - width / 2 + i, z + depth / 1.6, y + 1, 9, 2, 3, i % 3 ? edge : trim);
            }
            box(x + width / 2, z, y + 1, 2, depth - 9, 3, 0x3696bb);
        }
        box(x, z, h + 3, width + 4, depth + 4, 3, trim);
        box(x, z, h + 6, width, depth, 1, roof);
        for (let i = 6; i < width; i += 12) {
            box(x - width / 2 + i, z, h + 7, 1.5, depth - 3, 1.2, steel);
        }
        for (const offset of [-1, 1]) {
            box(x, z + offset * depth / 3.6, h + 8, width * 0.81, 7, 3, dark);
            box(x, z + offset * depth / 3.6, h + 11, width * 0.81, 5, 0.5, trim);
        }
        for (let i = 15; i < width - 8; i += 24) {
            box(x - width / 2 + i, z, h + 8, 15, 14, 4, pad);
            drum(x - width / 2 + i, z, h + 12, 10, 2, 0x9fbccc);
            drum(x - width / 2 + i, z, h + 14, 7, 1, dark);
        }
    }
    hall(246, 307, 123, 128, 48, 0x6c94b7);
    hall(182, 670, 57, 119, 35, 0x426b91);
    hall(285, 660, 54, 135, 43, 0x6994b3);
    hall(458, 265, 155, 56, 35, 0x3f90b4);
    hall(774, 284, 155, 96, 51, 0x557c9e);
    hall(783, 408, 141, 44, 30, 0x608bac);
    hall(414, 638, 48, 85, 30, 0x5186ac);
    hall(655, 670, 80, 108, 28, 0x5383a5);

    function tank(x, z, d, height) {
        drum(x, z, 2, d + 7, 4, dark);
        drum(x, z, 6, d, height, 0x89a5bc);
        for (const y of [9, height * 0.55, height + 3]) drum(x, z, y, d + 1.5, 2, 0x326384);
        drum(x, z, height + 6, d + 1, 2, trim);
        drum(x, z, height + 8, d - 5, 1, 0x63839d);
        drum(x, z, height + 9, d / 4, 3, 0xbad9eb);
        box(x, z + d / 3.2, 6, 3, d / 2, height + 5, 0x97bcd1);
    }
    for (const x of [404, 466, 528]) tank(x, 384, 48, 40);
    for (const x of [764, 830]) {
        for (const z of [583, 678]) tank(x, z, 53, 34);
    }
    for (const x of [483, 526, 633, 668]) {
        const z = x > 600 ? 285 : 651;
        const h = x > 600 ? 90 : 65;
        drum(x, z, 2, 24, 12, dark);
        drum(x, z, 14, 14, h, 0x93aec5);
        for (let y = h - 22; y < h + 14; y += 14) drum(x, z, y, 15, 6, 0xd78257);
        drum(x, z, h + 14, 11, 1, dark);
        for (let i = 0; i < 3; i++) box(x + i * 6 - 6, z + 42, 2, 4, 61, 12, trim);
    }
    for (const z of [433, 735]) {
        for (let x = 380; x < 697; x += 40) box(x, z, 2, 4, 14, 13, dark);
        for (let i = 0; i < 3; i++) box(535, z + i * 6 - 6, 15, 318, 3, 3, i === 0 ? 0xd0aa6b : trim);
    }

    const material = new MeshLambertMaterial();
    const batches = [];
    function batch(geometry, items) {
        const mesh = new InstancedMesh(geometry, material, items.length);
        items.forEach(({ matrix, color }, index) => {
            mesh.setMatrixAt(index, matrix);
            mesh.setColorAt(index, new Color(color));
        });
        scene.add(mesh);
        batches.push(mesh);
    }
    batch(new BoxGeometry(), blocks);
    batch(new CylinderGeometry(0.5, 0.5, 1, 20), cylinders);
    batch(new CylinderGeometry(0.08, 0.5, 1, 6), trees);
    return () => {
        for (const mesh of batches) {
            mesh.geometry.dispose();
            mesh.dispose();
        }
        material.dispose();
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
    const sun = new DirectionalLight(0xddecff, 2.4);
    sun.position.set(-4, 7, 3);
    scene.add(new HemisphereLight(0xd8f1ff, 0x668db8, 1.55), sun);
    const release = buildPark(scene);
    return {
        render({ width, height, cx, cy, scale, yaw = YAW, elevation = ELEVATION }) {
            if (canvas.clientWidth !== width || canvas.clientHeight !== height || !canvas.dataset.sized) {
                renderer.setSize(width, height);
                canvas.dataset.sized = 'true';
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
            release();
            renderer.dispose();
        }
    };
}
