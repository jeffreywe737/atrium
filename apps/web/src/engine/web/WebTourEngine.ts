import { Emitter, checkAppMessage, type AppToEngine, type EngineToApp, type TourEngine, type TourMode } from '@atrium/tour-protocol';
import type { Listing } from '../../domain/types';
import { ATRIUM_TOUR } from './viewer';
import { AvatarLayer } from './avatars';

/**
 * The browser tour engine (three.js). It speaks the same protocol as the Unity build, so the app
 * can switch engines without changing any screen.
 *
 * Internally it drives two renderers: a walkable 3D model (walk and dollhouse modes) and a
 * 360° photo viewer (photos mode), swapping between them when the mode changes.
 */
export class WebTourEngine implements TourEngine {
  readonly kind = 'web' as const;
  private events = new Emitter<EngineToApp>();
  private host: HTMLElement | null = null;
  private viewer: any = null;
  private avatars: AvatarLayer | null = null;
  private mode: TourMode = 'walk';
  private room: string | null = null;
  private input = { move: 0, strafe: 0, turn: 0 };
  private presence = new Map<string, Extract<AppToEngine, { type: 'presence' }>>();
  private alive = true;
  private lastReady: Extract<EngineToApp, { type: 'ready' }> | null = null;

  constructor(private listing: Listing) {}

  static supported(): boolean { return ATRIUM_TOUR.supported(); }

  mount(host: HTMLElement): void { this.host = host; }

  on(listener: (msg: EngineToApp) => void): () => void { return this.events.on(listener); }

  send(msg: AppToEngine): void {
    if ((window as any).__atriumDebugTour && msg.type !== 'input') console.log('[app→tour]', JSON.stringify(msg));
    const bad = checkAppMessage(msg);
    if (bad) { console.warn('[tour] ignored message:', bad, msg); return; }
    switch (msg.type) {
      case 'load': this.mode = msg.mode; this.room = msg.startRoom ?? null; this.build(); break;
      case 'setMode': this.setMode(msg.mode); break;
      case 'goToRoom': this.viewer?.goTo?.(msg.room); break;
      case 'input':
        if (msg.move !== undefined) this.input.move = msg.move;
        if (msg.strafe !== undefined) this.input.strafe = msg.strafe;
        if (msg.turn !== undefined) this.input.turn = msg.turn;
        if (msg.move !== undefined || msg.strafe !== undefined) this.viewer?.setMove?.(this.input.move, this.input.strafe);
        if (msg.turn !== undefined) this.viewer?.setTurn?.(this.input.turn);
        break;
      case 'camera':
        if (msg.zoomBy) this.viewer?.zoomBy?.(msg.zoomBy);
        if (msg.auto !== undefined) this.viewer?.setAuto?.(msg.auto);
        if (msg.reset) this.viewer?.resetView?.();
        break;
      case 'presence':
        this.presence.set(msg.id, msg);
        this.avatars?.upsert(msg.id, msg.name, msg.role, msg.pose, msg.pointer, msg.speaking);
        break;
      case 'presenceLeave': this.presence.delete(msg.id); this.avatars?.remove(msg.id); break;
      case 'focus': this.viewer?.focus?.(); break;
    }
  }

  dispose(): void {
    this.alive = false;
    this.teardown();
    this.events.clear();
  }

  // ---------- internals ----------
  private get usesPhotos() { return this.mode === 'photos'; }

  private setMode(mode: TourMode) {
    // Already showing this mode (e.g. the engine fell back to 3D on its own): confirm with "ready".
    if (mode === this.mode && this.viewer && this.lastReady) { this.events.emit({ ...this.lastReady, mode }); return; }
    const wasPhotos = this.usesPhotos;
    this.mode = mode;
    if (wasPhotos !== this.usesPhotos || !this.viewer) { this.build(); return; }
    // walk <-> dollhouse share the same 3D scene
    if (this.viewer.setDollhouse && this.viewer.isDoll() !== (mode === 'dollhouse')) this.viewer.setDollhouse(mode === 'dollhouse');
  }

  private teardown() {
    this.avatars?.dispose(); this.avatars = null;
    try { this.viewer?.dispose?.(); } catch { /* already gone */ }
    this.viewer = null;
  }

  private build() {
    if (!this.host || !this.alive) return;
    this.teardown();
    this.lastReady = null;
    const L = ATRIUM_TOUR.LAYOUTS[this.listing.layout] || ATRIUM_TOUR.LAYOUTS.apartment;
    const emit = (m: EngineToApp) => { if ((window as any).__atriumDebugTour && m.type !== 'pose') console.log('[tour→app]', JSON.stringify(m)); if (this.alive) this.events.emit(m); };
    if ((window as any).__atriumDebugTour) console.log('[tour] build', this.mode);
    const opts: any = {
      start: this.room,
      onRoom: (r: string) => { this.room = r; emit({ type: 'roomChanged', room: r }); emit({ type: 'walking', toRoom: null }); },
      onWalk: (r: string) => emit({ type: 'walking', toRoom: r }),
      onAuto: (on: boolean) => emit({ type: 'cameraChanged', auto: on }),
      onZoom: (fov: number) => emit({ type: 'cameraChanged', fov }),
      onDoll: (on: boolean) => { if (!on && this.mode === 'dollhouse') this.mode = 'walk'; emit({ type: 'cameraChanged', dollhouse: on }); },
      onInteract: () => emit({ type: 'interacted' }),
      onPose: (x: number, z: number, yaw: number, room: string) => emit({ type: 'pose', pose: { x, z, yaw }, room: room || this.room || '' }),
      onReady: () => {
        if (this.mode === 'dollhouse') this.viewer?.setDollhouse?.(true);
        if (!this.usesPhotos && this.viewer?.scene) {
          this.avatars = new AvatarLayer(this.viewer.three, this.viewer.scene);
          for (const p of this.presence.values()) this.avatars.upsert(p.id, p.name, p.role, p.pose, p.pointer, p.speaking);
        }
        const rooms = (this.usesPhotos ? L.rooms.filter((r: any) => this.listing.panos?.[r.id]) : L.rooms).map((r: any) => ({ id: r.id, name: r.name }));
        this.lastReady = { type: 'ready', rooms, mode: this.mode };
        emit(this.lastReady);
      },
      onLoading: (on: boolean, name: string) => emit({ type: 'loading', room: on ? name : null }),
      onError: () => { emit({ type: 'error', message: '360° photos could not load; switched to the 3D walkthrough', recoverable: true }); this.mode = 'walk'; this.build(); },
    };
    try {
      this.viewer = this.usesPhotos ? ATRIUM_TOUR.createPanoViewer(this.host, this.listing, opts) : ATRIUM_TOUR.createViewer(this.host, this.listing, opts);
    } catch (e: any) {
      if (this.usesPhotos) { this.mode = 'walk'; this.build(); return; }
      emit({ type: 'error', message: e?.message || 'The 3D engine could not start', recoverable: false });
    }
  }
}
