import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, checkAppMessage, checkEngineMessage, decode, encode } from '@atrium/tour-protocol';

describe('tour protocol', () => {
  it('round-trips messages in a versioned envelope', () => {
    const json = encode({ type: 'goToRoom', room: 'living' });
    expect(JSON.parse(json)).toEqual({ v: PROTOCOL_VERSION, msg: { type: 'goToRoom', room: 'living' } });
    expect(decode(json, 'toEngine')).toEqual({ type: 'goToRoom', room: 'living' });
  });
  it('rejects other versions and malformed messages', () => {
    expect(() => decode(JSON.stringify({ v: 99, msg: { type: 'focus' } }), 'toEngine')).toThrow(/version/);
    expect(() => decode(encode({ type: 'input', move: 3 }), 'toEngine')).toThrow(/between -1 and 1/);
    expect(() => decode(encode({ type: 'teleport' }), 'toEngine')).toThrow(/unknown type/);
  });
  it('validates every app message kind', () => {
    expect(checkAppMessage({ type: 'load', listingId: 'p01', mode: 'walk' })).toBeNull();
    expect(checkAppMessage({ type: 'load', listingId: 'p01', mode: 'fly' })).toMatch(/mode/);
    expect(checkAppMessage({ type: 'presence', id: 'a1', name: 'Lea', role: 'agent', pose: { x: 1, z: 2, yaw: 0 } })).toBeNull();
    expect(checkAppMessage({ type: 'presence', id: 'a1', name: 'Lea', role: 'agent', pose: { x: 1 } })).toMatch(/pose/);
    expect(checkAppMessage({ type: 'camera', zoomBy: -8 })).toBeNull();
  });
  it('validates engine messages', () => {
    expect(checkEngineMessage({ type: 'ready', rooms: [{ id: 'living', name: 'Living room' }], mode: 'walk' })).toBeNull();
    expect(checkEngineMessage({ type: 'pose', pose: { x: 0, z: 0, yaw: 0 }, room: 'living' })).toBeNull();
    expect(checkEngineMessage({ type: 'walking', toRoom: null })).toBeNull();
    expect(checkEngineMessage({ type: 'error' })).toMatch(/message/);
  });
});
