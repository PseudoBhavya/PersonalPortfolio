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
  sky.addColorStop(0, '#09101f');
  sky.addColorStop(0.58, '#132038');
  sky.addColorStop(1, '#1e2c45');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 640);

  // Subtle dark nocturnal horizon silhouette outside studio window
  ctx.fillStyle = 'rgba(7, 11, 20, 0.65)';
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
  updateAmbient: (
    elapsedSec: number,
    lampRamp: number,
    entranceActivity?: number,
    reducedMotion?: boolean
  ) => void;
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

  // 3. REAR WALL CENTERPIECE: Warm Walnut Vertical Acoustic Slat Panel behind wall-mounted OLED TV
  const panelW = 1.62;
  const panelH = 2.26;
  const panelY = 0.11 + panelH * 0.5;
  addShadowMesh(root, new THREE.BoxGeometry(panelW, panelH, 0.018), acousticFeltMat, [
    0,
    panelY,
    rearWallZ + 0.036,
  ]);

  const slatCount = 25;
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

  // Slim VESA Wall-Mount Bracket + Subtle TV Bias Light Wash behind wall-mounted OLED TV
  addShadowMesh(root, new THREE.BoxGeometry(0.44, 0.24, 0.022), charcoalSteelMat, [
    0,
    1.44,
    rearWallZ + 0.074,
  ]);
  const tvBiasLight = new THREE.PointLight(0x4a6fa5, 0.0, 2.3, 2.0);
  tvBiasLight.position.set(0, 1.44, rearWallZ + 0.16);
  root.add(tvBiasLight);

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

  buildFramedPrint(tex.artPrint1Map, 0.36, 0.48, -1.56, 1.56, rearWallZ + 0.038);
  buildFramedPrint(tex.artPrint2Map, 0.32, 0.42, -1.12, 1.48, rearWallZ + 0.038);

  // 5. RIGHT REAR WALL: Wall Clock + Floating Oak Shelf with Leaning Print, Books & Ceramic Plant
  const clockX = 1.38;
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
  const shelfX = 1.38;
  const shelfY = 1.38;
  const shelfW = 0.80;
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
  // Woven off-white linen drum shade with warm internal tungsten glow
  const shadeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff1dc'),
    emissive: new THREE.Color('#ffdfb0'),
    emissiveIntensity: 0.78,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  addShadowMesh(root, new THREE.CylinderGeometry(0.18, 0.21, 0.25, 32, 1, true), shadeMat, [
    lampX,
    1.49,
    lampZ,
  ]);
  // Disable shadow casting on shade itself so SpotLight positioned inside/under shade pools unobstructed
  const shadeMesh = root.children[root.children.length - 1] as THREE.Mesh;
  shadeMesh.castShadow = false;

  // Warm bulb core spill illuminating nearby slat wall, credenza & upper right corner
  const warmLamp = new THREE.PointLight(0xffcf8b, 3.6, 3.4, 2.0);
  warmLamp.position.set(lampX, 1.43, lampZ);
  root.add(warmLamp);

  // Primary Key Light: Bright warm tungsten SpotLight right beneath lampshade pooled across desk
  const lampSpot = new THREE.SpotLight(0xffcf8b, 16.0, 5.4, Math.PI * 0.31, 0.78, 2.0);
  lampSpot.position.set(lampX - 0.05, 1.37, lampZ + 0.05);
  lampSpot.target.position.set(0.14, 0.76, 0.08);
  lampSpot.castShadow = true;
  lampSpot.shadow.mapSize.set(2048, 2048);
  lampSpot.shadow.camera.near = 0.25;
  lampSpot.shadow.camera.far = 4.8;
  lampSpot.shadow.bias = -0.0005;
  lampSpot.shadow.normalBias = 0.018;
  lampSpot.shadow.radius = 2.6;
  root.add(lampSpot);
  root.add(lampSpot.target);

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

  // 10. CURATED TABLETOP STANDS, DESK MAT, PLANTS & ARTIFACTS (tabletop y = 0.78)
  const TABLE_Y = 0.78;
  const feltMatColor = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#23262d'),
    roughness: 0.94,
    metalness: 0.02,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4a4f5a'),
    roughness: 0.34,
    metalness: 0.76,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b66a4b'),
    roughness: 0.78,
    metalness: 0.02,
  });

  // 10a. Wool Felt Extended Desk Mat under Keyboard & Logitech G203 Mouse
  addShadowMesh(root, new THREE.BoxGeometry(0.82, 0.004, 0.36), feltMatColor, [
    0.04,
    TABLE_Y + 0.002,
    0.21,
  ]);

  // 10b. MacBook Air Anodized Aluminum Riser Stand (center-back where old TV sat)
  const laptopStandGrp = new THREE.Group();
  laptopStandGrp.position.set(0.0, TABLE_Y, -0.22);
  addShadowMesh(laptopStandGrp, new THREE.BoxGeometry(0.32, 0.008, 0.22), charcoalSteelMat, [0, 0.004, 0]);
  addShadowMesh(laptopStandGrp, new THREE.BoxGeometry(0.034, 0.024, 0.17), titaniumMat, [-0.12, 0.018, 0]);
  addShadowMesh(laptopStandGrp, new THREE.BoxGeometry(0.034, 0.024, 0.17), titaniumMat, [0.12, 0.018, 0]);
  addShadowMesh(laptopStandGrp, new THREE.BoxGeometry(0.33, 0.007, 0.23), charcoalSteelMat, [0, 0.029, 0]);
  root.add(laptopStandGrp);

  // 10c. iPhone 16 Clean Rear-Supported Stand (strictly behind phone screen, zero front obstruction)
  const phoneStandGrp = new THREE.Group();
  phoneStandGrp.position.set(0.41, TABLE_Y, 0.0);
  phoneStandGrp.rotation.y = -0.26;
  addShadowMesh(phoneStandGrp, new THREE.CylinderGeometry(0.044, 0.048, 0.009, 28), charcoalSteelMat, [
    0,
    0.0045,
    -0.016,
  ]);
  // Rear spine & tilted cradle plate sit strictly behind z = -0.020 so nothing pierces front glass
  addShadowMesh(phoneStandGrp, new THREE.BoxGeometry(0.018, 0.088, 0.01), titaniumMat, [0, 0.046, -0.032], [
    -0.3,
    0,
    0,
  ]);
  addShadowMesh(
    phoneStandGrp,
    new THREE.BoxGeometry(0.046, 0.034, 0.006),
    charcoalSteelMat,
    [0, 0.068, -0.024],
    [-0.3, 0, 0]
  );
  addShadowMesh(phoneStandGrp, new THREE.BoxGeometry(0.044, 0.007, 0.012), titaniumMat, [0, 0.011, 0.004]);
  root.add(phoneStandGrp);

  // 10d. PS5 DualSense Controller Cradle Dock Stand (moved to front-left spot)
  const ctrlStandGrp = new THREE.Group();
  ctrlStandGrp.position.set(-0.49, TABLE_Y, 0.21);
  ctrlStandGrp.rotation.y = 0.24;
  addShadowMesh(ctrlStandGrp, new THREE.CylinderGeometry(0.076, 0.082, 0.012, 28), charcoalSteelMat, [
    0,
    0.006,
    0,
  ]);
  addShadowMesh(ctrlStandGrp, new THREE.BoxGeometry(0.106, 0.022, 0.042), titaniumMat, [0, 0.019, -0.004]);
  addShadowMesh(ctrlStandGrp, new THREE.BoxGeometry(0.022, 0.028, 0.046), brushedBrassMat, [-0.052, 0.028, -0.004], [
    0,
    0,
    -0.18,
  ]);
  addShadowMesh(ctrlStandGrp, new THREE.BoxGeometry(0.022, 0.028, 0.046), brushedBrassMat, [0.052, 0.028, -0.004], [
    0,
    0,
    0.18,
  ]);
  root.add(ctrlStandGrp);

  // 10e. Tabletop Plants (Larger Back-left Succulent Pot + Right-edge Botanical Planter)
  const buildTablePlant = (
    px: number,
    pz: number,
    potRadiusTop: number,
    potHeight: number,
    potMat: THREE.Material,
    leafCount: number,
    swayTarget?: THREE.Group
  ) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, TABLE_Y, pz);
    addShadowMesh(pGrp, new THREE.CylinderGeometry(potRadiusTop, potRadiusTop * 0.78, potHeight, 24), potMat, [
      0,
      potHeight * 0.5,
      0,
    ]);
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(potRadiusTop * 0.88, potRadiusTop * 0.88, 0.01, 20),
      new THREE.MeshStandardMaterial({ color: '#382c22', roughness: 0.96 })
    );
    soil.position.y = potHeight - 0.004;
    pGrp.add(soil);

    const canopy = swayTarget ?? new THREE.Group();
    canopy.position.y = potHeight;
    for (let i = 0; i < leafCount; i++) {
      const ring = i < leafCount * 0.55 ? 1 : 0.58;
      const a = (i / (leafCount * 0.6)) * Math.PI * 2 + ring;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.028 * (0.7 + ring * 0.42), 10, 8),
        i % 2 === 0 ? leafMatA : leafMatB
      );
      leaf.scale.set(0.68, 1.65, 0.24);
      leaf.position.set(
        Math.cos(a) * potRadiusTop * 0.52 * ring,
        0.028 + (1 - ring) * 0.04,
        Math.sin(a) * potRadiusTop * 0.52 * ring
      );
      leaf.rotation.set(Math.sin(a) * (0.45 + ring * 0.35), a, -Math.cos(a) * (0.45 + ring * 0.35));
      leaf.castShadow = true;
      canopy.add(leaf);
    }
    pGrp.add(canopy);
    root.add(pGrp);
    return canopy;
  };

  const leftDeskPlantCanopy = new THREE.Group();
  buildTablePlant(-0.86, -0.28, 0.064, 0.102, ceramicCreamMat, 16, leftDeskPlantCanopy);
  const rightDeskPlantCanopy = new THREE.Group();
  buildTablePlant(0.73, -0.02, 0.056, 0.092, terracottaMat, 14, rightDeskPlantCanopy);

  // 10f. Collectible Anime Figures on Matte Collector Plinths (3 themed desk figures with idle animation pivots)
  interface FigurineHandle {
    bodyPivot: THREE.Group;
    headPivot: THREE.Group;
    accentPivot?: THREE.Object3D;
  }

  const buildAnimeFigurine = (
    fx: number,
    fz: number,
    rotY: number,
    variant: 'shinobi' | 'mecha' | 'neko'
  ): FigurineHandle => {
    const figGrp = new THREE.Group();
    figGrp.position.set(fx, TABLE_Y, fz);
    figGrp.rotation.y = rotY;

    const skinMat = new THREE.MeshStandardMaterial({ color: '#f3d4be', roughness: 0.58, metalness: 0.02 });
    const plinthRingMat = new THREE.MeshStandardMaterial({ color: '#272a33', roughness: 0.45, metalness: 0.4 });
    const baseRadius = variant === 'neko' ? 0.042 : 0.047;

    // Two-stepped collector pedestal base stays firmly planted on desk
    addShadowMesh(figGrp, new THREE.CylinderGeometry(baseRadius, baseRadius * 1.06, 0.01, 28), charcoalSteelMat, [
      0,
      0.005,
      0,
    ]);
    addShadowMesh(figGrp, new THREE.CylinderGeometry(baseRadius * 0.8, baseRadius * 0.84, 0.004, 28), plinthRingMat, [
      0,
      0.012,
      0,
    ]);

    const bodyPivot = new THREE.Group();
    figGrp.add(bodyPivot);
    const headPivot = new THREE.Group();
    let accentPivot: THREE.Object3D | undefined;

    if (variant === 'shinobi') {
      const cloakMat = new THREE.MeshStandardMaterial({ color: '#1b1e29', roughness: 0.62, metalness: 0.15 });
      const scarfMat = new THREE.MeshStandardMaterial({ color: '#c43a44', roughness: 0.55, metalness: 0.05 });
      const hairMat = new THREE.MeshStandardMaterial({ color: '#11131a', roughness: 0.42, metalness: 0.25 });
      const eyeGlowMat = new THREE.MeshStandardMaterial({
        color: '#fde68a',
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 0.9,
        roughness: 0.25,
      });

      // Stance legs & cloak skirt
      addShadowMesh(bodyPivot, new THREE.CylinderGeometry(0.01, 0.012, 0.046, 12), cloakMat, [-0.013, 0.036, 0.002], [
        0,
        0,
        -0.08,
      ]);
      addShadowMesh(bodyPivot, new THREE.CylinderGeometry(0.01, 0.012, 0.046, 12), cloakMat, [0.013, 0.036, -0.002], [
        0,
        0,
        0.08,
      ]);
      // Torso & armored tunic
      addShadowMesh(bodyPivot, new THREE.CylinderGeometry(0.022, 0.028, 0.052, 16), cloakMat, [0, 0.078, 0]);
      // Flowing crimson scarf & tail pivot
      addShadowMesh(bodyPivot, new THREE.TorusGeometry(0.021, 0.007, 10, 20), scarfMat, [0, 0.102, 0], [Math.PI / 2, 0, 0]);
      const scarfPivot = new THREE.Group();
      scarfPivot.position.set(-0.018, 0.102, -0.014);
      addShadowMesh(scarfPivot, new THREE.BoxGeometry(0.018, 0.054, 0.006), scarfMat, [-0.004, -0.02, -0.008], [
        0.35,
        -0.25,
        0.22,
      ]);
      bodyPivot.add(scarfPivot);
      accentPivot = scarfPivot;

      // Arms
      addShadowMesh(bodyPivot, new THREE.CapsuleGeometry(0.007, 0.028, 6, 10), cloakMat, [-0.026, 0.084, 0.004], [
        -0.2,
        0,
        0.25,
      ]);
      addShadowMesh(bodyPivot, new THREE.CapsuleGeometry(0.007, 0.028, 6, 10), cloakMat, [0.026, 0.084, 0.004], [
        -0.35,
        0,
        -0.25,
      ]);
      // Head + spiky swept anime hair + eyes on headPivot
      headPivot.position.set(0, 0.114, 0);
      addShadowMesh(headPivot, new THREE.SphereGeometry(0.024, 18, 16), skinMat, [0, 0.014, 0.002]);
      addShadowMesh(headPivot, new THREE.SphereGeometry(0.0265, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat, [
        0,
        0.018,
        -0.003,
      ], [-0.25, 0, 0]);
      addShadowMesh(headPivot, new THREE.ConeGeometry(0.009, 0.032, 6), hairMat, [-0.016, 0.034, -0.012], [-0.5, 0, 0.45]);
      addShadowMesh(headPivot, new THREE.ConeGeometry(0.009, 0.034, 6), hairMat, [0.012, 0.037, -0.01], [-0.45, 0, -0.4]);
      addShadowMesh(headPivot, new THREE.ConeGeometry(0.008, 0.026, 6), hairMat, [0, 0.028, 0.018], [0.95, 0, 0.12]);
      addShadowMesh(headPivot, new THREE.BoxGeometry(0.007, 0.003, 0.003), eyeGlowMat, [-0.009, 0.012, 0.024]);
      addShadowMesh(headPivot, new THREE.BoxGeometry(0.007, 0.003, 0.003), eyeGlowMat, [0.009, 0.012, 0.024]);
      bodyPivot.add(headPivot);

      // Katana hilt strapped diagonally on back
      addShadowMesh(bodyPivot, new THREE.CylinderGeometry(0.0028, 0.0028, 0.092, 8), titaniumMat, [0.004, 0.102, -0.024], [
        0.15,
        0,
        -0.68,
      ]);
    } else if (variant === 'mecha') {
      const armorWhiteMat = new THREE.MeshStandardMaterial({ color: '#e8eef5', roughness: 0.32, metalness: 0.25 });
      const armorCobaltMat = new THREE.MeshStandardMaterial({ color: '#274690', roughness: 0.36, metalness: 0.32 });
      const crestGoldMat = new THREE.MeshStandardMaterial({ color: '#e2b24a', roughness: 0.26, metalness: 0.85 });
      const visorCyanMat = new THREE.MeshStandardMaterial({
        color: '#7dd3fc',
        emissive: new THREE.Color('#0ea5e9'),
        emissiveIntensity: 1.0,
        roughness: 0.2,
      });

      // Mecha armored legs & chest core
      addShadowMesh(bodyPivot, new THREE.BoxGeometry(0.018, 0.056, 0.02), armorWhiteMat, [-0.014, 0.042, 0], [0, 0, -0.05]);
      addShadowMesh(bodyPivot, new THREE.BoxGeometry(0.018, 0.056, 0.02), armorWhiteMat, [0.014, 0.042, 0], [0, 0, 0.05]);
      addShadowMesh(bodyPivot, new THREE.BoxGeometry(0.046, 0.048, 0.03), armorCobaltMat, [0, 0.092, 0]);
      addShadowMesh(bodyPivot, new THREE.BoxGeometry(0.04, 0.022, 0.032), armorWhiteMat, [0, 0.072, 0.002]);
      // Flared shoulder wing pylons (classic anime mecha silhouette)
      addShadowMesh(bodyPivot, new THREE.BoxGeometry(0.014, 0.048, 0.024), armorCobaltMat, [-0.031, 0.114, -0.002], [
        -0.1,
        0,
        0.22,
      ]);
      addShadowMesh(bodyPivot, new THREE.BoxGeometry(0.014, 0.048, 0.024), armorCobaltMat, [0.031, 0.114, -0.002], [
        -0.1,
        0,
        -0.22,
      ]);
      // Arms
      addShadowMesh(bodyPivot, new THREE.BoxGeometry(0.014, 0.044, 0.016), armorWhiteMat, [-0.031, 0.078, 0.005], [
        -0.18,
        0,
        0.14,
      ]);
      addShadowMesh(bodyPivot, new THREE.BoxGeometry(0.014, 0.044, 0.016), armorWhiteMat, [0.031, 0.078, 0.005], [
        -0.25,
        0,
        -0.14,
      ]);
      // Helmet head + cyan visor slit + V-fin crest on headPivot
      headPivot.position.set(0, 0.122, 0);
      addShadowMesh(headPivot, new THREE.BoxGeometry(0.032, 0.034, 0.034), armorWhiteMat, [0, 0.014, 0]);
      addShadowMesh(headPivot, new THREE.BoxGeometry(0.022, 0.007, 0.004), visorCyanMat, [0, 0.014, 0.017]);
      addShadowMesh(headPivot, new THREE.BoxGeometry(0.006, 0.03, 0.004), crestGoldMat, [-0.012, 0.034, 0.016], [
        0,
        0,
        0.58,
      ]);
      addShadowMesh(headPivot, new THREE.BoxGeometry(0.006, 0.03, 0.004), crestGoldMat, [0.012, 0.034, 0.016], [
        0,
        0,
        -0.58,
      ]);
      bodyPivot.add(headPivot);
    } else {
      // Neko-headset chibi hoodie desk figure
      const hoodieMat = new THREE.MeshStandardMaterial({ color: '#7c6fa6', roughness: 0.6, metalness: 0.04 });
      const silverHairMat = new THREE.MeshStandardMaterial({ color: '#d8dee9', roughness: 0.38, metalness: 0.16 });
      const pastelEarMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.45, metalness: 0.1 });

      addShadowMesh(bodyPivot, new THREE.CylinderGeometry(0.009, 0.011, 0.036, 12), charcoalSteelMat, [-0.011, 0.031, 0]);
      addShadowMesh(bodyPivot, new THREE.CylinderGeometry(0.009, 0.011, 0.036, 12), charcoalSteelMat, [0.011, 0.031, 0]);
      addShadowMesh(bodyPivot, new THREE.CylinderGeometry(0.02, 0.028, 0.046, 16), hoodieMat, [0, 0.068, 0]);
      addShadowMesh(bodyPivot, new THREE.CapsuleGeometry(0.0065, 0.022, 6, 10), hoodieMat, [-0.023, 0.072, 0.005], [
        -0.3,
        0,
        0.28,
      ]);
      addShadowMesh(bodyPivot, new THREE.CapsuleGeometry(0.0065, 0.022, 6, 10), hoodieMat, [0.023, 0.072, 0.005], [
        -0.3,
        0,
        -0.28,
      ]);
      // Oversized chibi anime head + silver hair + bangs + glossy eyes + neko-ear headset on headPivot
      headPivot.position.set(0, 0.098, 0);
      addShadowMesh(headPivot, new THREE.SphereGeometry(0.026, 18, 16), skinMat, [0, 0.016, 0.002]);
      addShadowMesh(headPivot, new THREE.SphereGeometry(0.0285, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.64), silverHairMat, [
        0,
        0.019,
        -0.002,
      ], [-0.15, 0, 0]);
      addShadowMesh(headPivot, new THREE.ConeGeometry(0.0075, 0.022, 6), silverHairMat, [-0.011, 0.031, 0.019], [
        0.95,
        0,
        0.22,
      ]);
      addShadowMesh(headPivot, new THREE.ConeGeometry(0.0075, 0.022, 6), silverHairMat, [0.011, 0.031, 0.019], [
        0.95,
        0,
        -0.22,
      ]);
      const chibiEyeMat = new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: new THREE.Color('#7e22ce'),
        emissiveIntensity: 0.75,
        roughness: 0.2,
      });
      addShadowMesh(headPivot, new THREE.BoxGeometry(0.006, 0.005, 0.003), chibiEyeMat, [-0.009, 0.014, 0.026]);
      addShadowMesh(headPivot, new THREE.BoxGeometry(0.006, 0.005, 0.003), chibiEyeMat, [0.009, 0.014, 0.026]);
      addShadowMesh(headPivot, new THREE.TorusGeometry(0.029, 0.004, 8, 20, Math.PI), charcoalSteelMat, [0, 0.019, 0]);
      addShadowMesh(headPivot, new THREE.ConeGeometry(0.0085, 0.018, 4), pastelEarMat, [-0.021, 0.047, 0.002], [
        0,
        0,
        0.34,
      ]);
      addShadowMesh(headPivot, new THREE.ConeGeometry(0.0085, 0.018, 4), pastelEarMat, [0.021, 0.047, 0.002], [
        0,
        0,
        -0.34,
      ]);
      bodyPivot.add(headPivot);
    }

    root.add(figGrp);
    return { bodyPivot, headPivot, accentPivot };
  };

  const shinobiFig = buildAnimeFigurine(-0.86, 0.02, 0.42, 'shinobi');
  const mechaFig = buildAnimeFigurine(0.86, 0.08, -0.48, 'mecha');
  const nekoFig = buildAnimeFigurine(-0.68, -0.01, 0.3, 'neko');

  // 10g. Matte Stoneware Coffee Mug on Walnut Coaster (far left-front corner)
  const mugGrp = new THREE.Group();
  mugGrp.position.set(-0.81, TABLE_Y, 0.29);
  addShadowMesh(mugGrp, new THREE.CylinderGeometry(0.052, 0.052, 0.006, 24), walnutMat, [0, 0.003, 0]);
  addShadowMesh(mugGrp, new THREE.CylinderGeometry(0.039, 0.036, 0.084, 24), ceramicCreamMat, [0, 0.048, 0]);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0048, 10, 20, Math.PI), ceramicCreamMat);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.038, 0.05, 0);
  handle.castShadow = true;
  mugGrp.add(handle);
  const espresso = new THREE.Mesh(
    new THREE.CircleGeometry(0.034, 20),
    new THREE.MeshStandardMaterial({ color: '#2b1b12', roughness: 0.22, metalness: 0.05 })
  );
  espresso.rotation.x = -Math.PI / 2;
  espresso.position.y = 0.086;
  mugGrp.add(espresso);
  root.add(mugGrp);

  // 10h. EDC Walnut Valet Catchall Tray & Wireless Earbuds Case (mid-left front edge)
  const edcGrp = new THREE.Group();
  edcGrp.position.set(-0.82, TABLE_Y, 0.15);
  edcGrp.rotation.y = 0.18;
  addShadowMesh(edcGrp, new THREE.BoxGeometry(0.11, 0.01, 0.072), walnutMat, [0, 0.005, 0]);
  addShadowMesh(edcGrp, new THREE.BoxGeometry(0.096, 0.004, 0.058), feltMatColor, [0, 0.011, 0]);
  addShadowMesh(edcGrp, new THREE.BoxGeometry(0.042, 0.022, 0.028), ceramicCreamMat, [-0.02, 0.023, 0], [0, 0.2, 0]);
  addShadowMesh(edcGrp, new THREE.CylinderGeometry(0.012, 0.012, 0.008, 16), brushedBrassMat, [0.024, 0.017, 0.004]);
  root.add(edcGrp);

  // 10i. Brushed Brass Kinetic Octahedron Prism Sculpture (left mid-back desk artifact)
  addShadowMesh(root, new THREE.BoxGeometry(0.074, 0.016, 0.074), charcoalSteelMat, [
    -0.75,
    TABLE_Y + 0.008,
    -0.13,
  ]);
  const brassPrism = addShadowMesh(
    root,
    new THREE.OctahedronGeometry(0.036, 0),
    brushedBrassMat,
    [-0.75, TABLE_Y + 0.056, -0.13],
    [0.35, 0.6, 0.2]
  );

  // 10j. Desktop Hi-Fi Studio DAC / Headphone Amp Box (right-mid desk beside iPhone & ECHO)
  const dacGrp = new THREE.Group();
  dacGrp.position.set(0.56, TABLE_Y, 0.0);
  dacGrp.rotation.y = -0.16;
  addShadowMesh(dacGrp, new THREE.BoxGeometry(0.105, 0.028, 0.072), charcoalSteelMat, [0, 0.014, 0]);
  addShadowMesh(dacGrp, new THREE.CylinderGeometry(0.012, 0.013, 0.014, 24), brushedBrassMat, [0.026, 0.015, 0.038], [
    Math.PI / 2,
    0,
    0,
  ]);
  addShadowMesh(
    dacGrp,
    new THREE.BoxGeometry(0.024, 0.004, 0.003),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.85,
    }),
    [-0.026, 0.015, 0.037]
  );
  root.add(dacGrp);

  // 10k. Stacked Hardcover Monographs + Brass Paperweight Sphere (behind right-edge Mecha Figure, beside Globe)
  const stackGrp = new THREE.Group();
  stackGrp.position.set(0.88, TABLE_Y, -0.05);
  stackGrp.rotation.y = -0.22;
  addShadowMesh(
    stackGrp,
    new THREE.BoxGeometry(0.135, 0.016, 0.095),
    new THREE.MeshStandardMaterial({ color: '#2b394a', roughness: 0.78 }),
    [0, 0.008, 0]
  );
  addShadowMesh(
    stackGrp,
    new THREE.BoxGeometry(0.122, 0.014, 0.086),
    new THREE.MeshStandardMaterial({ color: '#7b4f3a', roughness: 0.78 }),
    [0.004, 0.023, 0],
    [0, 0.14, 0]
  );
  addShadowMesh(stackGrp, new THREE.SphereGeometry(0.014, 16, 14), brushedBrassMat, [0.022, 0.044, 0.01]);
  root.add(stackGrp);

  // 10l. Machined Pen Holder + Stylus Pens next to Notebook
  const penCupGrp = new THREE.Group();
  penCupGrp.position.set(0.88, TABLE_Y, 0.25);
  addShadowMesh(penCupGrp, new THREE.CylinderGeometry(0.032, 0.03, 0.086, 24), charcoalSteelMat, [0, 0.043, 0]);
  addShadowMesh(penCupGrp, new THREE.CylinderGeometry(0.0035, 0.0035, 0.125, 10), brushedBrassMat, [-0.008, 0.076, 0.005], [
    0.16,
    0,
    0.2,
  ]);
  addShadowMesh(penCupGrp, new THREE.CylinderGeometry(0.004, 0.004, 0.132, 10), titaniumMat, [0.009, 0.078, -0.004], [
    -0.14,
    0,
    -0.18,
  ]);
  root.add(penCupGrp);

  const updateAmbient = (
    elapsedSec: number,
    lampRamp: number,
    entranceActivity = 0,
    reducedMotion = false
  ) => {
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;

    secondHandPivot.rotation.z = -(sec / 60) * Math.PI * 2;
    minuteHandPivot.rotation.z = -(min / 60) * Math.PI * 2;
    hourHandPivot.rotation.z = -(hr / 12) * Math.PI * 2;

    if (!reducedMotion) {
      // Gentle organic air-current sway across floor & tabletop plant canopies
      plantCanopyGroup.rotation.z = Math.sin(elapsedSec * 0.72) * 0.01;
      plantCanopyGroup.rotation.x = Math.cos(elapsedSec * 0.56) * 0.007;
      leftDeskPlantCanopy.rotation.z = Math.sin(elapsedSec * 0.9 + 0.8) * 0.014;
      rightDeskPlantCanopy.rotation.z = Math.cos(elapsedSec * 0.82 + 1.4) * 0.014;

      // Smooth kinetic turn + float on brass desk prism artifact
      brassPrism.rotation.y = 0.6 + elapsedSec * 0.28;
      brassPrism.position.y = TABLE_Y + 0.056 + Math.sin(elapsedSec * 1.45) * 0.0025;

      // Subtle living idle animations across the 3 collectible anime figures (no glow/glitter)
      shinobiFig.bodyPivot.rotation.z = Math.sin(elapsedSec * 1.35) * 0.026;
      shinobiFig.headPivot.rotation.y = Math.cos(elapsedSec * 0.95) * 0.075;
      if (shinobiFig.accentPivot) {
        shinobiFig.accentPivot.rotation.z = Math.sin(elapsedSec * 2.2) * 0.1;
        shinobiFig.accentPivot.rotation.x = Math.cos(elapsedSec * 1.8) * 0.06;
      }

      mechaFig.headPivot.rotation.y = Math.sin(elapsedSec * 0.85 + 1.1) * 0.16;
      mechaFig.bodyPivot.scale.y = 1 + Math.sin(elapsedSec * 1.7) * 0.014;

      nekoFig.bodyPivot.position.y = Math.max(0, Math.sin(elapsedSec * 2.5)) * 0.0035;
      nekoFig.headPivot.rotation.z = Math.sin(elapsedSec * 1.95 + 0.4) * 0.075;
      nekoFig.headPivot.rotation.y = Math.cos(elapsedSec * 1.15) * 0.11;
    } else {
      brassPrism.position.y = TABLE_Y + 0.056;
    }

    // Primary warm tungsten tripod lamp + subtle cool TV wall-wash rim glow
    const clampedRamp = Math.max(0, Math.min(1, lampRamp));
    shadeMat.emissiveIntensity = 0.72 + clampedRamp * 0.62;
    warmLamp.intensity = 1.4 + clampedRamp * 2.4;
    lampSpot.intensity = 6.5 + clampedRamp * 9.5;
    tvBiasLight.intensity = 0.22 + clampedRamp * 0.32 + Math.max(0, entranceActivity) * 0.12;
  };

  const dispose = () => {
    // Textures managed by caller studioTextures cleanup
  };

  // Seed initial hand angle & lamp glow right before first render
  updateAmbient(0, 0, 0);

  return { root, updateAmbient, dispose };
}
