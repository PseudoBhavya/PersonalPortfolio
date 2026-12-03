export type Desk3DObjectId =
  | 'projects'
  | 'profile'
  | 'headphones'
  | 'keyboard'
  | 'rubiks-cube'
  | 'globe'
  | 'controller'
  | 'notebook'
  | 'phone-fold'
  | 'mouse'
  | 'phone';

export interface Desk3DObjectSpec {
  id: Desk3DObjectId;
  modelUrl: string;
  label: string;
  targetPanelId?: string;
  /** Target largest X width on the 1.93m table (meters) */
  targetWidth: number;
  /** Table-top placement relative to table center (meters) */
  position: { x: number; z: number; yOffset?: number };
  /** Baked orientation applied before centering bottom at y=0 (radians) */
  rotation: { x: number; y: number; z: number };
  /** Normalized offset from object center for the projected resting diamond marker */
  markerOffsetY?: number;
  /** Screen pixel Y offset from object anchor for the hover label */
  labelOffsetY?: number;
  /** Freeze built-in GLTF AnimationClip at a specific timestamp in seconds */
  staticAnimTime?: number;
}

export const ROOM_MODEL_URL = '/models/desk/room.glb';
export const TABLE_MODEL_URL = '/models/desk/table.glb';

/**
 * Exact tabletop Y coordinate of modern_table.glb when table legs rest at y = 0.
 */
export const TABLE_TOP_Y = 0.78;

/**
 * All 11 front-facing 3D objects arranged cleanly on modern_table.glb,
 * matching the bright reference layout plus earlier desk items (keyboard, etc.).
 */
export const DESK_3D_OBJECTS: Desk3DObjectSpec[] = [
  {
    id: 'projects',
    modelUrl: '/models/desk/monitor.glb',
    label: 'Curved Monitor',
    targetPanelId: 'projects',
    targetWidth: 0.80,
    position: { x: 0.0, z: -0.29 },
    rotation: { x: 0, y: -Math.PI / 2, z: 0 },
    markerOffsetY: 0.22,
    labelOffsetY: -180,
  },
  {
    id: 'profile',
    modelUrl: '/models/desk/laptop.glb',
    label: 'MacBook Air',
    targetPanelId: 'laptop',
    targetWidth: 0.43,
    position: { x: -0.66, z: 0.01 },
    rotation: { x: 0, y: 0.34, z: 0 },
    markerOffsetY: 0.14,
    labelOffsetY: 100,
  },
  {
    id: 'headphones',
    modelUrl: '/models/desk/headphones.glb',
    label: 'Headphones',
    targetPanelId: 'ambient-sound',
    targetWidth: 0.27,
    position: { x: 0.59, z: -0.20 },
    rotation: { x: 0, y: -0.24, z: 0 },
    markerOffsetY: 0.18,
    labelOffsetY: 110,
  },
  {
    id: 'keyboard',
    modelUrl: '/models/desk/keyboard.glb',
    label: 'Keyboard',
    targetPanelId: 'basketball',
    targetWidth: 0.49,
    position: { x: -0.02, z: 0.24 },
    rotation: { x: 0, y: 0, z: 0 },
    markerOffsetY: 0.032,
    labelOffsetY: 42,
  },
  {
    id: 'rubiks-cube',
    modelUrl: '/models/rubiks_cube.glb',
    label: "Rubik's Cube",
    targetPanelId: 'rubiks-cube',
    targetWidth: 0.118,
    position: { x: -0.31, z: -0.04 },
    rotation: { x: 0, y: -0.52, z: 0 },
    markerOffsetY: 0.06,
    labelOffsetY: 42,
  },
  {
    id: 'globe',
    modelUrl: '/models/desk/globe.glb',
    label: 'Desk Globe',
    targetPanelId: 'globe',
    targetWidth: 0.26,
    position: { x: 0.81, z: -0.20 },
    rotation: { x: 0, y: -0.22, z: 0 },
    markerOffsetY: 0.19,
    labelOffsetY: 104,
  },
  {
    id: 'controller',
    modelUrl: '/models/desk/controller.glb',
    label: 'PS5 Controller',
    targetPanelId: 'basketball',
    targetWidth: 0.22,
    position: { x: -0.02, z: -0.01 },
    rotation: { x: Math.PI * 0.42, y: Math.PI, z: 0 },
    markerOffsetY: 0.064,
    labelOffsetY: 42,
  },
  {
    id: 'notebook',
    modelUrl: '/models/desk/notebook.glb',
    label: 'Notebook',
    targetPanelId: 'notebook',
    targetWidth: 0.34,
    position: { x: 0.72, z: 0.19 },
    rotation: { x: 0, y: -0.10, z: 0 },
    markerOffsetY: 0.03,
    labelOffsetY: 42,
  },
  // Tabletop companions from the 3D Objects showcase
  {
    id: 'phone',
    modelUrl: '/models/desk/phone.glb',
    label: 'iPhone 16',
    targetWidth: 0.11,
    position: { x: -0.45, z: 0.25 },
    rotation: { x: Math.PI / 2, y: 0.22, z: 0 },
  },
  {
    id: 'phone-fold',
    modelUrl: '/models/desk/phone_fold.glb',
    label: 'iPhone Duo Fold',
    targetWidth: 0.22,
    position: { x: 0.31, z: -0.03 },
    rotation: { x: -1.02, y: -0.22, z: 0 },
    staticAnimTime: 0,
  },
  {
    id: 'mouse',
    modelUrl: '/models/desk/mouse.glb',
    label: 'Mouse',
    targetWidth: 0.112,
    position: { x: 0.36, z: 0.23 },
    rotation: { x: 0, y: -0.22, z: 0 },
  },
];
