/**
 * Atrium tour protocol — the only contract between the app and a 3D tour engine.
 *
 * The app sends AppToEngine messages and listens for EngineToApp messages. Any engine that
 * speaks this protocol can be plugged in: the web engine (three.js) used today, or the Unity
 * build (C#, see apps/tour-unity/Assets/Scripts/Protocol/TourMessages.cs) — same JSON both ways.
 *
 * Messages travel as JSON envelopes: { "v": 1, "msg": { "type": ..., ... } }.
 * Bump PROTOCOL_VERSION on any breaking change and keep the C# copy in sync.
 */
export const PROTOCOL_VERSION = 1 as const;

export type TourMode = 'walk' | 'photos' | 'dollhouse';
export type Role = 'agent' | 'buyer' | 'guest';

/** A point on the floor plan, in metres (x = east, z = south), plus view direction in radians. */
export interface Pose { x: number; z: number; yaw: number }

// ---------- app → engine ----------
export type AppToEngine =
  | { type: 'load'; listingId: string; mode: TourMode; startRoom?: string | null }
  | { type: 'setMode'; mode: TourMode }
  | { type: 'goToRoom'; room: string }
  /** Movement intent, each axis -1..1. Fields left out keep their current value. */
  | { type: 'input'; move?: number; strafe?: number; turn?: number }
  | { type: 'camera'; zoomBy?: number; auto?: boolean; reset?: boolean }
  /** Another participant in a live visit (agent or family member). */
  | { type: 'presence'; id: string; name: string; role: Role; pose: Pose; room?: string | null; pointer?: { x: number; z: number } | null; speaking?: boolean }
  | { type: 'presenceLeave'; id: string }
  | { type: 'focus' };

// ---------- engine → app ----------
export interface RoomInfo { id: string; name: string }
export type EngineToApp =
  | { type: 'ready'; rooms: RoomInfo[]; mode: TourMode }
  | { type: 'roomChanged'; room: string }
  | { type: 'walking'; toRoom: string | null }
  | { type: 'pose'; pose: Pose; room: string }
  | { type: 'loading'; room: string | null }
  | { type: 'cameraChanged'; fov?: number; auto?: boolean; dollhouse?: boolean }
  | { type: 'interacted' }
  | { type: 'error'; message: string; recoverable: boolean };

export interface Envelope<T> { v: typeof PROTOCOL_VERSION; msg: T }

/** Anything that can run a tour: mount it, talk to it with messages, dispose it. */
export interface TourEngine {
  readonly kind: 'web' | 'unity';
  mount(host: HTMLElement): void;
  send(msg: AppToEngine): void;
  on(listener: (msg: EngineToApp) => void): () => void;
  dispose(): void;
}

const MODES: readonly string[] = ['walk', 'photos', 'dollhouse'];
const ROLES: readonly string[] = ['agent', 'buyer', 'guest'];
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const axis = (v: unknown) => v === undefined || (isNum(v) && v >= -1 && v <= 1);
const isPose = (p: any) => p && isNum(p.x) && isNum(p.z) && isNum(p.yaw);

/** Returns null when the message is valid, or a short reason when it is not. */
export function checkAppMessage(m: any): string | null {
  if (!m || typeof m !== 'object' || !isStr(m.type)) return 'missing type';
  switch (m.type) {
    case 'load': return !isStr(m.listingId) ? 'load needs listingId' : !MODES.includes(m.mode) ? 'load needs a valid mode' : null;
    case 'setMode': return MODES.includes(m.mode) ? null : 'unknown mode';
    case 'goToRoom': return isStr(m.room) ? null : 'goToRoom needs room';
    case 'input': return axis(m.move) && axis(m.strafe) && axis(m.turn) ? null : 'input axes must be between -1 and 1';
    case 'camera': return (m.zoomBy === undefined || isNum(m.zoomBy)) && (m.auto === undefined || typeof m.auto === 'boolean') ? null : 'bad camera fields';
    case 'presence': return !isStr(m.id) ? 'presence needs id' : !ROLES.includes(m.role) ? 'unknown role' : !isPose(m.pose) ? 'presence needs a pose' : null;
    case 'presenceLeave': return isStr(m.id) ? null : 'presenceLeave needs id';
    case 'focus': return null;
    default: return 'unknown type ' + m.type;
  }
}

export function checkEngineMessage(m: any): string | null {
  if (!m || typeof m !== 'object' || !isStr(m.type)) return 'missing type';
  switch (m.type) {
    case 'ready': return Array.isArray(m.rooms) && m.rooms.every((r: any) => isStr(r.id) && isStr(r.name)) && MODES.includes(m.mode) ? null : 'ready needs rooms and mode';
    case 'roomChanged': return isStr(m.room) ? null : 'roomChanged needs room';
    case 'walking': return m.toRoom === null || isStr(m.toRoom) ? null : 'walking needs toRoom';
    case 'pose': return isPose(m.pose) && isStr(m.room) ? null : 'pose needs pose and room';
    case 'loading': return m.room === null || isStr(m.room) ? null : 'loading needs room';
    case 'cameraChanged': case 'interacted': return null;
    case 'error': return isStr(m.message) ? null : 'error needs message';
    default: return 'unknown type ' + m.type;
  }
}

export function encode<T>(msg: T): string {
  return JSON.stringify({ v: PROTOCOL_VERSION, msg } satisfies Envelope<T>);
}

/** Parse an envelope. Throws on malformed JSON, a different protocol version, or an invalid message. */
export function decode<T extends AppToEngine | EngineToApp>(json: string, direction: 'toEngine' | 'toApp'): T {
  const env = JSON.parse(json);
  if (!env || env.v !== PROTOCOL_VERSION) throw new Error(`Unsupported tour protocol version ${env && env.v}`);
  const why = direction === 'toEngine' ? checkAppMessage(env.msg) : checkEngineMessage(env.msg);
  if (why) throw new Error('Invalid tour message: ' + why);
  return env.msg as T;
}

/** Small helper engines use to fan messages out to listeners. */
export class Emitter<T> {
  private listeners = new Set<(m: T) => void>();
  on(l: (m: T) => void): () => void { this.listeners.add(l); return () => this.listeners.delete(l); }
  emit(m: T): void { this.listeners.forEach(l => l(m)); }
  clear(): void { this.listeners.clear(); }
}
