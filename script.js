// noinspection JSUnresolvedReference, JSCheckFunctionSignatures, JSUnusedGlobalSymbols
/* global Hands, Camera, drawConnectors, drawLandmarks, HAND_CONNECTIONS */
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

/* ============================================================
   1. TECHNIQUE METADATA
   ============================================================ */
const TECHNIQUES = {
    GOJO_VOID:     { name: "Infinite Void",             glow: "#00ffff", bloom: 1.0 },
    GOJO_RED:      { name: "Reversal: Red",               glow: "#ff3333", bloom: 1.2 },
    GOJO_BLUE:     { name: "Lapse: Blue",                  glow: "#3399ff", bloom: 1.1 },
    SUKUNA:        { name: "Malevolent Shrine",            glow: "#ff0000", bloom: 1.2 },
    HAKARI:        { name: "Idle Death Gamble",            glow: "#ffaa00", bloom: 1.1 },
    YUTA:          { name: "Authentic Mutual Love",        glow: "#ff9ecb", bloom: 0.9 },
    HOLLOW_PURPLE: { name: "Hollow Purple",                 glow: "#bb00ff", bloom: 1.8 },
    MAHORAGA:      { name: "Mahoraga",                     glow: "#e5e7eb", bloom: 1.2 },
};

/* ============================================================
   2. DOM REFERENCES
   ============================================================ */
const video = document.getElementById("webcam");
const overlay = document.getElementById("overlay");
const overlayCtx = overlay.getContext("2d");
const nameEl = document.getElementById("technique-name");
const particleCanvas = document.getElementById("particle-canvas");

/* ============================================================
   3. THREE.JS SCENE + BLOOM
   ============================================================ */
const rightPanel = document.getElementById("right-panel");
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, rightPanel.clientWidth / rightPanel.clientHeight, 0.1, 1000);
camera.position.z = 55;

const renderer = new THREE.WebGLRenderer({ canvas: particleCanvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(rightPanel.clientWidth, rightPanel.clientHeight), 0.8, 0.3, 0.9);
composer.addPass(bloomPass);

function resizeParticleCanvas() {
    const w = rightPanel.clientWidth, h = rightPanel.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
}
window.addEventListener("resize", resizeParticleCanvas);
resizeParticleCanvas();

const COUNT = 4500;
const geometry = new THREE.BufferGeometry();
const positions = new Float32Array(COUNT * 3);
const colors = new Float32Array(COUNT * 3);
const sizes = new Float32Array(COUNT);
const targetPositions = new Float32Array(COUNT * 3);
const targetColors = new Float32Array(COUNT * 3);
const targetSizes = new Float32Array(COUNT);
geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

const particles = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: 0.3, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
}));
scene.add(particles);

/* ============================================================
   4. PARTICLE SHAPE GENERATORS — each technique gets a shape
      that actually resembles what it looks like in the anime,
      not just a recolored sphere.
   ============================================================ */

function getNeutral(i) {
    if (i < COUNT * 0.05) {
        const r = 15 + Math.random() * 20, t = Math.random() * 6.28, ph = Math.random() * 3.14;
        return { x: r * Math.sin(ph) * Math.cos(t), y: r * Math.sin(ph) * Math.sin(t), z: r * Math.cos(ph), r: 0.15, g: 0.15, b: 0.25, s: 0.4 };
    }
    return { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, s: 0 };
}

// Reversal: Red — dense white-hot core exploding outward into a 3-armed red spiral
function getRed(i) {
    if (i < COUNT * 0.1) {
        const r = Math.random() * 9, theta = Math.random() * 6.28, phi = Math.acos(2 * Math.random() - 1);
        return { x: r * Math.sin(phi) * Math.cos(theta), y: r * Math.sin(phi) * Math.sin(theta), z: r * Math.cos(phi), r: 3, g: 0.1, b: 0.1, s: 2.5 };
    }
    const armCount = 3, t = i / COUNT;
    const angle = t * 15 + (i % armCount) * (Math.PI * 2 / armCount);
    const radius = 2 + t * 40;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), z: (Math.random() - 0.5) * (10 * t), r: 0.8, g: 0, b: 0, s: 1.0 };
}

// Lapse: Blue — the inverse of Red: a tightly wound, contracting spiral pulling into a cyan core
function getBlue(i) {
    if (i < COUNT * 0.12) {
        const r = Math.random() * 5, theta = Math.random() * 6.28, phi = Math.acos(2 * Math.random() - 1);
        return { x: r * Math.sin(phi) * Math.cos(theta), y: r * Math.sin(phi) * Math.sin(theta), z: r * Math.cos(phi), r: 0.2, g: 0.7, b: 1.0, s: 2.5 };
    }
    const armCount = 3, t = i / COUNT;
    const angle = t * 26 + (i % armCount) * (Math.PI * 2 / armCount); // tighter spiral than Red = "pulling in"
    const radius = 2 + (1 - t) * 38;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), z: (Math.random() - 0.5) * (10 * (1 - t)), r: 0.05, g: 0.35, b: 0.9, s: 1.0 };
}

// Infinite Void — bright event-horizon ring + a deep cosmic outer shell
function getVoid(i) {
    if (i < COUNT * 0.15) {
        const angle = Math.random() * Math.PI * 2;
        return { x: 26 * Math.cos(angle), y: 26 * Math.sin(angle), z: (Math.random() - 0.5), r: 1, g: 1, b: 1, s: 2.5 };
    }
    const radius = 30 + Math.random() * 90, theta = Math.random() * Math.PI * 2, phi = Math.acos(2 * Math.random() - 1);
    return { x: radius * Math.sin(phi) * Math.cos(theta), y: radius * Math.sin(phi) * Math.sin(theta), z: radius * Math.cos(phi), r: 0.1, g: 0.6, b: 1.0, s: 0.7 };
}

// Malevolent Shrine — ground plane + pillar shapes + a curved dome overhead, dark crimson
function getShrine(i) {
    const total = COUNT;
    if (i < total * 0.3) return { x: (Math.random() - 0.5) * 80, y: -15, z: (Math.random() - 0.5) * 80, r: 0.4, g: 0, b: 0, s: 0.8 };
    if (i < total * 0.4) {
        const px = ((i % 4) < 2 ? 1 : -1) * 12, pz = ((i % 4) % 2 === 0 ? 1 : -1) * 8;
        return { x: px + (Math.random() - 0.5) * 2, y: -15 + Math.random() * 30, z: pz + (Math.random() - 0.5) * 2, r: 0.2, g: 0.2, b: 0.2, s: 0.6 };
    }
    if (i < total * 0.6) {
        const t = Math.random() * Math.PI * 2, rad = Math.random() * 30;
        const curve = Math.pow(rad / 30, 2) * 10;
        return { x: rad * Math.cos(t), y: 15 - curve + Math.random() * 2, z: rad * Math.sin(t) * 0.6, r: 0.6, g: 0, b: 0, s: 0.6 };
    }
    return { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, s: 0 };
}

// Idle Death Gamble — a receding hallway of glowing gold rings + a roulette-like disc at its center
function getHakari(i) {
    const total = COUNT;
    if (i < total * 0.4) {
        const ringIdx = i % 12;
        const z = -ringIdx * 8;
        const t = (i / total) * Math.PI * 2 * 6;
        const rad = 18;
        return { x: rad * Math.cos(t), y: rad * Math.sin(t) * 0.6, z: z, r: 1, g: 0.7, b: 0.1, s: 0.8 };
    }
    if (i < total * 0.7) {
        const t = Math.random() * Math.PI * 2, rad = Math.random() * 15;
        return { x: rad * Math.cos(t), y: -5, z: rad * Math.sin(t), r: 1, g: 0.85, b: 0.3, s: 1.2 };
    }
    return { x: (Math.random() - 0.5) * 90, y: (Math.random() - 0.5) * 90, z: (Math.random() - 0.5) * 90, r: 0.6, g: 0.4, b: 0.05, s: 0.5 };
}

// Authentic Mutual Love — a blossoming sakura-petal rose curve, plus soft falling petals
function getYuta(i) {
    const total = COUNT;
    if (i < total * 0.5) {
        const t = (i / total) * Math.PI * 2 * 8, k = 5;
        const rad = 20 * Math.abs(Math.cos(k * t));
        return { x: rad * Math.cos(t), y: rad * Math.sin(t), z: (Math.random() - 0.5) * 10, r: 1, g: 0.7, b: 0.85, s: 1.0 };
    }
    return { x: (Math.random() - 0.5) * 80, y: Math.random() * 60 - 10, z: (Math.random() - 0.5) * 80, r: 1, g: 0.85, b: 0.92, s: 0.6 };
}

// Hollow Purple — a chaotic singularity blending Red's repulsion + Blue's attraction into violet
function getPurple(_i) {
    if (Math.random() > 0.8) {
        return { x: (Math.random() - 0.5) * 100, y: (Math.random() - 0.5) * 100, z: (Math.random() - 0.5) * 100, r: 0.5, g: 0.5, b: 0.7, s: 0.8 };
    }
    const r = 20, theta = Math.random() * Math.PI * 2, phi = Math.acos(2 * Math.random() - 1);
    return { x: r * Math.sin(phi) * Math.cos(theta), y: r * Math.sin(phi) * Math.sin(theta), z: r * Math.cos(phi), r: 0.6, g: 0.5, b: 1.0, s: 2.5 };
}

// Mahoraga's Wheel — an 8-spoked ring with ball/handle clusters at each rim point, bone-white
function getMahoraga(i) {
    const total = COUNT, spokeCount = 8, wheelRadius = 20;

    if (i < total * 0.5) {
        // the rim of the wheel
        const t = Math.random() * Math.PI * 2;
        const rad = wheelRadius + (Math.random() - 0.5) * 2;
        return { x: rad * Math.cos(t), y: rad * Math.sin(t), z: (Math.random() - 0.5) * 2, r: 0.85, g: 0.85, b: 0.8, s: 1.0 };
    }
    if (i < total * 0.85) {
        // 8 spokes radiating from the hub to the rim
        const spokeIdx = i % spokeCount;
        const angle = (spokeIdx / spokeCount) * Math.PI * 2;
        const t = Math.random();
        const rad = t * wheelRadius;
        return { x: rad * Math.cos(angle), y: rad * Math.sin(angle), z: (Math.random() - 0.5) * 1.5, r: 0.7, g: 0.7, b: 0.75, s: 0.8 };
    }
    // handle/ball clusters at each of the 8 rim points
    const spokeIdx = i % spokeCount;
    const angle = (spokeIdx / spokeCount) * Math.PI * 2;
    const jitterR = Math.random() * 2.5, jt = Math.random() * Math.PI * 2;
    const baseX = wheelRadius * Math.cos(angle), baseY = wheelRadius * Math.sin(angle);
    return { x: baseX + jitterR * Math.cos(jt), y: baseY + jitterR * Math.sin(jt), z: (Math.random() - 0.5) * 3, r: 1, g: 1, b: 0.95, s: 1.5 };
}

const GENERATORS = {
    GOJO_VOID: getVoid, GOJO_RED: getRed, GOJO_BLUE: getBlue,
    SUKUNA: getShrine, HAKARI: getHakari, YUTA: getYuta, HOLLOW_PURPLE: getPurple,
    MAHORAGA: getMahoraga
};

/* ============================================================
   5. STATE — switching techniques instantly, no hold delay
   ============================================================ */
let currentTech = null;

function updateState(techniqueKey) {
    if (currentTech === techniqueKey) return; // already showing this one
    currentTech = techniqueKey;

    const t = TECHNIQUES[techniqueKey];
    nameEl.textContent = t ? t.name : "\u2014";
    bloomPass.strength = t ? t.bloom : 1.0;

    const gen = techniqueKey ? GENERATORS[techniqueKey] : getNeutral;
    for (let i = 0; i < COUNT; i++) {
        const p = gen(i);
        targetPositions[i * 3] = p.x;
        targetPositions[i * 3 + 1] = p.y;
        targetPositions[i * 3 + 2] = p.z;
        targetColors[i * 3] = p.r;
        targetColors[i * 3 + 1] = p.g;
        targetColors[i * 3 + 2] = p.b;
        targetSizes[i] = p.s;
    }
}

/* ============================================================
   6. HAND ANALYSIS + CLASSIFICATION (still ours — layered on
      top of the classic MediaPipe Hands landmark output)
   ============================================================ */
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
const isUp = (lm, tip, pip) => lm[tip].y < lm[pip].y; // classic MediaPipe-Hands-style extension check

function analyzeHand(lm) {
    const wrist = lm[0];
    const scale = dist(lm[0], lm[9]);
    const iUp = isUp(lm, 8, 6), mUp = isUp(lm, 12, 10), rUp = isUp(lm, 16, 14), pUp = isUp(lm, 20, 18);
    const thumbDist = dist(lm[4], lm[17]) / scale;
    const thumbExt = thumbDist > 0.85;
    const pinchDist = dist(lm[4], lm[8]) / scale;
    return { lm, wrist, scale, iUp, mUp, rUp, pUp, thumbExt, pinchDist };
}

function classify(hands) {
    if (hands.length === 1) {
        const h = hands[0];
        const { iUp, mUp, rUp, pUp, thumbExt, pinchDist } = h;

        // Hollow Purple: OK-sign — thumb+index pinched, other three up
        if (pinchDist < 0.35 && mUp && rUp && pUp) return "HOLLOW_PURPLE";

        // Infinite Void: index+middle up AND actually crossed, ring+pinky down
        if (iUp && mUp && !rUp && !pUp) {
            const mcpOrder = h.lm[5].x - h.lm[9].x;
            const tipOrder = h.lm[8].x - h.lm[12].x;
            if ((mcpOrder > 0) !== (tipOrder > 0)) return "GOJO_VOID";
        }

        // Reversal Red: index only, thumb tucked
        if (!thumbExt && iUp && !mUp && !rUp && !pUp) return "GOJO_RED";

        // Lapse Blue: closed fist, thumb tucked
        if (!iUp && !mUp && !rUp && !pUp && !thumbExt) return "GOJO_BLUE";

        // Authentic Mutual Love: all four fingers up and spread wide
        if (iUp && mUp && rUp && pUp) {
            const spread = dist(h.lm[8], h.lm[20]) / h.scale;
            if (spread > 1.3) return "YUTA";
        }
        return null;
    }

    if (hands.length === 2) {
        const [A, B] = hands;
        const avgScale = (A.scale + B.scale) / 2;
        const isPinchHand = h => h.pinchDist < 0.35 && h.mUp && h.rUp && h.pUp;
        const isFistHand = h => !h.iUp && !h.mUp && !h.rUp && !h.pUp && !h.thumbExt;

        // Malevolent Shrine: the real sign — middle+ring extended and touching between the two
        // hands, index curled inward, pinky curled in tight, thumb resting flat (not splayed out).
        const isShrineHand = h => !h.thumbExt && !h.iUp && h.mUp && h.rUp && !h.pUp;
        if (isShrineHand(A) && isShrineHand(B)) {
            const midTipDist = dist(A.lm[12], B.lm[12]) / avgScale;
            const ringTipDist = dist(A.lm[16], B.lm[16]) / avgScale;
            const contact = (midTipDist + ringTipDist) / 2;
            if (contact < 0.7) return "SUKUNA";
        }

        // Idle Death Gamble: both hands pinched/OK, with a visible gap between them
        if (isPinchHand(A) && isPinchHand(B)) return "HAKARI";

        // Mahoraga: two fists, held apart (like gripping a wheel)
        if (isFistHand(A) && isFistHand(B)) return "MAHORAGA";

        return null;
    }
    return null;
}

/* ============================================================
   7. CLASSIC MEDIAPIPE HANDS SETUP (Hands / Camera / drawing_utils
      are loaded as global scripts in index.html)
   ============================================================ */
const hands = new Hands({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}` });
hands.setOptions({ maxNumHands: 2, modelComplexity: 1, minDetectionConfidence: 0.6, minTrackingConfidence: 0.5 });

let lastDetected = null;
let lastDetectedTime = 0;

hands.onResults((results) => {
    overlayCtx.clearRect(0, 0, overlay.width, overlay.height);

    let detected = null;
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const hands2D = [];
        results.multiHandLandmarks.forEach((lm) => {
            drawConnectors(overlayCtx, lm, HAND_CONNECTIONS, { color: "#ffffff", lineWidth: 1.5 });
            drawLandmarks(overlayCtx, lm, { color: "#ffffff", lineWidth: 1, radius: 2 });
            hands2D.push(analyzeHand(lm));
        });
        detected = classify(hands2D);
    }

    const now = performance.now();
    if (detected) {
        lastDetected = detected;
        lastDetectedTime = now;
    } else if (lastDetected === "SUKUNA" && now - lastDetectedTime < 600) {
        // Palms pressed together often briefly drop to 1 tracked hand — hold Shrine through that flicker.
        detected = "SUKUNA";
    }

    updateState(detected);
});

navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
    video.srcObject = stream;
    video.onloadedmetadata = () => {
        overlay.width = video.videoWidth;
        overlay.height = video.videoHeight;
    };
    const cameraUtils = new Camera(video, {
        onFrame: async () => { await hands.send({ image: video }); },
        width: 640, height: 480
    });
    cameraUtils.start();
}).catch((err) => {
    console.error("Camera access failed:", err);
    nameEl.textContent = "Camera error — check console (F12)";
});

/* ============================================================
   8. RENDER LOOP — particles ease toward their target shape
      every frame, and continuously rotate 360°
   ============================================================ */
function animate() {
    requestAnimationFrame(animate);

    for (let i = 0; i < COUNT * 3; i++) {
        positions[i] += (targetPositions[i] - positions[i]) * 0.08;
        colors[i] += (targetColors[i] - colors[i]) * 0.08;
    }
    for (let i = 0; i < COUNT; i++) sizes[i] += (targetSizes[i] - sizes[i]) * 0.08;

    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
    geometry.attributes.size.needsUpdate = true;

    particles.rotation.y += 0.004; // always rotating, every technique

    composer.render();
}
animate();