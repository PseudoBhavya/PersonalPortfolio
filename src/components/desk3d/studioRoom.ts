import * as THREE from 'three';

/**
 * Generates seamless studio textures and architectural interior props
 * around the main desk without touching interactive tabletop hotspots.
 */
export interface StudioRoomTextures {
  floorColorMap: THREE.CanvasTexture;
  floorBumpMap: THREE.CanvasTexture;
  wallPlasterMap: THREE.CanvasTexture;
  rugWeaveMap: THREE.CanvasTexture;
  walnutGrainMap: THREE.CanvasTexture;
  artPrint1Map: THREE.CanvasTexture;
  artPrint2Map: THREE.CanvasTexture;
  artPrint3Map: THREE.CanvasTexture;
  clockDialMap: THREE.CanvasTexture;
  windowSkyMap: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function makeWoodFloorTextures(maxAniso: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const [c, ctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);

  ctx.fillStyle = '#ba9e7c';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#dcdcdc';
  bctx.fillRect(0, 0, size, size);

  const plankRows = 8;
  const plankH = size / plankRows;
  const colsPerRow = 3;
  const plankW = size / colsPerRow;

  // Deterministic pseudo-random helper for repeatable plank variations
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let row = 0; row < plankRows; row++) {
    const offset = (row % 2) * (plankW * 0.48) + ((row % 3) * 0.14 * plankW);
    for (let col = -1; col <= colsPerRow; col++) {
      const px = col * plankW + offset;
      const py = row * plankH;

      const toneShift = (rand() - 0.5) * 24;
      const r = Math.round(186 + toneShift);
      const g = Math.round(160 + toneShift * 0.88);
      const b = Math.round(126 + toneShift * 0.72);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(px + 1, py + 1, plankW - 2, plankH - 2);

      const bVal = Math.round(205 + (rand() - 0.5) * 28);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fillRect(px + 2, py + 2, plankW - 4, plankH - 4);

      // Subtle natural wood grain lines along each plank
      for (let gLine = 0; gLine < 26; gLine++) {
        const ly = py + 3 + rand() * (plankH - 6);
        const alpha = 0.03 + rand() * 0.05;
        ctx.strokeStyle = rand() > 0.45 ? `rgba(118, 92, 62, ${alpha})` : `rgba(244, 232, 214, ${alpha})`;
        ctx.lineWidth = 0.8 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(px + 2, ly);
        ctx.bezierCurveTo(
          px + plankW * 0.33,
          ly + (rand() - 0.5) * 4,
          px + plankW * 0.66,
          ly + (rand() - 0.5) * 4,
          px + plankW - 2,
          ly + (rand() - 0.5) * 2
        );
        ctx.stroke();
      }

      // Clean plank bevel seams
      ctx.strokeStyle = 'rgba(130, 108, 82, 0.36)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, plankW, plankH);
      bctx.strokeStyle = '#555555';
      bctx.lineWidth = 3;
      bctx.strokeRect(px, py, plankW, plankH);
    }
  }

  const colorMap = new THREE.CanvasTexture(c);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(4.5, 4.5);
  colorMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4.5, 4.5);
  bumpMap.anisotropy = maxAniso;

  return { colorMap, bumpMap };
}

function makeWallPlasterTexture(baseHex: string, maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  let seed = 109;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle architectural limewash / plaster clouding so large walls feel tactile
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 18 + rand() * 72;
    const light = rand() > 0.5;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, light ? 'rgba(255,255,255,0.035)' : 'rgba(22,34,48,0.032)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.0);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeRugWeaveTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#c8bfb0';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle bouclé herringbone weave
  let seed = 313;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < 512; y += 6) {
    for (let x = 0; x < 512; x += 6) {
      const shade = 186 + Math.round((rand() - 0.5) * 28);
      ctx.fillStyle = `rgb(${shade},${shade - 7},${shade - 16})`;
      ctx.fillRect(x, y, 5, 4);
    }
  }

  // Tailored inset border band
  ctx.strokeStyle = 'rgba(82, 74, 65, 0.48)';
  ctx.lineWidth = 12;
  ctx.strokeRect(20, 20, 472, 472);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeWalnutGrainTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#6c4b34';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 77;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 180; i++) {
    const x = rand() * 512;
    ctx.strokeStyle = rand() > 0.4 ? 'rgba(42, 26, 15, 0.25)' : 'rgba(148, 108, 76, 0.16)';
    ctx.lineWidth = 1 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (rand() - 0.5) * 14, 170, x + (rand() - 0.5) * 14, 340, x, 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeArtPrintTexture(variant: 1 | 2 | 3, maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 640);
  // Museum archival cream matboard + paper
  ctx.fillStyle = '#f4efe6';
  ctx.fillRect(0, 0, 512, 640);
  ctx.fillStyle = '#ece4d7';
  ctx.fillRect(54, 62, 404, 516);

  if (variant === 1) {
    // Architectural sun & horizon composition
    ctx.fillStyle = '#c46f4e';
    ctx.beginPath();
    ctx.arc(256, 262, 108, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2f4556';
    ctx.fillRect(92, 345, 328, 170);

    ctx.strokeStyle = '#f4efe6';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(92, 412);
    ctx.lineTo(420, 412);
    ctx.stroke();
  } else if (variant === 2) {
    // Minimal Bauhaus concentric ribs & ink geometry
    ctx.strokeStyle = '#252930';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, 300, 132, Math.PI, 0);
    ctx.stroke();

    ctx.fillStyle = '#4e6f7f';
    ctx.fillRect(124, 300, 132, 188);

    ctx.fillStyle = '#c48f45';
    ctx.beginPath();
    ctx.arc(332, 424, 54, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Fine-line monochrome architectural wave study (for floating shelf)
    ctx.strokeStyle = '#282c34';
    ctx.lineWidth = 3;
    for (let i = 0; i < 11; i++) {
      const yBase = 160 + i * 32;
      ctx.beginPath();
      ctx.moveTo(96, yBase);
      ctx.bezierCurveTo(190, yBase - 46, 310, yBase + 46, 416, yBase - 14);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeClockDialTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#f5f1ea';
  ctx.beginPath();
  ctx.arc(256, 256, 252, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isQuarter = i % 3 === 0;
    const r0 = isQuarter ? 194 : 210;
    const r1 = 230;
    ctx.strokeStyle = '#252830';
    ctx.lineWidth = isQuarter ? 7 : 3.5;
    ctx.beginPath();
    ctx.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0);
    ctx.lineTo(256 + Math.sin(a) * r1, 256 - Math.cos(a) * r1);
    ctx.stroke();
  }

  // Subtle architectural inner ring
  ctx.strokeStyle = 'rgba(37, 40, 48, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeWindowSkyTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 640);
  const sky = ctx.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#a8c8e8');
  sky.addColorStop(0.6, '#d9eaf7');
  sky.addColorStop(1, '#f4f0e8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 640);

  // Soft distant atmospheric tree-line / hillside silhouette outside window
  ctx.fillStyle = 'rgba(130, 152, 158, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 540);
  ctx.quadraticCurveTo(150, 492, 320, 526);
  ctx.quadraticCurveTo(430, 544, 512, 512);
  ctx.lineTo(512, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createStudioRoomTextures(maxAniso: number): StudioRoomTextures {
  const { colorMap: floorColorMap, bumpMap: floorBumpMap } = makeWoodFloorTextures(maxAniso);
  return {
    floorColorMap,
    floorBumpMap,
    wallPlasterMap: makeWallPlasterTexture('#ffffff', maxAniso),
    rugWeaveMap: makeRugWeaveTexture(maxAniso),
    walnutGrainMap: makeWalnutGrainTexture(maxAniso),
    artPrint1Map: makeArtPrintTexture(1, maxAniso),
    artPrint2Map: makeArtPrintTexture(2, maxAniso),
    artPrint3Map: makeArtPrintTexture(3, maxAniso),
    clockDialMap: makeClockDialTexture(maxAniso),
    windowSkyMap: makeWindowSkyTexture(maxAniso),
  };
}

function addShadowMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0]
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export interface StudioRoomPropsHandle {
  root: THREE.Group;
  updateAmbient: (elapsedSec: number, lampRamp: number, entranceActivity?: number) => void;
  dispose: () => void;
}

/**
 * Builds clean architectural wall treatments, floor rug, shelving, art prints,
 * wall clock, side window, tall plant, and floor lamp/credenza around the desk.
 */
export function buildStudioRoomProps(tex: StudioRoomTextures): StudioRoomPropsHandle {
  const root = new THREE.Group();
  root.name = 'studio_room_props';

  // Exact room interior coordinates aligned with scaled room.glb:
  const rearWallZ = -1.0;
  const leftWallX = -2.28;
  const rightWallX = 2.26;
  const roomW = rightWallX - leftWallX;
  const roomDepth = 5.4;

  // Shared tactile materials
  const baseboardMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eae5dc'),
    roughness: 0.72,
    metalness: 0.02,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    map: tex.walnutGrainMap,
    color: new THREE.Color('#b68c6c'),
    roughness: 0.56,
    metalness: 0.04,
  });
  const charcoalSteelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#272b33'),
    roughness: 0.45,
    metalness: 0.55,
  });
  const brushedBrassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c7a568'),
    roughness: 0.34,
    metalness: 0.78,
  });
  const ceramicCreamMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6dfd4'),
    roughness: 0.74,
    metalness: 0.02,
  });
  const acousticFeltMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2d3138'),
    roughness: 0.96,
    metalness: 0.0,
  });
  const leafMatA = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4d6b52'),
    roughness: 0.58,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const leafMatB = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3c5942'),
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // 1. ARCHITECTURAL BASEBOARDS along Rear, Left, and Right walls
  addShadowMesh(root, new THREE.BoxGeometry(roomW, 0.11, 0.024), baseboardMat, [
    (leftWallX + rightWallX) * 0.5,
    0.055,
    rearWallZ + 0.036,
  ]);
  addShadowMesh(root, new THREE.BoxGeometry(0.024, 0.11, roomDepth), baseboardMat, [
    leftWallX + 0.036,
    0.055,
    rearWallZ + roomDepth * 0.5,
  ]);
  addShadowMesh(root, new THREE.BoxGeometry(0.024, 0.11, roomDepth), baseboardMat, [
    rightWallX - 0.036,
    0.055,
    rearWallZ + roomDepth * 0.5,
  ]);

  // 1b. CRISP HARDWOOD PLANK STUDIO FLOOR (world-scale UVs, replaces flat floor box)
  const floorMat = new THREE.MeshStandardMaterial({
    map: tex.floorColorMap,
    bumpMap: tex.floorBumpMap,
    bumpScale: 0.008,
    roughness: 0.72,
    metalness: 0.02,
  });
  const woodFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.62, 5.85), floorMat);
  woodFloor.rotation.x = -Math.PI / 2;
  woodFloor.position.set(0, 0.002, rearWallZ + roomDepth * 0.5);
  woodFloor.receiveShadow = true;
  root.add(woodFloor);

  // 2. WOVEN AREA RUG under desk
  const rugMat = new THREE.MeshStandardMaterial({
    map: tex.rugWeaveMap,
    roughness: 0.94,
    metalness: 0.0,
  });
  const rugMesh = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.012, 1.62), rugMat);
  rugMesh.position.set(0, 0.008, 0.08);
  rugMesh.receiveShadow = true;
  rugMesh.castShadow = false;
  root.add(rugMesh);

  // 3. REAR WALL CENTERPIECE: Warm Walnut Vertical Acoustic Slat Panel behind monitor
  const panelW = 1.24;
  const panelH = 2.26;
  const panelY = 0.11 + panelH * 0.5;
  addShadowMesh(root, new THREE.BoxGeometry(panelW, panelH, 0.018), acousticFeltMat, [
    0,
    panelY,
    rearWallZ + 0.036,
  ]);

  const slatCount = 19;
  const slatGeo = new THREE.BoxGeometry(0.034, panelH - 0.02, 0.024);
  const slats = new THREE.InstancedMesh(slatGeo, walnutMat, slatCount);
  slats.castShadow = true;
  slats.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    const sx = -panelW * 0.5 + 0.044 + i * ((panelW - 0.088) / (slatCount - 1));
    dummy.position.set(sx, panelY, rearWallZ + 0.056);
    dummy.updateMatrix();
    slats.setMatrixAt(i, dummy.matrix);
  }
  root.add(slats);

  // 4. LEFT REAR WALL: Two Framed Architectural Prints
  const buildFramedPrint = (
    artMap: THREE.CanvasTexture,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rotY = 0
  ) => {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;
    // Outer frame border
    addShadowMesh(grp, new THREE.BoxGeometry(w + 0.036, h + 0.036, 0.024), walnutMat, [0, 0, 0]);
    const artMat = new THREE.MeshStandardMaterial({
      map: artMap,
      roughness: 0.58,
      metalness: 0.02,
    });
    const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), artMat);
    artPlane.position.z = 0.013;
    artPlane.receiveShadow = true;
    grp.add(artPlane);
    root.add(grp);
  };

  buildFramedPrint(tex.artPrint1Map, 0.4, 0.52, -1.44, 1.56, rearWallZ + 0.038);
  buildFramedPrint(tex.artPrint2Map, 0.34, 0.44, -0.94, 1.48, rearWallZ + 0.038);

  // 5. RIGHT REAR WALL: Wall Clock + Floating Oak Shelf with Leaning Print, Books & Ceramic Plant
  const clockX = 1.28;
  const clockY = 1.88;
  addShadowMesh(
    root,
    new THREE.CylinderGeometry(0.145, 0.145, 0.026, 40),
    charcoalSteelMat,
    [clockX, clockY, rearWallZ + 0.038],
    [Math.PI / 2, 0, 0]
  );
  const dialMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.132, 40),
    new THREE.MeshStandardMaterial({ map: tex.clockDialMap, roughness: 0.48 })
  );
  dialMesh.position.set(clockX, clockY, rearWallZ + 0.052);
  root.add(dialMesh);

  // Live geometric clock hands (hour, minute, smooth sweeping second hand)
  const makeClockPivot = (w: number, len: number, zOff: number, color: string) => {
    const pivot = new THREE.Group();
    pivot.position.set(clockX, clockY, rearWallZ + zOff);
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(w, len, 0.0025),
      new THREE.MeshStandardMaterial({ color, roughness: 0.42 })
    );
    bar.position.y = len * 0.42;
    pivot.add(bar);
    root.add(pivot);
    return pivot;
  };
  const hourHandPivot = makeClockPivot(0.0065, 0.068, 0.0545, '#1f2329');
  const minuteHandPivot = makeClockPivot(0.0045, 0.096, 0.0565, '#1f2329');
  const secondHandPivot = makeClockPivot(0.0022, 0.104, 0.0585, '#c46f4e');
  const clockCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.007, 0.005, 16),
    new THREE.MeshStandardMaterial({ color: '#c46f4e', roughness: 0.38 })
  );
  clockCap.rotation.x = Math.PI / 2;
  clockCap.position.set(clockX, clockY, rearWallZ + 0.059);
  root.add(clockCap);

  // Floating Oak Shelf
  const shelfX = 1.28;
  const shelfY = 1.38;
  const shelfW = 0.88;
  const shelfD = 0.2;
  addShadowMesh(root, new THREE.BoxGeometry(shelfW, 0.028, shelfD), walnutMat, [
    shelfX,
    shelfY,
    rearWallZ + 0.025 + shelfD * 0.5,
  ]);
  // Shelf L-brackets
  addShadowMesh(root, new THREE.BoxGeometry(0.016, 0.11, shelfD * 0.72), charcoalSteelMat, [
    shelfX - 0.3,
    shelfY - 0.068,
    rearWallZ + 0.025 + shelfD * 0.36,
  ]);
  addShadowMesh(root, new THREE.BoxGeometry(0.016, 0.11, shelfD * 0.72), charcoalSteelMat, [
    shelfX + 0.3,
    shelfY - 0.068,
    rearWallZ + 0.025 + shelfD * 0.36,
  ]);

  // Leaning print on shelf
  const leanGrp = new THREE.Group();
  leanGrp.position.set(shelfX - 0.25, shelfY + 0.155, rearWallZ + 0.095);
  leanGrp.rotation.x = -0.11;
  addShadowMesh(leanGrp, new THREE.BoxGeometry(0.24, 0.29, 0.018), walnutMat, [0, 0, 0]);
  const leanArt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.26),
    new THREE.MeshStandardMaterial({ map: tex.artPrint3Map, roughness: 0.55 })
  );
  leanArt.position.z = 0.01;
  leanGrp.add(leanArt);
  root.add(leanGrp);

  // Studio hardcover books on shelf
  const bookSpecs = [
    { h: 0.21, d: 0.15, t: 0.032, col: '#3a4a58' },
    { h: 0.23, d: 0.15, t: 0.028, col: '#dcd4c6' },
    { h: 0.195, d: 0.145, t: 0.03, col: '#8d533f' },
    { h: 0.22, d: 0.15, t: 0.026, col: '#4f6458' },
    { h: 0.205, d: 0.145, t: 0.034, col: '#c7b8a2' },
  ];
  let bookCursorX = shelfX + 0.01;
  for (const bk of bookSpecs) {
    addShadowMesh(
      root,
      new THREE.BoxGeometry(bk.t, bk.h, bk.d),
      new THREE.MeshStandardMaterial({ color: bk.col, roughness: 0.8 }),
      [bookCursorX + bk.t * 0.5, shelfY + 0.014 + bk.h * 0.5, rearWallZ + 0.12]
    );
    bookCursorX += bk.t + 0.003;
  }
  // Brass bookend L-piece
  addShadowMesh(root, new THREE.BoxGeometry(0.012, 0.13, 0.11), brushedBrassMat, [
    bookCursorX + 0.008,
    shelfY + 0.079,
    rearWallZ + 0.12,
  ]);

  // Small potted shelf plant (right end of shelf)
  const spX = shelfX + 0.31;
  const spZ = rearWallZ + 0.125;
  addShadowMesh(root, new THREE.CylinderGeometry(0.055, 0.044, 0.095, 24), ceramicCreamMat, [
    spX,
    shelfY + 0.062,
    spZ,
  ]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const tilt = 0.45 + (i % 3) * 0.24;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), i % 2 === 0 ? leafMatA : leafMatB);
    leaf.scale.set(0.65, 1.5, 0.22);
    leaf.position.set(
      spX + Math.cos(a) * 0.042,
      shelfY + 0.12 + (i % 2) * 0.025,
      spZ + Math.sin(a) * 0.042
    );
    leaf.rotation.set(Math.sin(a) * tilt, a, Math.cos(a) * tilt);
    leaf.castShadow = true;
    root.add(leaf);
  }

  // 6. LEFT WALL: Architectural Daylight Studio Window (x = leftWallX)
  const winW = 1.48;
  const winH = 1.65;
  const winY = 1.68;
  const winZ = 0.65;
  const winGrp = new THREE.Group();
  winGrp.position.set(leftWallX + 0.042, winY, winZ);
  winGrp.rotation.y = Math.PI / 2;
  // Bright atmospheric outdoor pane
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(winW - 0.08, winH - 0.08),
    new THREE.MeshBasicMaterial({ map: tex.windowSkyMap })
  );
  pane.position.z = 0.006;
  winGrp.add(pane);
  // Crisp black steel window frame & industrial mullions
  addShadowMesh(winGrp, new THREE.BoxGeometry(winW, 0.048, 0.036), charcoalSteelMat, [0, winH * 0.5, 0.014]);
  addShadowMesh(winGrp, new THREE.BoxGeometry(winW + 0.06, 0.045, 0.065), walnutMat, [0, -winH * 0.5, 0.024]); // Oak window sill
  addShadowMesh(winGrp, new THREE.BoxGeometry(0.048, winH, 0.036), charcoalSteelMat, [-winW * 0.5, 0, 0.014]);
  addShadowMesh(winGrp, new THREE.BoxGeometry(0.048, winH, 0.036), charcoalSteelMat, [winW * 0.5, 0, 0.014]);
  // Center vertical + horizontal mullions
  addShadowMesh(winGrp, new THREE.BoxGeometry(0.024, winH - 0.05, 0.024), charcoalSteelMat, [0, 0, 0.014]);
  addShadowMesh(winGrp, new THREE.BoxGeometry(winW - 0.05, 0.024, 0.024), charcoalSteelMat, [0, 0.14, 0.014]);
  root.add(winGrp);

  // 7. LEFT FLOOR CORNER: Tall Potted Fiddle-Leaf Studio Plant
  const fpX = -1.68;
  const fpZ = -0.34;
  // Mid-century walnut planter stand + ceramic pot
  addShadowMesh(root, new THREE.CylinderGeometry(0.016, 0.016, 0.32, 10), walnutMat, [
    fpX - 0.12,
    0.16,
    fpZ,
  ]);
  addShadowMesh(root, new THREE.CylinderGeometry(0.016, 0.016, 0.32, 10), walnutMat, [
    fpX + 0.12,
    0.16,
    fpZ,
  ]);
  addShadowMesh(root, new THREE.CylinderGeometry(0.016, 0.016, 0.32, 10), walnutMat, [
    fpX,
    0.16,
    fpZ - 0.12,
  ]);
  addShadowMesh(root, new THREE.CylinderGeometry(0.016, 0.016, 0.32, 10), walnutMat, [
    fpX,
    0.16,
    fpZ + 0.12,
  ]);
  addShadowMesh(root, new THREE.CylinderGeometry(0.16, 0.13, 0.32, 28), ceramicCreamMat, [
    fpX,
    0.31,
    fpZ,
  ]);
  const soilMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.02, 24),
    new THREE.MeshStandardMaterial({ color: '#3b3026', roughness: 0.95 })
  );
  soilMesh.position.set(fpX, 0.465, fpZ);
  root.add(soilMesh);

  // Botanical trunks + layered matte leaves (inside sway group anchored at pot collar)
  const plantCanopyGroup = new THREE.Group();
  plantCanopyGroup.position.set(fpX, 0.45, fpZ);
  root.add(plantCanopyGroup);

  const stemSpecs = [
    { ox: -0.02, oz: 0.01, h: 0.86, tx: -0.09, tz: 0.06 },
    { ox: 0.03, oz: -0.02, h: 0.68, tx: 0.11, tz: 0.04 },
    { ox: 0.0, oz: 0.03, h: 0.56, tx: 0.02, tz: -0.09 },
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4b3a', roughness: 0.9 });
  stemSpecs.forEach((st, idx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(st.ox, 0, st.oz),
      new THREE.Vector3(st.ox + st.tx * 0.4, st.h * 0.55, st.oz + st.tz * 0.4),
      new THREE.Vector3(st.ox + st.tx, st.h, st.oz + st.tz),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.012, 8, false), trunkMat);
    tube.castShadow = true;
    plantCanopyGroup.add(tube);

    for (let li = 0; li < 6; li++) {
      const t = 0.48 + (li / 5) * 0.52;
      const pt = curve.getPoint(t);
      const a = idx * 2.1 + li * 1.45;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), li % 2 === 0 ? leafMatA : leafMatB);
      leaf.scale.set(0.75, 1.35, 0.14);
      leaf.position.set(pt.x + Math.cos(a) * 0.09, pt.y + 0.02, pt.z + Math.sin(a) * 0.09);
      leaf.rotation.set(0.65, a, 0.35);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      plantCanopyGroup.add(leaf);
    }
  });

  // 8. RIGHT BACK CORNER: Architectural Tripod Floor Lamp
  const lampX = 1.66;
  const lampZ = -0.34;
  // Tripod slim matte legs meeting at collar y = 1.18m
  const legSpread = 0.24;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const foot = new THREE.Vector3(lampX + Math.cos(a) * legSpread, 0, lampZ + Math.sin(a) * legSpread);
    const top = new THREE.Vector3(lampX, 1.24, lampZ);
    const dir = new THREE.Vector3().subVectors(top, foot);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(foot, top).multiplyScalar(0.5);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, len, 12), charcoalSteelMat);
    legMesh.position.copy(mid);
    legMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    legMesh.castShadow = true;
    root.add(legMesh);
  }
  addShadowMesh(root, new THREE.CylinderGeometry(0.012, 0.012, 0.26, 14), brushedBrassMat, [
    lampX,
    1.34,
    lampZ,
  ]);
  // Woven off-white linen drum shade
  const shadeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f1ece2'),
    emissive: new THREE.Color('#ffdfa8'),
    emissiveIntensity: 0.26,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  addShadowMesh(root, new THREE.CylinderGeometry(0.18, 0.21, 0.25, 32, 1, true), shadeMat, [
    lampX,
    1.49,
    lampZ,
  ]);
  const warmLamp = new THREE.PointLight(0xffdfb4, 1.35, 3.4, 1.8);
  warmLamp.position.set(lampX, 1.46, lampZ);
  root.add(warmLamp);

  // 9. RIGHT SIDE WALL CREATURE COMFORT: Low Walnut Studio Credenza + Leaning Vinyls & Vase
  const crX = rightWallX - 0.25;
  const crZ = 0.72;
  const crW = 0.36;
  const crL = 1.04;
  const crH = 0.44;
  const crLegsH = 0.18;
  // Legs
  [
    [-0.12, -0.42],
    [0.12, -0.42],
    [-0.12, 0.42],
    [0.12, 0.42],
  ].forEach(([lx, lz]) => {
    addShadowMesh(root, new THREE.CylinderGeometry(0.015, 0.011, crLegsH, 10), charcoalSteelMat, [
      crX + lx,
      crLegsH * 0.5,
      crZ + lz,
    ]);
  });
  // Main walnut cabinet body
  addShadowMesh(root, new THREE.BoxGeometry(crW, crH, crL), walnutMat, [crX, crLegsH + crH * 0.5, crZ]);
  // Two crisp inset cabinet doors facing into room (-X)
  addShadowMesh(
    root,
    new THREE.BoxGeometry(0.014, crH - 0.05, crL * 0.45),
    new THREE.MeshStandardMaterial({ color: '#454a52', roughness: 0.7 }),
    [crX - crW * 0.5 - 0.004, crLegsH + crH * 0.5, crZ - crL * 0.24]
  );
  addShadowMesh(
    root,
    new THREE.BoxGeometry(0.014, crH - 0.05, crL * 0.45),
    new THREE.MeshStandardMaterial({ color: '#454a52', roughness: 0.7 }),
    [crX - crW * 0.5 - 0.004, crLegsH + crH * 0.5, crZ + crL * 0.24]
  );
  // Stack of vinyl sleeves / coffee-table books on top of credenza
  const crTopY = crLegsH + crH;
  addShadowMesh(
    root,
    new THREE.BoxGeometry(0.24, 0.025, 0.26),
    new THREE.MeshStandardMaterial({ color: '#dcd5c8', roughness: 0.8 }),
    [crX, crTopY + 0.0125, crZ + 0.24]
  );
  addShadowMesh(
    root,
    new THREE.BoxGeometry(0.23, 0.024, 0.24),
    new THREE.MeshStandardMaterial({ color: '#394653', roughness: 0.8 }),
    [crX, crTopY + 0.037, crZ + 0.24]
  );
  // Tall stoneware vase on credenza
  addShadowMesh(root, new THREE.CylinderGeometry(0.05, 0.072, 0.22, 24), ceramicCreamMat, [
    crX,
    crTopY + 0.11,
    crZ - 0.28,
  ]);

  // 10. ATMOSPHERIC DAYLIGHT SUNBEAMS & FLOATING DUST MOTES FROM LEFT WINDOW
  const [beamCanvas, beamCtx] = makeCanvas(256, 256);
  const beamGradX = beamCtx.createLinearGradient(0, 0, 256, 0);
  beamGradX.addColorStop(0, 'rgba(255, 246, 224, 0.92)');
  beamGradX.addColorStop(0.55, 'rgba(255, 248, 232, 0.36)');
  beamGradX.addColorStop(1, 'rgba(255, 248, 232, 0)');
  beamCtx.fillStyle = beamGradX;
  beamCtx.fillRect(0, 0, 256, 256);
  // Soft vertical edge feather so shafts have zero sharp borders
  const beamMaskY = beamCtx.createLinearGradient(0, 0, 0, 256);
  beamMaskY.addColorStop(0, 'rgba(0, 0, 0, 1)');
  beamMaskY.addColorStop(0.24, 'rgba(0, 0, 0, 0)');
  beamMaskY.addColorStop(0.76, 'rgba(0, 0, 0, 0)');
  beamMaskY.addColorStop(1, 'rgba(0, 0, 0, 1)');
  beamCtx.globalCompositeOperation = 'destination-out';
  beamCtx.fillStyle = beamMaskY;
  beamCtx.fillRect(0, 0, 256, 256);
  beamCtx.globalCompositeOperation = 'source-over';
  const beamTex = new THREE.CanvasTexture(beamCanvas);
  beamTex.colorSpace = THREE.SRGBColorSpace;

  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: new THREE.Color('#fff2cf'),
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const beamGroup = new THREE.Group();
  const beamConfigs = [
    { pos: [-0.85, 1.38, 0.28], rot: [0.34, 0.18, -0.44], size: [3.2, 1.15] },
    { pos: [-0.92, 1.24, 0.62], rot: [-0.26, -0.14, -0.48], size: [2.95, 0.96] },
  ];
  for (const cfg of beamConfigs) {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(cfg.size[0], cfg.size[1]), beamMat);
    shaft.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    shaft.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
    beamGroup.add(shaft);
  }
  root.add(beamGroup);

  const [moteCanvas, moteCtx] = makeCanvas(64, 64);
  const moteGrad = moteCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  moteGrad.addColorStop(0, 'rgba(255, 250, 236, 1)');
  moteGrad.addColorStop(0.35, 'rgba(255, 244, 214, 0.65)');
  moteGrad.addColorStop(1, 'rgba(255, 244, 214, 0)');
  moteCtx.fillStyle = moteGrad;
  moteCtx.fillRect(0, 0, 64, 64);
  const moteTex = new THREE.CanvasTexture(moteCanvas);
  moteTex.colorSpace = THREE.SRGBColorSpace;

  const moteCount = 92;
  const motePositions = new Float32Array(moteCount * 3);
  const moteBasePositions = new Float32Array(moteCount * 3);
  const motePhases = new Float32Array(moteCount);
  let moteSeed = 919;
  const moteRand = () => {
    moteSeed = (moteSeed * 16807) % 2147483647;
    return (moteSeed - 1) / 2147483646;
  };
  for (let i = 0; i < moteCount; i++) {
    const x = -2.0 + moteRand() * 2.85;
    const y = 1.12 + moteRand() * 1.28;
    const z = -0.25 + moteRand() * 1.45;
    moteBasePositions[i * 3] = x;
    moteBasePositions[i * 3 + 1] = y;
    moteBasePositions[i * 3 + 2] = z;
    motePositions[i * 3] = x;
    motePositions[i * 3 + 1] = y;
    motePositions[i * 3 + 2] = z;
    motePhases[i] = moteRand() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  const moteAttr = new THREE.BufferAttribute(motePositions, 3);
  moteGeo.setAttribute('position', moteAttr);
  const moteMat = new THREE.PointsMaterial({
    map: moteTex,
    color: new THREE.Color('#fff3d1'),
    size: 0.015,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  root.add(motePoints);

  const updateAmbient = (elapsedSec: number, lampRamp: number, entranceActivity = 0) => {
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;

    secondHandPivot.rotation.z = -(sec / 60) * Math.PI * 2;
    minuteHandPivot.rotation.z = -(min / 60) * Math.PI * 2;
    hourHandPivot.rotation.z = -(hr / 12) * Math.PI * 2;

    // Gentle organic air-current sway on floor plant canopy (< 0.6 deg)
    plantCanopyGroup.rotation.z = Math.sin(elapsedSec * 0.72) * 0.01;
    plantCanopyGroup.rotation.x = Math.cos(elapsedSec * 0.56) * 0.007;

    // Warm studio lamp swells softly as camera approaches desk
    const clampedRamp = Math.max(0, Math.min(1, lampRamp));
    shadeMat.emissiveIntensity = 0.12 + clampedRamp * 0.16;
    warmLamp.intensity = 0.6 + clampedRamp * 0.85;

    // Sunbeams & sunlit dust motes shimmer during the fly-in glide, then dissolve cleanly on landing
    const activity = Math.max(0, Math.min(1, entranceActivity));
    beamMat.opacity = 0.014 + activity * 0.13 + (activity > 0.01 ? Math.sin(elapsedSec * 1.1) * 0.008 : 0);
    moteMat.opacity = activity * 0.44;

    const posArr = moteAttr.array as Float32Array;
    for (let i = 0; i < moteCount; i++) {
      const ph = motePhases[i];
      const idx = i * 3;
      posArr[idx] = moteBasePositions[idx] + Math.sin(elapsedSec * 0.34 + ph) * 0.045;
      posArr[idx + 1] = moteBasePositions[idx + 1] + Math.cos(elapsedSec * 0.27 + ph * 1.3) * 0.035;
      posArr[idx + 2] = moteBasePositions[idx + 2] + Math.sin(elapsedSec * 0.3 + ph * 0.7) * 0.04;
    }
    moteAttr.needsUpdate = true;
  };

  const dispose = () => {
    beamTex.dispose();
    beamMat.dispose();
    moteTex.dispose();
    moteGeo.dispose();
    moteMat.dispose();
  };

  // Seed initial hand angle & lamp glow right before first render
  updateAmbient(0, 0, 0);

  return { root, updateAmbient, dispose };
}
