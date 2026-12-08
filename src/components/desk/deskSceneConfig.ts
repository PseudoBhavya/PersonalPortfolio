export type Desk3DObjectId =
  | 'projects'
  | 'profile'
  | 'headphones'
  | 'keyboard'
  | 'rubiks-cube'
  | 'globe'
  | 'controller'
  | 'notebook'
  | 'echo'
  | 'mouse'
  | 'phone'
  | 'speaker-left'
  | 'speaker-right';

export interface Desk3DObjectSpec {
  id: Desk3DObjectId;
  modelUrl: string;
  label: string;
  targetPanelId?: string;
  /** Target largest X width on the 1.93m table or wall (meters) */
  targetWidth: number;
  /** World placement relative to table center (or wall mount when mountY is set) */
  position: { x: number; z: number; yOffset?: number };
  /** Absolute bottom world Y coordinate for wall-mounted objects like the 4K OLED TV */
  mountY?: number;
  /** Baked orientation applied before centering bottom at y=0 (radians) */
  rotation: { x: number; y: number; z: number };
  /** Normalized offset from object center for the projected resting diamond marker */
  markerOffsetY?: number;
  /** Screen pixel Y offset from object anchor for the hover label */
  labelOffsetY?: number;
  /** Freeze built-in GLTF AnimationClip at a specific timestamp in seconds */
  staticAnimTime?: number;
  /** Case-insensitive node/mesh names to strip before measuring bounds & displaying (e.g. TV legs) */
  stripNodeNames?: string[];
}

export const ROOM_MODEL_URL = '/models/desk/room.glb';
export const TABLE_MODEL_URL = '/models/desk/table.glb';

/**
 * Exact tabletop Y coordinate of modern_table.glb when table legs rest at y = 0.
 */
export const TABLE_TOP_Y = 0.78;

/**
 * Updated bold-scale 3D studio desk layout:
 * - Wall-mounted 4K OLED TV (stands removed)
 * - Centered MacBook Air on riser stand flanked on left by Headphones -> Left Speaker
 * - Phone & Controller swapped (Phone tilted cleanly right-mid, Controller cradled left-front)
 * - Alexa / ECHO placed beside Desk Globe on right
 * - Larger Logitech Speakers (L/R), Keyboard, Logitech G203 Mouse facing computer
 */
export const DESK_3D_OBJECTS: Desk3DObjectSpec[] = [
  {
    id: 'projects',
    modelUrl: '/models/desk/sony_bravia_xr-77a80l_oled_tv.glb',
    label: '4K OLED TV',
    targetPanelId: 'projects',
    targetWidth: 1.28,
    mountY: 1.02,
    position: { x: 0.0, z: -0.905 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    markerOffsetY: 0.37,
    labelOffsetY: -165,
    stripNodeNames: ['layer 03', 'object_22', 'object_23', 'object_24', 'object_25'],
  },
  {
    id: 'profile',
    modelUrl: '/models/desk/laptop.glb',
    label: 'MacBook Air',
    targetPanelId: 'laptop',
    targetWidth: 0.45,
    position: { x: 0.0, z: -0.22, yOffset: 0.032 },
    rotation: { x: 0, y: 0.0, z: 0 },
    markerOffsetY: 0.16,
    labelOffsetY: 96,
  },
  {
    id: 'speaker-left',
    modelUrl: '/models/desk/logitech_audio_speaker.glb',
    label: 'Left Studio Speaker',
    targetWidth: 0.23,
    position: { x: -0.66, z: -0.22 },
    rotation: { x: 0, y: 0.26, z: 0 },
  },
  {
    id: 'headphones',
    modelUrl: '/models/desk/headphones_on_stand.glb',
    label: 'Headphones',
    targetPanelId: 'ambient-sound',
    targetWidth: 0.22,
    position: { x: -0.40, z: -0.18 },
    rotation: { x: 0, y: Math.PI / 2, z: 0 },
    markerOffsetY: 0.20,
    labelOffsetY: 110,
  },
  {
    id: 'speaker-right',
    modelUrl: '/models/desk/logitech_audio_speaker.glb',
    label: 'Right Studio Speaker',
    targetWidth: 0.23,
    position: { x: 0.31, z: -0.23 },
    rotation: { x: 0, y: -0.24, z: 0 },
  },
  {
    id: 'echo',
    modelUrl: '/models/desk/echo.glb',
    label: 'ECHO Smart Speaker',
    targetWidth: 0.195,
    position: { x: 0.57, z: -0.20 },
    rotation: { x: 0, y: -0.25, z: 0 },
  },
  {
    id: 'globe',
    modelUrl: '/models/desk/globe.glb',
    label: 'Desk Globe',
    targetPanelId: 'globe',
    targetWidth: 0.265,
    position: { x: 0.81, z: -0.23 },
    rotation: { x: 0, y: -0.24, z: 0 },
    markerOffsetY: 0.20,
    labelOffsetY: 100,
  },
  {
    id: 'keyboard',
    modelUrl: '/models/desk/logitech_keyboard_low_poly.glb',
    label: 'Keyboard',
    targetPanelId: 'basketball',
    targetWidth: 0.52,
    position: { x: -0.05, z: 0.21, yOffset: 0.004 },
    rotation: { x: 0, y: 0, z: 0 },
    markerOffsetY: 0.036,
    labelOffsetY: 42,
  },
  {
    id: 'mouse',
    modelUrl: '/models/desk/mouse_logitech_g203.glb',
    label: 'Mouse',
    targetWidth: 0.088,
    position: { x: 0.30, z: 0.22, yOffset: 0.004 },
    rotation: { x: 0, y: 0, z: 0 },
  },
  {
    id: 'rubiks-cube',
    modelUrl: '/models/rubiks_cube.glb',
    label: "Rubik's Cube",
    targetPanelId: 'rubiks-cube',
    targetWidth: 0.125,
    position: { x: -0.27, z: -0.01 },
    rotation: { x: 0, y: -0.45, z: 0 },
    markerOffsetY: 0.072,
    labelOffsetY: 42,
  },
  {
    id: 'phone',
    modelUrl: '/models/desk/phone.glb',
    label: 'iPhone 16',
    targetPanelId: 'smartphone',
    targetWidth: 0.105,
    position: { x: 0.41, z: 0.0, yOffset: 0.018 },
    rotation: { x: -0.30, y: -0.26, z: 0 },
    markerOffsetY: 0.115,
    labelOffsetY: 48,
  },
  {
    id: 'controller',
    modelUrl: '/models/desk/controller.glb',
    label: '90s Arcade Console',
    targetPanelId: 'arcade',
    targetWidth: 0.23,
    position: { x: -0.49, z: 0.21, yOffset: 0.03 },
    rotation: { x: Math.PI * 0.34, y: Math.PI + 0.24, z: 0 },
    markerOffsetY: 0.085,
    labelOffsetY: 42,
  },
  {
    id: 'notebook',
    modelUrl: '/models/desk/notebook.glb',
    label: 'Notebook',
    targetPanelId: 'notebook',
    targetWidth: 0.33,
    position: { x: 0.65, z: 0.20 },
    rotation: { x: 0, y: -0.14, z: 0 },
    markerOffsetY: 0.032,
    labelOffsetY: 42,
  },
];
