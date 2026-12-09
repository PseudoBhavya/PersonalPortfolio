import * as THREE from 'three';

export interface CrystalLogoSpec {
  id: string;
  label: string;
  brandColor: string;
  secondaryColor?: string;
  svgPath?: string;
  kind: 'path' | 'twotone-python' | 'gemini' | 'ts-badge' | 'js-badge' | 'cpp' | 'java' | 'aws' | 'kotlin' | 'json';
}

const LOGOS_BY_CATEGORY: Record<string, CrystalLogoSpec[]> = {
  frontend: [
    {
      id: 'react',
      label: 'React',
      brandColor: '#61DAFB',
      kind: 'path',
      svgPath:
        'M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z',
    },
    { id: 'typescript', label: 'TypeScript', brandColor: '#3178C6', kind: 'ts-badge' },
    {
      id: 'tailwind',
      label: 'Tailwind CSS',
      brandColor: '#06B6D4',
      kind: 'path',
      svgPath:
        'M12.001,4.8c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 C13.666,10.618,15.027,12,18.001,12c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C16.337,6.182,14.976,4.8,12.001,4.8z M6.001,12c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 c1.177,1.194,2.538,2.576,5.512,2.576c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C10.337,13.382,8.976,12,6.001,12z',
    },
    {
      id: 'nextjs',
      label: 'Next.js',
      brandColor: '#FFFFFF',
      kind: 'path',
      svgPath:
        'M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z',
    },
    {
      id: 'threejs',
      label: 'Three.js',
      brandColor: '#34D399',
      kind: 'path',
      svgPath:
        'M.38 0a.268.268 0 0 0-.256.332l2.894 11.716a.268.268 0 0 0 .01.04l2.89 11.708a.268.268 0 0 0 .447.128L23.802 7.15a.268.268 0 0 0-.112-.45l-5.784-1.667a.268.268 0 0 0-.123-.035L6.38 1.715a.268.268 0 0 0-.144-.04L.456.01A.268.268 0 0 0 .38 0zm.374.654L5.71 2.08 1.99 5.664zM6.61 2.34l4.864 1.4-3.65 3.515zm-.522.12l1.217 4.926-4.877-1.4zm6.28 1.538l4.878 1.404-3.662 3.53zm-.52.13l1.208 4.9-4.853-1.392zm6.3 1.534l4.947 1.424-3.715 3.574zm-.524.12l1.215 4.926-4.876-1.398zm-15.432.696l4.964 1.424-3.726 3.586zM8.047 8.15l4.877 1.4-3.66 3.527zm-.518.137l1.236 5.017-4.963-1.432zm6.274 1.535l4.965 1.425-3.73 3.586zm-.52.127l1.235 5.012-4.958-1.43zm-9.63 2.438l4.873 1.406-3.656 3.523zm5.854 1.687l4.863 1.403-3.648 3.51zm-.54.04l1.214 4.927-4.875-1.4zm-3.896 4.02l5.037 1.442-3.782 3.638z',
    },
  ],
  backend: [
    {
      id: 'nodejs',
      label: 'Node.js',
      brandColor: '#5FA04E',
      kind: 'path',
      svgPath:
        'M11.998,24c-0.321,0-0.641-0.084-0.922-0.247l-2.936-1.737c-0.438-0.245-0.224-0.332-0.08-0.383 c0.585-0.203,0.703-0.25,1.328-0.604c0.065-0.037,0.151-0.023,0.218,0.017l2.256,1.339c0.082,0.045,0.197,0.045,0.272,0l8.795-5.076 c0.082-0.047,0.134-0.141,0.134-0.238V6.921c0-0.099-0.053-0.192-0.137-0.242l-8.791-5.072c-0.081-0.047-0.189-0.047-0.271,0 L3.075,6.68C2.99,6.729,2.936,6.825,2.936,6.921v10.15c0,0.097,0.054,0.189,0.139,0.235l2.409,1.392 c1.307,0.654,2.108-0.116,2.108-0.89V7.787c0-0.142,0.114-0.253,0.256-0.253h1.115c0.139,0,0.255,0.112,0.255,0.253v10.021 c0,1.745-0.95,2.745-2.604,2.745c-0.508,0-0.909,0-2.026-0.551L2.28,18.675c-0.57-0.329-0.922-0.945-0.922-1.604V6.921 c0-0.659,0.353-1.275,0.922-1.603l8.795-5.082c0.557-0.315,1.296-0.315,1.848,0l8.794,5.082c0.57,0.329,0.924,0.944,0.924,1.603 v10.15c0,0.659-0.354,1.273-0.924,1.604l-8.794,5.078C12.643,23.916,12.324,24,11.998,24z',
    },
    {
      id: 'spring',
      label: 'Spring Boot',
      brandColor: '#6DB33F',
      kind: 'path',
      svgPath:
        'M21.9 4.5a11.9 11.9 0 0 1-1.9 3.6c.4.8.6 1.7.6 2.7 0 5.5-4.7 10-10.5 10-1.6 0-3.1-.3-4.5-1a10.4 10.4 0 0 1-3.1-2.5c-.6-.7-.1-1.7.8-1.7 2.8 0 5.6-1.1 7.6-3.1 2-2 3.1-4.8 3.1-7.6 0-.9 1-1.4 1.7-.8 2.2 1.8 4.4 2.1 6.2.4ZM12 2a10 10 0 1 0 10 10h-2A8 8 0 1 1 12 4V2Z',
    },
    {
      id: 'fastapi',
      label: 'FastAPI',
      brandColor: '#009688',
      kind: 'path',
      svgPath:
        'M12 0C5.375 0 0 5.375 0 12s5.375 12 12 12 12-5.375 12-12S18.625 0 12 0zm-.625 5.458l6.875 6.875-5.625.001v6.208l-6.875-6.875 5.625-.001V5.458z',
    },
  ],
  database: [
    {
      id: 'postgresql',
      label: 'PostgreSQL',
      brandColor: '#336791',
      kind: 'path',
      svgPath:
        'M23.5594 14.7228a.5269.5269 0 0 0-.0563-.1191c-.139-.2632-.4768-.3418-1.0074-.2321-1.6533.3411-2.2935.1312-2.5256-.0191 1.342-2.0482 2.445-4.522 3.0411-6.8297.2714-1.0507.7982-3.5237.1222-4.7316a1.5641 1.5641 0 0 0-.1509-.235C21.6931.9086 19.8007.0248 17.5099.0005c-1.4947-.0158-2.7705.3461-3.1161.4794a9.449 9.449 0 0 0-.5159-.0816 8.044 8.044 0 0 0-1.3114-.1278c-1.1822-.0184-2.2038.2642-3.0498.8406-.8573-.3211-4.7888-1.645-7.2219.0788C.9359 2.1526.3086 3.8733.4302 6.3043c.0409.818.5069 3.334 1.2423 5.7436.4598 1.5065.9387 2.7019 1.4334 3.582.553.9942 1.1259 1.5933 1.7143 1.7895.4474.1491 1.1327.1441 1.8581-.7279.8012-.9635 1.5903-1.8258 1.9446-2.2069.4351.2355.9064.3625 1.39.3772-.2472.3054-.3389.4302-.4094.5197-1.5002.7443-.3102.064-1.1344.2339-1.1464.8115-.0025.1224.0329.2309.0919.3268.2269.4231.9216.6097 1.015.6331 1.3345.3335 2.5044.092 3.3714-.6787-.017 2.231.0775 4.4174.3454 5.0874.2212.5529.7618 1.9045 2.4692 1.9043.2505 0 .5263-.0291.8296-.0941 1.7819-.3821 2.5557-1.1696 2.855-2.9059.1503-.8707.4016-2.8753.5388-4.1012.0169-.0703.0357-.1207.057-.1362.0007-.0005.0697-.0471.4272.0307l.2539.0223.0149.001c.8468.0384 1.9114-.1426 2.5312-.4308.6438-.2988 1.8057-1.0323 1.5951-1.6698z',
    },
    { id: 'mysql', label: 'MySQL', brandColor: '#00758F', secondaryColor: '#F29111', kind: 'json' },
  ],
  'ai-ml': [
    { id: 'gemini', label: 'Gemini AI', brandColor: '#8E75FF', kind: 'gemini' },
    { id: 'python-cv', label: 'Python & CV', brandColor: '#3776AB', secondaryColor: '#FFD43B', kind: 'twotone-python' },
  ],
  'devops-cloud': [
    { id: 'aws', label: 'AWS', brandColor: '#FF9900', kind: 'aws' },
    {
      id: 'docker',
      label: 'Docker',
      brandColor: '#2496ED',
      kind: 'path',
      svgPath:
        'M13.98 11.08h2.12v-1.9h-2.12v1.9zm-2.9 0h2.13v-1.9h-2.13v1.9zm-2.85 0h2.12v-1.9H8.23v1.9zm-2.88 0h2.12v-1.9H5.35v1.9zm8.63-2.67h2.12V6.5h-2.12v1.91zm-2.9 0h2.13V6.5h-2.13v1.91zm-2.85 0h2.12V6.5H8.23v1.91zm2.85-2.66h2.13V3.85h-2.13v1.9zm12.35 6.08c-.47-.31-1.56-.42-2.4-.26-.1-.76-.53-1.43-1.31-2l-.44-.3-.31.43c-.4.58-.52 1.55-.46 2.18.04.47.19.95.44 1.31-.64.35-1.4.43-2.16.43H.6l-.05.45c-.15 1.43.1 2.86.75 4.1 1 1.9 2.75 3.12 5.02 3.55.97.18 2 .22 3.04.12 2.48-.24 4.86-1.2 6.72-2.93 1.7-1.6 2.8-3.65 3.32-5.73.82.02 1.67-.19 2.12-.83l.23-.35-.32-.22z',
    },
    {
      id: 'github',
      label: 'GitHub',
      brandColor: '#FFFFFF',
      kind: 'path',
      svgPath:
        'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
    },
  ],
  languages: [
    { id: 'python', label: 'Python', brandColor: '#3776AB', secondaryColor: '#FFD43B', kind: 'twotone-python' },
    { id: 'java', label: 'Java', brandColor: '#ED8B00', secondaryColor: '#5382A1', kind: 'java' },
    { id: 'javascript', label: 'JavaScript', brandColor: '#F7DF1E', kind: 'js-badge' },
    { id: 'typescript', label: 'TypeScript', brandColor: '#3178C6', kind: 'ts-badge' },
    { id: 'cpp', label: 'C++', brandColor: '#00599C', kind: 'cpp' },
    { id: 'kotlin', label: 'Kotlin', brandColor: '#7F52FF', kind: 'kotlin' },
  ],
};

export function pickCategoryCrystalLogo(categoryId: string, indexOffset = 0): CrystalLogoSpec {
  const list = LOGOS_BY_CATEGORY[categoryId] ?? LOGOS_BY_CATEGORY.frontend;
  return list[Math.abs(indexOffset) % list.length];
}

/**
 * Generates a luminous 512x512 RGBA circular core medallion with the real full-color
 * vector emblem for suspending inside crystal_ball.glb.
 */
export function buildCrystalCoreLogoTexture(spec: CrystalLogoSpec): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const mid = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Soft glowing spherical core aura
  const halo = ctx.createRadialGradient(mid, mid, size * 0.08, mid, mid, size * 0.48);
  halo.addColorStop(0, `${spec.brandColor}55`);
  halo.addColorStop(0.58, `${spec.brandColor}24`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mid, mid, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Inner frosted dark energy disk so logo reads crisply in crystal glass
  ctx.fillStyle = 'rgba(10, 14, 24, 0.72)';
  ctx.beginPath();
  ctx.arc(mid, mid, size * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = `${spec.brandColor}88`;
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = `${spec.brandColor}cc`;
  ctx.shadowBlur = 18;

  if (spec.kind === 'path' && spec.svgPath) {
    const scale = 9.2;
    ctx.translate(mid - 12 * scale, mid - 12 * scale);
    ctx.scale(scale, scale);
    ctx.fillStyle = spec.brandColor;
    ctx.fill(new Path2D(spec.svgPath));
  } else if (spec.kind === 'twotone-python') {
    const scale = 9.0;
    ctx.translate(mid - 12 * scale, mid - 12 * scale);
    ctx.scale(scale, scale);
    // Blue upper snake
    ctx.fillStyle = '#3776AB';
    ctx.fill(
      new Path2D(
        'M11.858 0c-.978.005-1.913.088-2.736.234C6.7.662 6.26 1.558 6.26 3.21v2.182h5.725v.727H4.111c-1.664 0-3.121 1-3.577 2.903-.526 2.181-.549 3.542 0 5.82.407 1.694 1.379 2.902 3.043 2.902h1.969v-2.616c0-1.89 1.635-3.557 3.576-3.557h5.72c1.591 0 2.862-1.31 2.862-2.91v-5.45c0-1.553-1.309-2.718-2.863-2.977A18 18 0 0 0 11.858 0M8.762 1.755c.591 0 1.074.491 1.074 1.095 0 .601-.483 1.087-1.074 1.087A1.08 1.08 0 0 1 7.688 2.85c0-.604.48-1.095 1.074-1.095'
      )
    );
    // Yellow lower snake
    ctx.fillStyle = '#FFD43B';
    ctx.fill(
      new Path2D(
        'M18.418 6.119v2.543c0 1.971-1.671 3.63-3.577 3.63H9.122c-1.566 0-2.862 1.34-2.862 2.91v5.452c0 1.551 1.349 2.464 2.862 2.91 1.813.532 3.55.628 5.72 0 1.44-.418 2.862-1.258 2.862-2.91V18.47h-5.719v-.727h8.582c1.664 0 2.284-1.16 2.862-2.903.598-1.793.573-3.518 0-5.819-.41-1.656-1.196-2.903-2.862-2.903zm-3.216 13.807a1.08 1.08 0 0 1 1.074 1.088c0 .604-.48 1.094-1.074 1.094-.592 0-1.075-.49-1.075-1.094 0-.601.483-1.088 1.075-1.088'
      )
    );
  } else if (spec.kind === 'gemini') {
    const scale = 9.4;
    ctx.translate(mid - 12 * scale, mid - 12 * scale);
    ctx.scale(scale, scale);
    const grad = ctx.createLinearGradient(0, 0, 24, 24);
    grad.addColorStop(0, '#4285F4');
    grad.addColorStop(0.5, '#9B72CB');
    grad.addColorStop(1, '#F472B6');
    ctx.fillStyle = grad;
    ctx.fill(
      new Path2D(
        'M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81'
      )
    );
  } else if (spec.kind === 'ts-badge' || spec.kind === 'js-badge') {
    const isTs = spec.kind === 'ts-badge';
    ctx.fillStyle = isTs ? '#3178C6' : '#F7DF1E';
    ctx.beginPath();
    ctx.roundRect(mid - 98, mid - 98, 196, 196, 26);
    ctx.fill();
    ctx.fillStyle = isTs ? '#FFFFFF' : '#111827';
    ctx.font = '900 108px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isTs ? 'TS' : 'JS', mid + 8, mid + 14);
  } else if (spec.kind === 'cpp') {
    ctx.fillStyle = '#00599C';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const x = mid + Math.cos(a) * 112;
      const y = mid + Math.sin(a) * 112;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 84px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('C++', mid, mid + 6);
  } else if (spec.kind === 'kotlin') {
    const grad = ctx.createLinearGradient(mid - 92, mid - 92, mid + 92, mid + 92);
    grad.addColorStop(0, '#E44857');
    grad.addColorStop(0.5, '#C711E1');
    grad.addColorStop(1, '#7F52FF');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(mid - 88, mid - 88);
    ctx.lineTo(mid + 88, mid - 88);
    ctx.lineTo(mid, mid);
    ctx.lineTo(mid + 88, mid + 88);
    ctx.lineTo(mid - 88, mid + 88);
    ctx.closePath();
    ctx.fill();
  } else if (spec.kind === 'java') {
    ctx.fillStyle = '#ED8B00';
    ctx.beginPath();
    ctx.roundRect(mid - 64, mid - 12, 114, 86, [8, 8, 42, 42]);
    ctx.fill();
    ctx.strokeStyle = '#ED8B00';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(mid + 52, mid + 24, 24, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.strokeStyle = '#5382A1';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mid - 22, mid - 32);
    ctx.quadraticCurveTo(mid - 38, mid - 64, mid - 14, mid - 88);
    ctx.moveTo(mid + 12, mid - 32);
    ctx.quadraticCurveTo(mid - 4, mid - 64, mid + 18, mid - 88);
    ctx.stroke();
  } else if (spec.kind === 'aws') {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 84px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('aws', mid, mid - 16);
    ctx.strokeStyle = '#FF9900';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mid - 78, mid + 32);
    ctx.quadraticCurveTo(mid, mid + 72, mid + 76, mid + 30);
    ctx.stroke();
  } else {
    // JSON / SQL colorized emblem
    ctx.fillStyle = spec.brandColor;
    ctx.font = '900 82px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.id === 'mysql' ? 'SQL' : '{ }', mid, mid + 4);
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
