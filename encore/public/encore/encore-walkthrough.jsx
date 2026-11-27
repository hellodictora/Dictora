// Encore walkthrough: one continuous phone, five beats keyed to CUES.
const { CompositionStage, useComposition, Shot, Captions, Easing, animate, clamp } = window;
const INK = '#14202E', BRASS = '#C8A96A', BRASS_INK = '#8A6D35', IVORY = '#F4F1EA', PAPER = '#FBF9F5', LINEN = '#EFEBE3', MUTE = '#5d6470';
const MOTION = {
  enter: (start, dur = .6) => (T) => ({ o: animate({ from: 0, to: 1, start, end: start + dur, ease: Easing.easeOutCubic })(T), y: animate({ from: 16, to: 0, start, end: start + dur, ease: Easing.easeOutCubic })(T) }),
  draw: (start, dur = .8) => (T) => animate({ from: 0, to: 1, start, end: start + dur, ease: Easing.easeInOutCubic })(T),
  pop: (start, dur = .5) => (T) => animate({ from: .92, to: 1, start, end: start + dur, ease: Easing.easeOutBack })(T),
};
const serif = { fontFamily: "'DM Serif Display', Georgia, serif", fontWeight: 400 };
const sans = { fontFamily: 'Inter, system-ui, sans-serif' };
const PH = { w: 390, h: 844 };

function Phone({ children, scale, x, y }) {
  return <div style={{ position: 'absolute', left: 960 + x, top: 540 + y, width: PH.w, height: PH.h, transform: `translate(-50%,-50%) scale(${scale})`, borderRadius: 54, background: '#0b0f14', padding: 12, boxSizing: 'border-box', boxShadow: '0 40px 120px rgba(0,0,0,.45)' }}>
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 44, overflow: 'hidden', background: PAPER, ...sans, color: INK }}>
      <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', width: 120, height: 34, borderRadius: 20, background: '#0b0f14', zIndex: 9 }}></div>
      {children}
    </div>
  </div>;
}
function Card({ id, name, hood, price, rating, x, y, w = 168, o = 1 }) {
  return <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: o }}>
    <div style={{ width: w, height: w, borderRadius: 18, background: `${LINEN} url(assets/photos/${id}.jpg) center top / cover no-repeat` }}></div>
    <div style={{ fontSize: 15, fontWeight: 600, marginTop: 9 }}>{name} · {hood}</div>
    <div style={{ fontSize: 13, color: MUTE, marginTop: 3 }}>{price} for your night · ★ {rating}</div>
  </div>;
}
function ScreenExplore({ T, CUES }) {
  const e1 = MOTION.enter(CUES.Explore + .3)(T), e2 = MOTION.enter(CUES.Explore + .8)(T), e3 = MOTION.enter(CUES.Explore + 1.3)(T);
  const scroll = animate({ from: 0, to: -120, start: CUES.Explore + 2.2, end: CUES.Explore + 4, ease: Easing.easeInOutCubic })(T);
  return <div style={{ position: 'absolute', inset: 0 }}>
    <div style={{ position: 'absolute', top: 58, left: 16, right: 16, opacity: e1.o, transform: `translateY(${e1.y}px)` }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 12px', borderRadius: 999, border: `1px solid rgba(20,32,46,.15)`, background: '#fff', fontSize: 12, fontWeight: 600 }}>New Orleans ▾</div>
      <div style={{ marginTop: 10, height: 54, borderRadius: 999, background: '#fff', boxShadow: '0 4px 16px rgba(20,32,46,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 600 }}>Find talent for your event</div>
    </div>
    <div style={{ position: 'absolute', top: 170, left: 0, right: 0, transform: `translateY(${scroll}px)` }}>
      <div style={{ padding: '0 16px', ...serif, fontSize: 22, opacity: e2.o, transform: `translateY(${e2.y}px)` }}>Popular DJs in New Orleans ›</div>
      <div style={{ position: 'relative', height: 250, opacity: e2.o }}><Card id="zoe" name="DJ Zoë" hood="CBD" price="$1,100" rating="4.91" x={16} y={12} /><Card id="theo" name="Theo Lacroix" hood="Uptown" price="$1,200" rating="4.88" x={196} y={12} /><Card id="nadia" name="DJ Nadia" hood="Gentilly" price="$950" rating="4.90" x={376} y={12} /></div>
      <div style={{ padding: '0 16px', ...serif, fontSize: 22, opacity: e3.o, transform: `translateY(${e3.y}px)` }}>Live music for Sat, Nov 14 ›</div>
      <div style={{ position: 'relative', height: 250, opacity: e3.o }}><Card id="velvet" name="The Velvet Hours" hood="Marigny" price="$2,400" rating="4.98" x={16} y={12} /><Card id="tasha" name="Tasha Monroe" hood="Seventh Ward" price="$900" rating="4.97" x={196} y={12} /></div>
    </div>
    <TabBar active={0} />
  </div>;
}
function TabBar({ active }) {
  const tabs = ['Explore', 'Wishlists', 'Concierge', 'Bookings', 'Account'];
  return <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 88, background: 'rgba(251,249,245,.96)', borderTop: '1px solid rgba(20,32,46,.12)', display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', alignItems: 'start', padding: '8px 8px 0' }}>
    {tabs.map((t, i) => <div key={t} style={{ textAlign: 'center', fontSize: 10, fontWeight: 600, color: i === active ? INK : MUTE }}>{i === 2 ? <div style={{ width: 52, height: 52, margin: '-28px auto 4px', borderRadius: 999, background: INK, border: `3px solid ${PAPER}`, boxShadow: '0 8px 20px rgba(20,32,46,.3)' }}></div> : <div style={{ width: 22, height: 22, margin: '0 auto 4px', borderRadius: 6, background: i === active ? INK : 'rgba(20,32,46,.18)' }}></div>}{t}</div>)}
  </div>;
}
function ScreenProfile({ T, CUES }) {
  const e1 = MOTION.enter(CUES.Profile + .2)(T), e2 = MOTION.enter(CUES.Profile + .9)(T), e3 = MOTION.enter(CUES.Profile + 1.5)(T);
  const guests = Math.round(animate({ from: 80, to: 120, start: CUES.Profile + 2.4, end: CUES.Profile + 3.6, ease: Easing.easeInOutCubic })(T));
  const sat = T > CUES.Profile + 4.2;
  const base = 2400, satUp = sat ? 288 : 0, add = 500, fee = Math.round((base + satUp + add) * .09), tax = Math.round(fee * .0945), total = base + satUp + add + fee + tax;
  const fmt = n => '$' + n.toLocaleString('en-US');
  return <div style={{ position: 'absolute', inset: 0 }}>
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 360, background: `${INK} url(assets/photos/velvet.jpg) center top / cover no-repeat` }}><div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(20,32,46,0) 40%,rgba(20,32,46,.9) 100%)' }}></div>
      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 18, color: IVORY, opacity: e1.o, transform: `translateY(${e1.y}px)` }}><div style={{ fontSize: 10, letterSpacing: '.12em', textTransform: 'uppercase', color: BRASS, fontWeight: 600 }}>Elite · Band · 5 pieces</div><div style={{ ...serif, fontSize: 34, lineHeight: 1.05, marginTop: 4 }}>The Velvet Hours</div><div style={{ fontSize: 13, opacity: .85, marginTop: 4 }}>Marigny · ★ 4.98 · 212 reviews · replies within an hour</div></div></div>
    <div style={{ position: 'absolute', top: 378, left: 16, right: 16, opacity: e2.o, transform: `translateY(${e2.y}px)` }}>
      <div style={{ ...serif, fontSize: 20 }}>Packages</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><div style={{ flex: 1, padding: 12, borderRadius: 14, border: `1px solid rgba(20,32,46,.2)`, fontSize: 13 }}>Cocktail hour<div style={{ ...serif, fontSize: 18, marginTop: 4 }}>$1,400</div></div><div style={{ flex: 1, padding: 12, borderRadius: 14, border: `2px solid ${INK}`, background: LINEN, fontSize: 13 }}>Dinner and dancing<div style={{ ...serif, fontSize: 18, marginTop: 4 }}>$2,400</div></div></div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid rgba(20,32,46,.1)', marginTop: 8, fontSize: 15 }}><span>Guests</span><span style={{ ...serif, fontSize: 20 }}>{guests}</span></div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid rgba(20,32,46,.1)', fontSize: 15 }}><span>Date</span><span style={{ fontWeight: 600 }}>Sat, Nov 14 {sat && <span style={{ fontSize: 10, padding: '3px 7px', borderRadius: 999, background: INK, color: IVORY, marginLeft: 6, verticalAlign: 'middle' }}>SATURDAY RATE</span>}</span></div>
    </div>
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '12px 16px 30px', background: PAPER, borderTop: '1px solid rgba(20,32,46,.1)', display: 'flex', alignItems: 'center', gap: 12, opacity: e3.o }}>
      <div style={{ flex: 1 }}><div style={{ fontSize: 11, color: MUTE }}>All-in · fee and tax included</div><div style={{ ...serif, fontSize: 26, lineHeight: 1 }}>{fmt(total)}</div></div>
      <div style={{ height: 50, padding: '0 22px', borderRadius: 12, background: INK, color: IVORY, fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center' }}>Request to book</div>
    </div>
  </div>;
}
function ScreenSign({ T, CUES }) {
  const e1 = MOTION.enter(CUES.Sign + .2)(T), e2 = MOTION.enter(CUES.Sign + .8)(T);
  const sig = MOTION.draw(CUES.Sign + 1.6, 1.6)(T);
  const name = 'Dana Reyes'; const typed = name.slice(0, Math.round(sig * name.length));
  const paying = T > CUES.Sign + 4.4, paid = T > CUES.Sign + 5.6;
  const pop = MOTION.pop(CUES.Sign + 5.6)(T);
  return <div style={{ position: 'absolute', inset: 0, background: 'rgba(20,32,46,.45)' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 52, background: PAPER, borderRadius: '22px 22px 0 0', boxShadow: '0 -8px 40px rgba(20,32,46,.25)', opacity: e1.o, transform: `translateY(${e1.y * 3}px)` }}>
      <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 6px' }}><span style={{ width: 40, height: 4, borderRadius: 999, background: 'rgba(20,32,46,.18)' }}></span></div>
      <div style={{ padding: '4px 20px 12px', borderBottom: '1px solid rgba(20,32,46,.1)' }}><div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>{[0, 1, 2].map(i => <span key={i} style={{ flex: 1, height: 3, borderRadius: 999, background: i <= (paying ? 2 : 1) ? INK : 'rgba(20,32,46,.15)' }}></span>)}</div><div style={{ ...serif, fontSize: 24 }}>{paying ? 'Payment' : 'Agreement'}</div><div style={{ fontSize: 13, color: MUTE, marginTop: 4 }}>The Velvet Hours · Sat, Nov 14 · $3,480 all-in · LA standard v2026.3</div></div>
      {!paying && <div style={{ padding: 18, opacity: e2.o }}>
        <div style={{ border: '1px solid rgba(20,32,46,.15)', borderRadius: 14, background: '#fff', padding: 14, fontSize: 12, lineHeight: 1.5, color: '#4a5260' }}><b style={{ color: INK }}>Performance agreement · Louisiana</b><br />The Velvet Hours will perform Dinner and dancing on Sat, Nov 14 for 120 guests. Governing law: Louisiana. Deposit held in escrow by Encore until 24 hours after the show.</div>
        <div style={{ marginTop: 16, fontSize: 12, fontWeight: 600, color: '#4a5260' }}>Signature · type your name exactly</div>
        <div style={{ marginTop: 6, height: 60, padding: '0 16px', borderRadius: 12, border: '1px solid rgba(20,32,46,.22)', borderBottom: `2px solid ${INK}`, background: '#fff', ...serif, fontStyle: 'italic', fontSize: 26, display: 'flex', alignItems: 'center' }}>{typed}<span style={{ width: 2, height: 30, background: INK, marginLeft: 2, opacity: sig < 1 ? 1 : 0 }}></span></div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginTop: 16 }}><span style={{ width: 22, height: 22, borderRadius: 6, border: `2px solid ${INK}`, background: sig >= 1 ? INK : '#fff', flexShrink: 0 }}></span><span style={{ fontSize: 14, lineHeight: 1.45 }}>I have read the agreement and the cancellation terms, and I sign as Dana Reyes.</span></div>
      </div>}
      {paying && <div style={{ padding: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 14, border: `2px solid ${INK}`, background: LINEN }}><span><span style={{ display: 'block', fontSize: 15, fontWeight: 600 }}>50 / 50</span><span style={{ display: 'block', fontSize: 12, color: MUTE }}>Half today, half a week before</span></span><span style={{ fontSize: 15, fontWeight: 600 }}>$1,740</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 14, border: '1px solid rgba(20,32,46,.2)', marginTop: 8 }}><span style={{ fontSize: 15, fontWeight: 600 }}>Visa ·· 4421</span><span style={{ fontSize: 12, color: MUTE }}>Card on file</span></div>
        <div style={{ marginTop: 16, height: 50, borderRadius: 12, background: INK, color: IVORY, fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: paid ? .6 : 1 }}>{paid ? 'Paying…' : 'Pay $1,740 today'}</div>
      </div>}
    </div>
    {paid && <div style={{ position: 'absolute', left: 16, right: 16, bottom: 110, padding: '12px 16px', borderRadius: 999, background: INK, color: IVORY, fontSize: 13, fontWeight: 500, boxShadow: '0 8px 24px rgba(20,32,46,.3)', transform: `scale(${pop})`, textAlign: 'center' }}>$1,740 held in escrow. Receipt on the thread.</div>}
  </div>;
}
function ScreenNight({ T, CUES }) {
  const e1 = MOTION.enter(CUES.Night + .2)(T), e2 = MOTION.enter(CUES.Night + .8)(T);
  const done = Math.min(4, Math.floor((T - CUES.Night - 1.2) / .9));
  const steps = [['Arrived at the dock', '5:30 PM'], ['Stage set and powered', '5:45 PM'], ['Line check', '6:00 PM'], ['Monitor mix', '6:15 PM']];
  const secs = Math.max(0, 6128 - Math.round((T - CUES.Night) * 60)); const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  return <div style={{ position: 'absolute', inset: 0 }}>
    <div style={{ position: 'absolute', top: 58, left: 16, right: 16, opacity: e1.o, transform: `translateY(${e1.y}px)` }}>
      <div style={{ ...serif, fontSize: 32 }}>Bookings</div>
      <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 16, background: INK, color: IVORY }}><span style={{ width: 48, height: 48, borderRadius: 12, background: `url(assets/photos/velvet.jpg) center top / cover` }}></span><span style={{ flex: 1 }}><span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, letterSpacing: '.12em', textTransform: 'uppercase', color: BRASS, fontWeight: 600 }}><span style={{ width: 7, height: 7, borderRadius: 999, background: BRASS, opacity: .5 + .5 * Math.sin(T * 4) }}></span>Night in progress</span><span style={{ display: 'block', ...serif, fontSize: 18, marginTop: 3 }}>The Velvet Hours</span><span style={{ display: 'block', fontSize: 12, opacity: .8, marginTop: 2 }}>Sat, Nov 14 · soundcheck {Math.max(0, done)} of 4 done</span></span><span style={{ ...serif, fontSize: 20, fontVariantNumeric: 'tabular-nums' }}>{mm}:{ss}</span></div>
    </div>
    <div style={{ position: 'absolute', top: 210, left: 16, right: 16, opacity: e2.o, transform: `translateY(${e2.y}px)`, border: '1px solid rgba(20,32,46,.15)', borderRadius: 16, padding: '14px 16px', background: '#fff' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span style={{ ...serif, fontSize: 18 }}>Soundcheck</span><span style={{ fontSize: 12, color: MUTE }}>{Math.max(0, done)} of 4 done</span></div>
      <div style={{ height: 4, borderRadius: 999, background: 'rgba(20,32,46,.12)', margin: '10px 0 12px', overflow: 'hidden' }}><div style={{ height: '100%', width: `${Math.max(0, done) / 4 * 100}%`, background: INK, transition: 'none' }}></div></div>
      {steps.map(([label, at], i) => <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0' }}><span style={{ width: 18, height: 18, borderRadius: 999, border: `2px solid ${i < done ? INK : i === done ? BRASS_INK : 'rgba(20,32,46,.3)'}`, background: i < done ? INK : 'transparent' }}></span><span style={{ flex: 1, fontSize: 14, color: i <= done ? INK : MUTE, fontWeight: i === done ? 600 : 400 }}>{label}</span><span style={{ fontSize: 12, color: i === done ? BRASS_INK : MUTE }}>{i < done ? 'Done' : i === done ? 'Now' : at}</span></div>)}
    </div>
    <div style={{ position: 'absolute', top: 440, left: 16, right: 16, padding: 14, borderRadius: 16, background: LINEN, fontSize: 13, lineHeight: 1.5, opacity: e2.o }}>Escrow releases to The Velvet Hours 24 hours after the last song, unless you report a problem. Overtime bills to your card only if you approve it.</div>
    <TabBar active={3} />
  </div>;
}
function Piece() {
  const { T, CUES, authoredTotal } = useComposition();
  const titleIn = MOTION.enter(0.2, .9)(T), titleOut = animate({ from: 1, to: 0, start: CUES.Explore - .5, end: CUES.Explore, ease: Easing.easeInCubic })(T);
  const phoneIn = animate({ from: 1300, to: 0, start: CUES.Explore - .6, end: CUES.Explore + .4, ease: Easing.easeOutCubic })(T);
  const zoomProfile = animate({ from: 1, to: 1.18, start: CUES.Profile + 2.2, end: CUES.Profile + 3.2, ease: Easing.easeInOutCubic })(T) * animate({ from: 1, to: 1 / 1.18, start: CUES.Sign - .4, end: CUES.Sign + .3, ease: Easing.easeInOutCubic })(T);
  const panProfile = animate({ from: 0, to: -140, start: CUES.Profile + 2.2, end: CUES.Profile + 3.2, ease: Easing.easeInOutCubic })(T) * animate({ from: 1, to: 0, start: CUES.Sign - .4, end: CUES.Sign + .3, ease: Easing.easeInOutCubic })(T);
  const closeIn = MOTION.enter(CUES.Close + .2, .8)(T);
  const phoneOut = animate({ from: 0, to: -1300, start: CUES.Close - .3, end: CUES.Close + .5, ease: Easing.easeInCubic })(T);
  const scale = 1.08 * zoomProfile;
  return <div style={{ position: 'absolute', inset: 0, background: INK, overflow: 'hidden', ...sans }}>
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 30% 20%, rgba(200,169,106,.18), transparent 55%)' }}></div>
    <Shot from={0} to={CUES.Explore}><div style={{ position: 'absolute', left: 160, top: 300, color: IVORY, opacity: titleIn.o * titleOut, transform: `translateY(${titleIn.y}px)` }}><div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><img src="assets/brand/encore-mark-brass.svg" alt="" style={{ width: 48, height: 48 }} /><span style={{ fontSize: 22, letterSpacing: '.14em', textTransform: 'uppercase', color: BRASS, fontWeight: 600 }}>Encore</span></div><div style={{ ...serif, fontSize: 112, lineHeight: 1, marginTop: 28, maxWidth: 1100 }}>Book the night. We handle the rest.</div><div style={{ fontSize: 30, opacity: .8, marginTop: 24 }}>From the first clip to the last song, in one place.</div></div></Shot>
    <Phone scale={scale} x={phoneIn + phoneOut + 300} y={panProfile}>
      <Shot from={CUES.Explore} to={CUES.Profile}><ScreenExplore T={T} CUES={CUES} /></Shot>
      <Shot from={CUES.Profile} to={CUES.Sign}><ScreenProfile T={T} CUES={CUES} /></Shot>
      <Shot from={CUES.Sign} to={CUES.Night}><ScreenProfile T={T} CUES={CUES} /><ScreenSign T={T} CUES={CUES} /></Shot>
      <Shot from={CUES.Night} to={authoredTotal}><ScreenNight T={T} CUES={CUES} /></Shot>
    </Phone>
    <Shot from={CUES.Close} to={authoredTotal}><div style={{ position: 'absolute', left: 160, top: 360, color: IVORY, opacity: closeIn.o, transform: `translateY(${closeIn.y}px)` }}><div style={{ ...serif, fontSize: 112, lineHeight: 1 }}>The talent they’ll ask for.</div><div style={{ fontSize: 30, opacity: .8, marginTop: 24 }}>encore.nola</div></div></Shot>
    <Captions items={[
      { at: CUES.Explore + .6, text: 'Browse by category, genre or neighborhood. Every price is all-in.' },
      { at: CUES.Profile + .4, text: 'Hear the act first. The quote moves as your night does.' },
      { at: CUES.Profile + 4.2, text: 'Saturday rate applied, fee and tax included.' },
      { at: CUES.Sign + .6, text: 'A standard contract for your state. Sign with your name.' },
      { at: CUES.Sign + 4.6, text: 'The deposit goes into escrow, not to a stranger’s Venmo.' },
      { at: CUES.Night + .6, text: 'On the night: check-in, soundcheck, and a person if anything slips.' },
      { at: CUES.Night + 4.6, until: CUES.Close, text: 'Payout releases 24 hours after the last song.' },
    ]} style={{ left: 160, right: 160, bottom: 110, fontSize: 34, color: IVORY, textAlign: 'left', ...sans }} />
  </div>;
}
window.EncoreWalkthrough = function EncoreWalkthrough() {
  return <CompositionStage width={1920} height={1080} scenes={window.OM_SCENES} playback={window.OM_PLAYBACK} bg={INK}><Piece /></CompositionStage>;
};
