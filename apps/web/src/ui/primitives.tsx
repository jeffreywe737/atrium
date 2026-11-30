'use client';
import type { AnyProps } from './types';
import { useApp } from '../app-shell/context';
import { cx } from '../domain/format';
import { FALLBACK } from '../domain/listing';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';

/* ---------- small shared pieces ---------- */
export function Img({ src, alt, className, eager }: AnyProps) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  if (bad || !src) return (<div className={cx('img-fallback', className)} role="img" aria-label={alt || 'No image'}><Icon n="image" s={28} /><span>Image unavailable</span></div>);
  return (<img className={className} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => { if (!FALLBACK.has(src)) setBad(true); }} />);
}
export function Avatar({ name, tone, size = 44, photo }: AnyProps) {
  const ini = (name || '?').split(' ').map(s => s[0]).slice(0, 2).join('');
  if (photo) return (<img className="avatar" src={photo} alt="" style={{ width: size, height: size, objectFit: 'cover' }} />);
  return (<span className="avatar" aria-hidden="true" style={{ width: size, height: size, background: tone || 'var(--accent)', fontSize: size * .38 }}>{ini}</span>);
}
export function Seg({ value, options, onChange, label, small, cls }: AnyProps) {
  return (<div className={cx('seg', small && 'small', cls)} role="radiogroup" aria-label={label}>{options.map(([v, t]) => (<button type="button" key={String(v)} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{t}</button>))}</div>);
}
export function Switch({ on, onChange, label, id, sub }: AnyProps) {
  return (<label className="switch" htmlFor={id}><input id={id} type="checkbox" checked={!!on} onChange={e => onChange(e.currentTarget.checked)} /><span className="track"><span className="knob"></span></span><span className="sw-l">{label}{sub && (<small>{sub}</small>)}</span></label>);
}
export function Modal({ title, onClose, children, wide, sub }: AnyProps) {
  const ref = useRef<any>(null); const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const k = e => { if (e.key === 'Escape') close.current(); if (e.key === 'Tab' && ref.current) { const f = [...(ref.current as HTMLElement).querySelectorAll<HTMLElement>('button:not([disabled]),input,select,textarea,a[href]')]; if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
    window.addEventListener('keydown', k); const f = ref.current && (ref.current as HTMLElement).querySelector<HTMLElement>('input:not([type=checkbox]),textarea,select,button:not(.modal-x)'); f && f.focus();
    document.body.classList.add('modal-open');
    return () => { window.removeEventListener('keydown', k); document.body.classList.remove('modal-open'); prev && prev.focus && prev.focus(); };
  }, []);
  return (<div className="scrim" onMouseDown={e => e.target === e.currentTarget && onClose()}><div ref={ref} className={cx('modal', wide && 'wide')} role="dialog" aria-modal="true" aria-label={title}>
    <header className="modal-h"><div><h2>{title}</h2>{sub && (<p className="muted sub">{sub}</p>)}</div><button type="button" className="icon-btn modal-x" aria-label="Close" onClick={onClose}><Icon n="x" /></button></header>{children}</div></div>);
}
export function Carousel({ items, render, label }: AnyProps) {
  const ref = useRef<any>(null);
  const step = d => { const el = ref.current; if (!el) return; el.scrollBy({ left: d * el.clientWidth * .8, behavior: 'smooth' }); };
  if (!items.length) return (<p className="muted empty-line">Nothing here yet.</p>);
  return (<div className="carousel" aria-label={label}>
    <div className="carousel-nav"><button type="button" className="icon-btn" aria-label={'Previous ' + label} onClick={() => step(-1)}><Icon n="chevL" /></button><button type="button" className="icon-btn" aria-label={'Next ' + label} onClick={() => step(1)}><Icon n="chevR" /></button></div>
    <div className="track-x" ref={ref} tabIndex={0} aria-label={label} onKeyDown={e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}>{items.map(it => (<div className="snap" key={it.id}>{render(it)}</div>))}</div>
  </div>);
}
export const SimNote = ({ children }: AnyProps) => (<p className="simnote"><Icon n="info" s={14} />{children || 'Simulated data for this prototype.'}</p>);
export function useOutside(ref, on, close) { useEffect(() => { if (!on) return; const h = e => { if (ref.current && !ref.current.contains(e.target)) close(); }; const k = e => e.key === 'Escape' && close(); document.addEventListener('pointerdown', h); document.addEventListener('keydown', k); return () => { document.removeEventListener('pointerdown', h); document.removeEventListener('keydown', k); }; }, [on]); }
export function Toasts() {
  const { toasts, dismiss } = useApp();
  return (<div className="toasts" aria-live="polite">{toasts.map(t => (<div className="toast" key={t.id}><span>{t.text}</span>{t.action && (<button type="button" onClick={() => { t.action.run(); dismiss(t.id); }}>{t.action.label}</button>)}</div>))}</div>);
}
/* Atrium — user features: saved homes & collections (with simulated collaboration), comparison,
   notifications, appointments, profile & settings, listing creation and listing management. */

/* ---------- confirm dialog ---------- */
export function Confirm({ title, body, ok = 'Confirm', danger, onOk, onClose }: AnyProps) {
  return (<Modal title={title} onClose={onClose}><div className="modal-b"><p>{body}</p><div className="modal-f"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button type="button" className={cx('btn', danger ? 'danger' : 'primary')} onClick={() => { onOk(); onClose(); }}>{ok}</button></div></div></Modal>);
}
