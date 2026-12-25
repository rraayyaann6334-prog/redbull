import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'node:fs';
import path from 'node:path';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
  };
}

const OUT_DIR = path.resolve(process.cwd(), 'public/models');
fs.mkdirSync(OUT_DIR, { recursive: true });

function stitchSeamNormals(geo) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return;
  const rowMap = new Map();
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    if (u < 0.002 || u > 0.998) {
      const yKey = Math.round(pos.getY(i) * 10000);
      if (!rowMap.has(yKey)) rowMap.set(yKey, []);
      rowMap.get(yKey).push(i);
    }
  }
  const avg = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  for (const idxs of rowMap.values()) {
    if (idxs.length < 2) continue;
    avg.set(0, 0, 0);
    for (const idx of idxs) {
      tmp.fromBufferAttribute(norm, idx);
      avg.add(tmp);
    }
    if (avg.lengthSq() > 0) avg.normalize();
    for (const idx of idxs) {
      norm.setXYZ(idx, avg.x, avg.y, avg.z);
    }
  }
  norm.needsUpdate = true;
}

function buildBeverageCanScene({ bodyRadius, totalHeight, name }) {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  root.name = name;

  const halfH = totalHeight / 2;
  const chimeStartY = -halfH + 0.022;
  const bodyBottomY = -halfH + totalHeight * 0.068;
  const bodyTopY = -halfH + totalHeight * 0.875;
  const neckTopY = halfH - 0.034;
  const rimPeakY = halfH;
  const lidY = halfH - 0.031;
  const neckRadius = bodyRadius * 0.855;

  // 1. Continuous Printed Aluminum Shell (CanBody)
  // Covers lower chime taper -> cylinder wall -> curved neck shoulder up to rolled top lip,
  // matching real Red Bull cans where the bull & edition art sweep across the upper shoulder!
  const shellPts = [
    new THREE.Vector2(bodyRadius * 0.855, chimeStartY),
    new THREE.Vector2(bodyRadius * 0.94, chimeStartY + (bodyBottomY - chimeStartY) * 0.45),
    new THREE.Vector2(bodyRadius * 0.992, bodyBottomY - 0.008),
    new THREE.Vector2(bodyRadius, bodyBottomY),
    new THREE.Vector2(bodyRadius, bodyBottomY + (bodyTopY - bodyBottomY) * 0.25),
    new THREE.Vector2(bodyRadius, bodyBottomY + (bodyTopY - bodyBottomY) * 0.50),
    new THREE.Vector2(bodyRadius, bodyBottomY + (bodyTopY - bodyBottomY) * 0.75),
    new THREE.Vector2(bodyRadius, bodyTopY),
    new THREE.Vector2(bodyRadius * 0.985, bodyTopY + (neckTopY - bodyTopY) * 0.24),
    new THREE.Vector2(bodyRadius * 0.935, bodyTopY + (neckTopY - bodyTopY) * 0.56),
    new THREE.Vector2(neckRadius * 1.022, bodyTopY + (neckTopY - bodyTopY) * 0.84),
    new THREE.Vector2(neckRadius, neckTopY),
  ];

  const bodyGeo = new THREE.LatheGeometry(shellPts, 128);
  // Rotate +PI so u = 0.5 (front artwork) faces +Z toward camera and reads left-to-right
  bodyGeo.rotateY(Math.PI);

  // Remap V cleanly proportional to vertical height Y so front-facing photos unwrap 1:1
  const posAttr = bodyGeo.attributes.position;
  const uvAttr = bodyGeo.attributes.uv;
  const vSpan = neckTopY - chimeStartY;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const v = Math.max(0, Math.min(1, (y - chimeStartY) / vSpan));
    uvAttr.setY(i, v);
  }
  uvAttr.needsUpdate = true;
  bodyGeo.computeVertexNormals();
  stitchSeamNormals(bodyGeo);

  const labelMat = new THREE.MeshStandardMaterial({
    name: 'LabelMaterial',
    color: 0xffffff,
    metalness: 0.78,
    roughness: 0.24,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, labelMat);
  bodyMesh.name = 'CanBody';
  root.add(bodyMesh);

  // 2. Bare Brushed Aluminum Bottom Dome + Standing Chime + Rolled Double-Seam Top Lip
  const bottomPoints = [
    new THREE.Vector2(0.0, -halfH + 0.048),
    new THREE.Vector2(bodyRadius * 0.35, -halfH + 0.042),
    new THREE.Vector2(bodyRadius * 0.62, -halfH + 0.022),
    new THREE.Vector2(bodyRadius * 0.74, -halfH + 0.004),
    new THREE.Vector2(bodyRadius * 0.78, -halfH),
    new THREE.Vector2(bodyRadius * 0.82, -halfH + 0.006),
    new THREE.Vector2(bodyRadius * 0.858, chimeStartY + 0.002),
  ];

  const rimPoints = [
    new THREE.Vector2(neckRadius - 0.002, neckTopY - 0.002),
    new THREE.Vector2(neckRadius + 0.014, neckTopY + 0.013),
    new THREE.Vector2(neckRadius + 0.015, rimPeakY - 0.007),
    new THREE.Vector2(neckRadius + 0.005, rimPeakY),
    new THREE.Vector2(neckRadius - 0.008, rimPeakY - 0.004),
    new THREE.Vector2(neckRadius - 0.012, lidY + 0.003),
    new THREE.Vector2(neckRadius - 0.014, lidY),
  ];

  const bottomGeo = new THREE.LatheGeometry(bottomPoints, 128);
  bottomGeo.computeVertexNormals();
  stitchSeamNormals(bottomGeo);
  const rimGeo = new THREE.LatheGeometry(rimPoints, 128);
  rimGeo.computeVertexNormals();
  stitchSeamNormals(rimGeo);

  const aluminumMat = new THREE.MeshStandardMaterial({
    name: 'AluminumMaterial',
    color: 0xdce2e8,
    metalness: 0.96,
    roughness: 0.16,
  });

  const bottomMesh = new THREE.Mesh(bottomGeo, aluminumMat);
  bottomMesh.name = 'CanBottom';
  const rimMesh = new THREE.Mesh(rimGeo, aluminumMat);
  rimMesh.name = 'CanRim';
  root.add(bottomMesh, rimMesh);

  // 3. Recessed Countersink Lid + Embossed Score Bead + Stamped Drinking Opening Panel
  const lidGroup = new THREE.Group();
  lidGroup.name = 'CanLid';

  const lidDiscGeo = new THREE.CylinderGeometry(neckRadius - 0.012, neckRadius - 0.012, 0.006, 72);
  lidDiscGeo.translate(0, lidY, 0);
  const lidDisc = new THREE.Mesh(lidDiscGeo, aluminumMat);
  lidDisc.name = 'LidDeck';
  lidGroup.add(lidDisc);

  const beadGeo = new THREE.TorusGeometry(neckRadius * 0.78, 0.0034, 14, 72);
  beadGeo.rotateX(Math.PI / 2);
  beadGeo.translate(0, lidY + 0.0036, 0);
  const beadMesh = new THREE.Mesh(beadGeo, aluminumMat);
  beadMesh.name = 'LidScoreBead';
  lidGroup.add(beadMesh);

  const tearGeo = new THREE.TorusGeometry(neckRadius * 0.34, 0.0024, 12, 48);
  tearGeo.rotateX(Math.PI / 2);
  tearGeo.scale(0.84, 1, 1.18);
  tearGeo.translate(0, lidY + 0.0036, neckRadius * 0.37);
  const tearMesh = new THREE.Mesh(tearGeo, aluminumMat);
  tearMesh.name = 'LidTearScore';
  lidGroup.add(tearMesh);

  // Subtle recessed stamped score well underneath the drinking aperture
  const openingMat = new THREE.MeshStandardMaterial({
    name: 'LidScoreWellMaterial',
    color: 0xaab4c2,
    metalness: 0.88,
    roughness: 0.34,
  });
  const openingDiscGeo = new THREE.CylinderGeometry(neckRadius * 0.28, neckRadius * 0.28, 0.0025, 36);
  openingDiscGeo.scale(0.82, 1, 1.14);
  openingDiscGeo.translate(0, lidY + 0.0024, neckRadius * 0.37);
  const openingDisc = new THREE.Mesh(openingDiscGeo, openingMat);
  openingDisc.name = 'LidOpeningWell';
  lidGroup.add(openingDisc);

  root.add(lidGroup);

  // 4. Sculpted Stay-On Pull Tab + Central Rivet
  const tabGroup = new THREE.Group();
  tabGroup.name = 'CanPullTab';

  const tabShape = new THREE.Shape();
  const tw = 0.058;
  const tl = 0.135;
  tabShape.moveTo(-tw * 0.85, -tl * 0.48);
  tabShape.bezierCurveTo(-tw, -tl * 0.15, -tw, tl * 0.35, -tw * 0.72, tl * 0.56);
  tabShape.bezierCurveTo(-tw * 0.35, tl * 0.68, tw * 0.35, tl * 0.68, tw * 0.72, tl * 0.56);
  tabShape.bezierCurveTo(tw, tl * 0.35, tw, -tl * 0.15, tw * 0.85, -tl * 0.48);
  tabShape.bezierCurveTo(tw * 0.45, -tl * 0.62, -tw * 0.45, -tl * 0.62, -tw * 0.85, -tl * 0.48);

  const ringHole = new THREE.Path();
  ringHole.absellipse(0, -tl * 0.24, tw * 0.48, tl * 0.20, 0, Math.PI * 2, true, 0);
  tabShape.holes.push(ringHole);

  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.007,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 3,
    curveSegments: 24,
  });
  tabGeo.rotateX(Math.PI / 2);
  tabGeo.rotateX(-0.045);
  tabGeo.translate(0, lidY + 0.011, -0.018);

  const tabMat = new THREE.MeshStandardMaterial({
    name: 'PullTabMaterial',
    color: 0xcbd5e1,
    metalness: 0.94,
    roughness: 0.18,
  });

  const tabMesh = new THREE.Mesh(tabGeo, tabMat);
  tabMesh.name = 'PullTabBody';
  tabGroup.add(tabMesh);

  const rivetGeo = new THREE.CylinderGeometry(0.015, 0.018, 0.011, 24);
  rivetGeo.translate(0, lidY + 0.007, 0.004);
  const rivetMesh = new THREE.Mesh(rivetGeo, aluminumMat);
  rivetMesh.name = 'PullTabRivet';
  tabGroup.add(rivetMesh);

  root.add(tabGroup);
  scene.add(root);
  return scene;
}

function buildEnergyShotScene() {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  root.name = 'RedBullShot60ml';

  const bodyRadius = 0.21;
  const shellPts = [
    new THREE.Vector2(0.18, -0.35),
    new THREE.Vector2(bodyRadius, -0.32),
    new THREE.Vector2(bodyRadius, 0.0),
    new THREE.Vector2(bodyRadius, 0.16),
    new THREE.Vector2(0.19, 0.23),
    new THREE.Vector2(0.132, 0.28),
  ];
  const bodyGeo = new THREE.LatheGeometry(shellPts, 128);
  bodyGeo.rotateY(Math.PI);
  const posAttr = bodyGeo.attributes.position;
  const uvAttr = bodyGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    uvAttr.setY(i, Math.max(0, Math.min(1, (posAttr.getY(i) + 0.35) / 0.63)));
  }
  uvAttr.needsUpdate = true;
  bodyGeo.computeVertexNormals();
  stitchSeamNormals(bodyGeo);

  const labelMat = new THREE.MeshStandardMaterial({
    name: 'LabelMaterial',
    color: 0xffffff,
    metalness: 0.45,
    roughness: 0.25,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, labelMat);
  bodyMesh.name = 'CanBody';
  root.add(bodyMesh);

  // Ribbed split blue/silver screw cap matching uploaded 60ml shot photo
  const capGroup = new THREE.Group();
  capGroup.name = 'CanPullTab';
  const capMatBlue = new THREE.MeshStandardMaterial({
    name: 'ShotCapBlue',
    color: 0x0c348c,
    metalness: 0.2,
    roughness: 0.34,
  });
  const capMatSilver = new THREE.MeshStandardMaterial({
    name: 'ShotCapSilver',
    color: 0xdce2e8,
    metalness: 0.85,
    roughness: 0.22,
  });
  const capCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.148, 0.16, 48).translate(0, 0.36, 0),
    capMatBlue
  );
  capCore.name = 'ShotCapCore';
  capGroup.add(capCore);

  // Diagonal silver accent half-collar + 32 molded cap grip ribs
  const ribGeo = new THREE.BoxGeometry(0.011, 0.145, 0.012);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const isSilverSide = Math.sin(a) > 0.15;
    const rib = new THREE.Mesh(ribGeo, isSilverSide ? capMatSilver : capMatBlue);
    rib.position.set(Math.sin(a) * 0.147, 0.36, Math.cos(a) * 0.147);
    rib.rotation.y = a;
    capGroup.add(rib);
  }
  // Top silver bevel ring & subtle crimson center bull accent disc
  const capTopRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.009, 10, 48).rotateX(Math.PI / 2).translate(0, 0.44, 0),
    capMatSilver
  );
  const capTopDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.008, 48).translate(0, 0.442, 0),
    capMatSilver
  );
  const capEmblem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.01, 32).translate(0, 0.444, 0),
    new THREE.MeshStandardMaterial({ color: 0xe31837, metalness: 0.3, roughness: 0.3 })
  );
  capGroup.add(capTopRing, capTopDisc, capEmblem);
  root.add(capGroup);

  const botDiscGeo = new THREE.CircleGeometry(0.18, 48);
  botDiscGeo.rotateX(Math.PI / 2);
  botDiscGeo.translate(0, -0.35, 0);
  const botMesh = new THREE.Mesh(
    botDiscGeo,
    new THREE.MeshStandardMaterial({ color: 0x0c348c, metalness: 0.4, roughness: 0.3 })
  );
  botMesh.name = 'CanBottom';
  root.add(botMesh);

  scene.add(root);
  return scene;
}

async function exportGLB(scene, filename) {
  const exporter = new GLTFExporter();
  const ab = await exporter.parseAsync(scene, { binary: true });
  const outPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(outPath, Buffer.from(ab));
  console.log(`Exported ${outPath} (${(ab.byteLength / 1024).toFixed(1)} KB)`);
}

await exportGLB(
  buildBeverageCanScene({ name: 'RedBullCan250ml', bodyRadius: 0.262, totalHeight: 1.34 }),
  'redbull-can-250.glb'
);
await exportGLB(
  buildBeverageCanScene({ name: 'RedBullCan355ml', bodyRadius: 0.292, totalHeight: 1.52 }),
  'redbull-can-355.glb'
);
await exportGLB(buildEnergyShotScene(), 'redbull-shot-60.glb');
