import { Emitter, checkEngineMessage, encode, type AppToEngine, type EngineToApp, type TourEngine } from '@atrium/tour-protocol';
import type { Listing } from '../../domain/types';

/**
 * Runs the Unity WebGL build of the tour (apps/tour-unity) inside the page.
 *
 * Messages to Unity:  unityInstance.SendMessage('TourBridge', 'Receive', <envelope JSON>)
 * Messages from Unity: the .jslib plugin calls window.__atriumTour.emit(<envelope JSON>)
 *
 * Enabled when NEXT_PUBLIC_UNITY_BUILD_URL points at a folder with Build/tour.loader.js,
 * Build/tour.data, Build/tour.framework.js and Build/tour.wasm.
 */
export class UnityTourEngine implements TourEngine {
  readonly kind = 'unity' as const;
  private events = new Emitter<EngineToApp>();
  private instance: any = null;
  private queue: string[] = [];
  private canvas: HTMLCanvasElement | null = null;

  constructor(private listing: Listing, private buildUrl: string) {}

  static configuredBuild(): string | null {
    return process.env.NEXT_PUBLIC_UNITY_BUILD_URL || null;
  }

  mount(host: HTMLElement): void {
    const canvas = document.createElement('canvas');
    canvas.className = 'tour-canvas'; canvas.id = 'unity-tour'; canvas.tabIndex = 0;
    host.appendChild(canvas); this.canvas = canvas;
    (window as any).__atriumTour = {
      emit: (json: string) => {
        try {
          const env = JSON.parse(json); const why = checkEngineMessage(env.msg);
          if (why) throw new Error(why);
          this.events.emit(env.msg);
        } catch (e) { console.warn('[tour] bad message from Unity', e); }
      },
    };
    const base = this.buildUrl.replace(/\/$/, '') + '/Build/tour';
    const script = document.createElement('script');
    script.src = base + '.loader.js';
    script.onload = async () => {
      try {
        this.instance = await (window as any).createUnityInstance(canvas, {
          dataUrl: base + '.data', frameworkUrl: base + '.framework.js', codeUrl: base + '.wasm',
          companyName: 'Atrium', productName: 'Atrium Tour', productVersion: '1.0',
        });
        this.queue.splice(0).forEach(m => this.instance.SendMessage('TourBridge', 'Receive', m));
      } catch (e: any) { this.events.emit({ type: 'error', message: e?.message || 'Unity failed to start', recoverable: false }); }
    };
    script.onerror = () => this.events.emit({ type: 'error', message: 'Unity build not found at ' + this.buildUrl, recoverable: false });
    document.body.appendChild(script);
  }

  send(msg: AppToEngine): void {
    // Unity loads the house itself from the API; the app only passes the listing id.
    const json = encode(msg.type === 'load' ? { ...msg, listingId: this.listing.id } : msg);
    if (this.instance) this.instance.SendMessage('TourBridge', 'Receive', json); else this.queue.push(json);
  }

  on(listener: (msg: EngineToApp) => void): () => void { return this.events.on(listener); }

  dispose(): void {
    this.events.clear();
    this.instance?.Quit?.().catch(() => {});
    this.canvas?.remove();
    delete (window as any).__atriumTour;
  }
}
