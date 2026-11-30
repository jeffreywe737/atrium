import type * as THREE_NS from 'three';
import type { Pose, Role } from '@atrium/tour-protocol';

type THREE = typeof THREE_NS;

interface Avatar {
  group: THREE_NS.Group;
  target: Pose;
  current: Pose;
  pointer: THREE_NS.Mesh;
  pointerTarget: { x: number; z: number } | null;
  speaking: THREE_NS.Mesh;
  isSpeaking: boolean;
}

const COLORS: Record<Role, string> = { agent: '#0b7a5a', buyer: '#3b4fc4', guest: '#b4652a' };

/**
 * Other people in a live guided visit, drawn inside the 3D house: a simple standing figure with a
 * name tag, a floor ring where they point, and a glow while they speak. Positions arrive about 10
 * times a second; the avatar glides between updates so movement looks continuous.
 */
export class AvatarLayer {
  private avatars = new Map<string, Avatar>();
  private raf = 0;
  private last = 0;
  private T: THREE;
  private scene: THREE_NS.Scene;

  constructor(three: THREE, scene: THREE_NS.Scene) {
    this.T = three;
    this.scene = scene;
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - (this.last || now)) / 1000);
      this.last = now;
      this.update(dt, now / 1000);
    };
    this.raf = requestAnimationFrame(tick);
  }

  upsert(id: string, name: string, role: Role, pose: Pose, pointer: { x: number; z: number } | null | undefined, speaking: boolean | undefined): void {
    let a = this.avatars.get(id);
    if (!a) { a = this.create(name, role, pose); this.avatars.set(id, a); }
    a.target = { ...pose };
    a.pointerTarget = pointer ?? null;
    a.isSpeaking = !!speaking;
  }

  remove(id: string): void {
    const a = this.avatars.get(id);
    if (!a) return;
    this.scene.remove(a.group); this.scene.remove(a.pointer);
    a.group.traverse((o: any) => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
    this.avatars.delete(id);
  }

  /** Where an avatar currently stands (for "follow the agent"). */
  poseOf(id: string): Pose | null { const a = this.avatars.get(id); return a ? { ...a.current } : null; }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    [...this.avatars.keys()].forEach(id => this.remove(id));
  }

  private create(name: string, role: Role, pose: Pose): Avatar {
    const T = this.T;
    const color = new T.Color(COLORS[role]);
    const body = new T.MeshStandardMaterial({ color, roughness: 0.55 });
    const skin = new T.MeshStandardMaterial({ color: '#e9c7a6', roughness: 0.7 });
    const group = new T.Group();
    const torso = new T.Mesh(new T.CylinderGeometry(0.2, 0.24, 0.9, 20), body); torso.position.y = 1.05; torso.castShadow = true;
    const legs = new T.Mesh(new T.CylinderGeometry(0.17, 0.15, 0.62, 16), new T.MeshStandardMaterial({ color: '#2a2f36', roughness: 0.8 })); legs.position.y = 0.31;
    const head = new T.Mesh(new T.SphereGeometry(0.15, 24, 18), skin); head.position.y = 1.68;
    const nose = new T.Mesh(new T.ConeGeometry(0.035, 0.08, 10), skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.68, -0.16);
    const armL = new T.Mesh(new T.CylinderGeometry(0.055, 0.05, 0.7, 12), body); armL.position.set(-0.27, 1.07, 0); armL.rotation.z = 0.12;
    const armR = armL.clone(); armR.position.x = 0.27; armR.rotation.z = -0.12;
    const shoulders = new T.Mesh(new T.SphereGeometry(0.24, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), body); shoulders.position.y = 1.44; shoulders.scale.set(1.15, 0.45, 0.8);
    torso.scale.z = 0.72; legs.scale.z = 0.8;
    group.add(torso, legs, head, nose, armL, armR, shoulders);

    // name tag
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = 'rgba(255,255,255,0.94)'; g.beginPath(); (g as any).roundRect?.(8, 18, 496, 92, 46); g.fill();
    g.fillStyle = COLORS[role]; g.beginPath(); g.arc(64, 64, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#16191d'; g.font = '600 46px system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText(name.slice(0, 18), 104, 66);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const tag = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    tag.scale.set(0.72, 0.18, 1); tag.position.y = 2.02; tag.renderOrder = 10;
    group.add(tag);

    // speaking glow
    const speaking = new T.Mesh(new T.RingGeometry(0.2, 0.24, 32), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: T.DoubleSide, depthTest: false }));
    speaking.rotation.x = -Math.PI / 2; speaking.position.y = 1.9; group.add(speaking); // halo above the head while talking

    // floor pointer
    const pointer = new T.Mesh(new T.RingGeometry(0.22, 0.32, 40), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: T.DoubleSide }));
    pointer.rotation.x = -Math.PI / 2; pointer.position.y = 0.02; pointer.visible = false;

    group.position.set(pose.x, 0, pose.z); group.rotation.y = pose.yaw;
    this.scene.add(group); this.scene.add(pointer);
    return { group, target: { ...pose }, current: { ...pose }, pointer, pointerTarget: null, speaking, isSpeaking: false };
  }

  private update(dt: number, t: number): void {
    const k = 1 - Math.exp(-dt * 8);
    for (const a of this.avatars.values()) {
      a.current.x += (a.target.x - a.current.x) * k;
      a.current.z += (a.target.z - a.current.z) * k;
      let dy = a.target.yaw - a.current.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      a.current.yaw += dy * k;
      a.group.position.set(a.current.x, Math.abs(Math.sin(t * 6)) * 0.015 * Math.min(1, Math.hypot(a.target.x - a.current.x, a.target.z - a.current.z) * 4), a.current.z);
      a.group.rotation.y = a.current.yaw;
      const sm = a.speaking.material as THREE_NS.MeshBasicMaterial;
      sm.opacity = a.isSpeaking ? 0.35 + 0.35 * Math.abs(Math.sin(t * 5)) : 0;
      a.speaking.scale.setScalar(a.isSpeaking ? 1.6 + 0.25 * Math.sin(t * 5) : 1);
      if (a.pointerTarget) {
        a.pointer.visible = true;
        a.pointer.position.x = a.pointerTarget.x; a.pointer.position.z = a.pointerTarget.z;
        a.pointer.scale.setScalar(1 + 0.18 * Math.sin(t * 4));
      } else a.pointer.visible = false;
    }
  }
}
