'use client';
import { useApp } from '../../app-shell/context';
import { PROPS } from '../../data/seed';
import { hashPw, store } from '../../data/store';
import { FALLBACK, unsplash } from '../../domain/listing';
import { ART } from '../../engine/art';
import { useState } from 'react';
import { Icon } from '../../ui/icons';
import { Seg } from '../../ui/primitives';

/* ---------- authentication (simulated, stored in this browser only) ---------- */
export function pwStrength(pw) {
  let s = 0; if (pw.length >= 8) s++; if (pw.length >= 12) s++; if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
  return [{ l: 'Too short', c: 0 }, { l: 'Weak', c: 1 }, { l: 'Fair', c: 2 }, { l: 'Good', c: 3 }, { l: 'Strong', c: 4 }, { l: 'Strong', c: 4 }][pw.length < 8 ? 0 : s];
}
export function AuthScreen() {
  const { signIn } = useApp();
  const [mode, setMode] = useState('in'); // in | up | forgot | sent | reset
  const [f, setF] = useState<any>({ name: '', email: store.get('lastEmail', ''), password: '', confirm: '', terms: false });
  const [show, setShow] = useState(false), [remember, setRemember] = useState(true), [errs, setErrs] = useState<any>({}), [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const set = k => e => { setF({ ...f, [k]: e.target.type === 'checkbox' ? e.currentTarget.checked : e.currentTarget.value }); setErrs({ ...errs, [k]: '', form: '' }); };
  const validEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
  const switchMode = m => { setMode(m); setErrs({}); setNote(''); setShow(false); };
  async function submit(e) {
    e.preventDefault(); const email = f.email.trim().toLowerCase(); const E: Record<string, any> = {};
    const users = store.get('users', []);
    if (mode !== 'reset' && !validEmail(email)) E.email = 'Enter a valid email address, like name@example.com.';
    if (mode === 'forgot') { if (E.email) return setErrs(E); setBusy(true); return setTimeout(() => { setBusy(false); setMode('sent'); }, 600); }
    if (mode === 'up' || mode === 'reset') {
      if (mode === 'up' && f.name.trim().length < 2) E.name = 'Enter your full name.';
      if (f.password.length < 8) E.password = 'Use at least 8 characters.';
      if (f.confirm !== f.password) E.confirm = 'Passwords don’t match.';
      if (mode === 'up' && !f.terms) E.terms = 'Please accept the terms to continue.';
      if (mode === 'up' && !E.email && users.some(u => u.email === email)) E.email = 'An account with this email already exists on this device. Sign in instead.';
    } else if (!f.password) E.password = 'Enter your password.';
    if (Object.values(E).some(Boolean)) return setErrs(E);
    setBusy(true); const h = await hashPw(f.password);
    if (mode === 'reset') {
      const u = users.find(x => x.email === email);
      if (!u) { setBusy(false); return setErrs({ form: 'No account for this email exists in this browser.' }); }
      store.set('users', users.map(x => x.email === email ? { ...x, hash: h, password: undefined } : x));
      setBusy(false); setMode('in'); setF({ ...f, password: '', confirm: '' }); setNote('Password updated. Sign in with your new password.'); return;
    }
    if (mode === 'up') {
      store.set('users', [...users, { name: f.name.trim(), email, hash: h, created: Date.now() }]); store.set('lastEmail', email);
      return setTimeout(() => signIn({ name: f.name.trim(), email, created: Date.now(), isNew: true }, remember), 500);
    }
    const u = users.find(x => x.email === email);
    const ok = u && (u.hash ? u.hash === h : u.password === f.password);
    if (!ok) { setBusy(false); return setErrs({ form: 'That email and password don’t match an account in this browser.' }); }
    if (!u.hash) store.set('users', users.map(x => x === u ? { ...x, hash: h, password: undefined } : x)); // migrate v1 plain-text passwords
    store.set('lastEmail', email);
    setTimeout(() => signIn({ name: u.name, email: u.email, created: u.created }, remember), 450);
  }
  const strength = pwStrength(f.password);
  const err = k => errs[k] && (<span className="ferr" id={'e-' + k} role="alert">{errs[k]}</span>);
  const pwField = (k, label, ac) => (<label className="field"><span>{label}</span><div className="pw"><input id={'au-' + k} type={show ? 'text' : 'password'} autoComplete={ac} value={f[k]} onInput={set(k)} aria-invalid={!!errs[k]} aria-describedby={errs[k] ? 'e-' + k : null} placeholder={k === 'password' && mode !== 'in' ? 'At least 8 characters' : ''} />
    <button type="button" className="icon-btn" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}><Icon n={show ? 'eyeOff' : 'eye'} /></button></div>{err(k)}</label>);
  const hero = unsplash('1613490493576-7fde63acd811', 1600); FALLBACK.set(hero, ART.photo(PROPS[6], 1));
  // TODO(backend): replace with Google Identity Services and Sign in with Apple JS; verify the ID token server-side.
  const provider = name => { setErrs({ form: '' }); setNote(''); setErrs({ form: `${name} sign-in isn’t connected yet — it will be enabled when the backend is ready. Use email for now.` }); };
  return (<main className="auth page">
    <section className="auth-art" aria-hidden="true"><img src={hero} alt="" /><div className="auth-art-copy"><div className="brand light"><span className="logo"></span>Atrium</div><p className="auth-quote">Explore. Verify. Compare. Walk through.</p><p className="auth-sub">Property discovery for Lebanon with transparent listings and walk-through 3D tours.</p></div></section>
    <section className="auth-panel">
      <div className="auth-card">
        <div className="brand"><span className="logo"></span>Atrium</div>
        {mode === 'sent' ? (<div className="sent"><span className="ok-dot"><Icon n="mail" /></span><h1>Check your inbox</h1><p>If an account exists for <b>{f.email.trim()}</b>, we’ve sent a link to reset your password. It expires in 30 minutes.</p>
            <div className="callout"><Icon n="info" s={18} /><span>This prototype doesn’t send email. Use the button below to open the reset link it would contain.</span></div>
            <button className="btn primary block" type="button" onClick={() => switchMode('reset')}>Open reset link</button><button className="btn ghost block" type="button" onClick={() => switchMode('in')}>Back to sign in</button></div>) : <>
        <div><h1>{{ up: 'Create your account', forgot: 'Reset your password', reset: 'Choose a new password', in: 'Welcome back' }[mode]}</h1>
        <p className="muted auth-lede">{{ forgot: 'Enter the email you signed up with and we’ll send you a reset link.', reset: 'Set a new password for ' + (f.email || 'your account') + '.', up: 'Save homes, compare them with family and book visits.', in: 'Sign in to pick up your search where you left it.' }[mode]}</p></div>
        {(mode === 'in' || mode === 'up') && (<Seg label="Account" value={mode} onChange={switchMode} options={[['in', 'Sign in'], ['up', 'Create account']]} />)}
        {(mode === 'in' || mode === 'up') && (<div className="oauth"><button type="button" className="btn oauth-btn" onClick={() => provider('Google')}><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 38.2 44 33 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>Continue with Google</button>
          <button type="button" className="btn oauth-btn apple" onClick={() => provider('Apple')}><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.45-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.47.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.27-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.38-3.69zM14.1 5.86c.63-.77 1.06-1.83.94-2.9-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.27z" /></svg>Continue with Apple</button>
          <div className="or"><span>or with email</span></div></div>)}
        {note && (<div className="callout ok" role="status"><Icon n="check" s={18} /><span>{note}</span></div>)}
        <form onSubmit={submit} noValidate>
          {mode === 'up' && (<label className="field"><span>Full name</span><input id="au-name" autoComplete="name" value={f.name} onInput={set('name')} aria-invalid={!!errs.name} placeholder="e.g. Maya Haddad" />{err('name')}</label>)}
          {mode !== 'reset' && (<label className="field"><span>Email</span><input id="au-email" type="email" inputMode="email" autoComplete="email" value={f.email} onInput={set('email')} aria-invalid={!!errs.email} aria-describedby={errs.email ? 'e-email' : null} placeholder="you@example.com" />{err('email')}</label>)}
          {mode !== 'forgot' && pwField('password', mode === 'reset' ? 'New password' : 'Password', mode === 'in' ? 'current-password' : 'new-password')}
          {(mode === 'up' || mode === 'reset') && f.password && (<div className="pw-meter" aria-live="polite"><div className="bars">{[1, 2, 3, 4].map(i => (<i key={i} className={i <= strength.c ? 'on s' + strength.c : ''}></i>))}</div><small>{strength.l}</small></div>)}
          {(mode === 'up' || mode === 'reset') && pwField('confirm', 'Confirm password', 'new-password')}
          {mode === 'up' && <><label className="check terms"><input type="checkbox" id="au-terms" checked={f.terms} onChange={set('terms')} /><span>I agree to the Terms and Privacy Policy</span></label>{err('terms')}</>}
          {mode === 'in' && (<div className="row-between"><label className="check"><input type="checkbox" id="au-remember" checked={remember} onChange={e => setRemember(e.currentTarget.checked)} /><span>Remember me</span></label><button type="button" className="link" onClick={() => switchMode('forgot')}>Forgot password?</button></div>)}
          {errs.form && (<p className="err" role="alert">{errs.form}</p>)}
          <button className="btn primary block" type="submit" disabled={busy}>{busy ? (<span className="spin" aria-label="Working"></span>) : { up: 'Create account', forgot: 'Send reset link', reset: 'Update password', in: 'Sign in' }[mode]}</button>
        </form>
        {(mode === 'forgot' || mode === 'reset') && (<button type="button" className="btn ghost block" onClick={() => switchMode('in')}>Back to sign in</button>)}
        <p className="tiny muted center proto-note"><Icon n="lock" s={13} /> Prototype: accounts are stored only in this browser.</p></>}
      </div>
    </section>
  </main>);
}
