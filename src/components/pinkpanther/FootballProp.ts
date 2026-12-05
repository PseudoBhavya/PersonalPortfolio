import * as THREE from 'three';

export interface FootballHandle {
  group: THREE.Group;
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  dispose: () => void;
}

/**
 * Generates a crisp classic pentagon/hexagon soccer ball CanvasTexture without external assets.
 */
function createSoccerTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Matte off-white leather base
  ctx.fillStyle = '#f2f4f8';
  ctx.fillRect(0, 0, w, h);

  // Crisp black pentagons with subtle radiating hexagon panel seams
  const drawPentagonPanel = (cx: number, cy: number, r: number) => {
    ctx.strokeStyle = '#b4bcc9';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * (r * 2.15), cy + Math.sin(a) * (r * 2.15));
      ctx.stroke();
    }

    ctx.fillStyle = '#181a20';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  const rows = [34, 96, 158, 220];
  rows.forEach((cy, rowIdx) => {
    const offset = rowIdx % 2 === 0 ? 32 : 68;
    for (let cx = offset; cx < w; cx += 96) {
      drawPentagonPanel(cx, cy, 18);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Creates a lightweight 3D soccer ball positioned just above Pink Panther's head crown.
 */
export function createFootballProp(headTopLocalY: number, maxAniso: number): FootballHandle {
  const group = new THREE.Group();
  group.name = 'PinkyFootballGroup';

  const radius = 0.095;
  const basePos = new THREE.Vector3(0.01, headTopLocalY + radius + 0.032, 0.015);
  group.position.copy(basePos);

  const tex = createSoccerTexture(maxAniso);
  const geo = new THREE.SphereGeometry(radius, 24, 18);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.52,
    metalness: 0.04,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'PinkyFootballMesh';
  group.add(mesh);

  return {
    group,
    mesh,
    basePos,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}
