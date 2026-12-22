/* Physica — accounts + cross-device sync (Firebase).
   Signed out: the site behaves exactly as before (favorites & notes in this browser only).
   Signed in: favorites & notes live in the account and sync across every device. */

/* Firebase loads in the background (Knovay 2.0, M1.5). It used to be imported statically, so if gstatic.com
   was blocked or unreachable (a school filter, an ad blocker, a flaky connection) this whole module failed:
   no light theme, no Labs menu, no slider value announcements. Now everything that does not need an account
   runs immediately, and accounts, sync and the visit counter start only once the SDK has loaded. */
const SDK = "https://www.gstatic.com/firebasejs/12.15.0/";
let initializeApp, getAuth, onAuthStateChanged, setPersistence, browserLocalPersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail,
  getFirestore, doc, getDoc, setDoc, onSnapshot, serverTimestamp, increment;

const KF = 'physica.favorites', KN = 'physica.notes';
let app, auth, db, fbState = 'loading';   // 'loading' | 'ready' | 'failed'
const firebaseReady = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')])
  .then(function (m) {
    ({ initializeApp } = m[0]);
    ({ getAuth, onAuthStateChanged, setPersistence, browserLocalPersistence, createUserWithEmailAndPassword,
       signInWithEmailAndPassword, signOut, GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail } = m[1]);
    ({ getFirestore, doc, getDoc, setDoc, onSnapshot, serverTimestamp, increment } = m[2]);
    app  = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db   = getFirestore(app);
    setPersistence(auth, browserLocalPersistence).catch(function(){});
    fbState = 'ready';
    return true;
  })
  .catch(function (e) {
    fbState = 'failed';
    console.warn('[physica] Firebase unavailable; favorites and notes stay in this browser:', e && (e.message || e));
    return false;
  });

/* =========================================================================
   LIGHT THEME — recolor each sim page's dark palette to light.
   Runs on sim pages only (the hub is already light); skips the account +
   report-widget styles (already light). Keeps each sim's saturated figure
   colors, lightens dark backgrounds, darkens light text.
   ========================================================================= */
(function lightTheme(){
  try {
    var file = (location.pathname.replace(/\/+$/,'').split('/').pop()) || 'index.html';
    if (file === 'index.html' || file === '') return;   // hub is statically light
    if (document.documentElement.hasAttribute('data-dark')) return;   // dark mode (knovay.com/settings/, or a dark device): the sims' own dark design
    if (document.body && document.body.classList.contains('lab-home')) return;   // home and field pages: already in the Knovay family look
    var EX = {'#7cc4ff':'#1560b8','#8fd0ff':'#1f74b5','#5aa8ee':'#2f6fb0','#5a9bff':'#2f5fc0','#9bd0f5':'#3a7fb5','#3a7fd0':'#2b5fa8','#3a5fb0':'#2b4f95','#6b9bff':'#3a5fc0','#9fd0ff':'#3a7fb5','#bfe3ff':'#4a7fb0','#cfe8ff':'#4a7fb0','#bfe1ff':'#4a7fb0','#eaf4ff':'#5a7f9c','#eef4fb':'#5a6472','#e6eef2':'#5a6472','#eef8fb':'#5a6472','#eafcff':'#5a7f8c','#ff8a5b':'#d65426','#ff7a59':'#cf4a20','#ff9a4d':'#cf6a15','#ffb37a':'#c07a2e','#ffb083':'#c07a2e','#ffb347':'#b9770e','#ff9b8a':'#c25136','#ffd9a3':'#b9861f','#ffe0a3':'#b9861f','#ffc46b':'#bf861f','#ffd27a':'#bf7c0f','#62d2a2':'#128a5e','#67e8a0':'#118a54','#4fc99a':'#0f8258','#8fe7c2':'#2f9a72','#8cd2b4':'#2f9a72','#8fe0b0':'#2f9a72','#bff0d6':'#3a9a72','#8fe6f2':'#128fa6','#7fe0ee':'#0e8fa6','#9fe9ff':'#0e8fa6','#aef0fa':'#0e8fa6','#56ccde':'#0e8fa6','#b89bff':'#6c46d6','#cdb6ff':'#7a5fd0','#9a90c0':'#6a5f95','#8f86b8':'#6a5f95','#b3aacc':'#6a6f8c','#ff6b6b':'#d43b3b','#ff8a8a':'#d24a4a','#ff9b9b':'#d24a4a','#eef1fb':'#1b2430','#efeefb':'#1b2430','#f6eef0':'#3a3040','#e6d2dc':'#7a5f6a','#9aa6cc':'#59626f','#6b76a0':'#596270','#9ab2cc':'#5a6b80','#9cc4cf':'#4a6b74','#d2dcf0':'#6b7480','#5a6e8c':'#5a6472','#6b86a0':'#5a6b80','#6b9a86':'#4a6b58','#5f8f9c':'#4a6b74','#c8a48c':'#8a6a52','#cca6aa':'#8a6a6e','#9a7670':'#7a5a54','#caa46a':'#8a6a3a','#c98fb0':'#8a5f74'};
    function lum(r,g,b){ return (r*299+g*587+b*114)/1000; }
    function hh(m){ var r=parseInt(m.slice(1,3),16),g=parseInt(m.slice(3,5),16),b=parseInt(m.slice(5,7),16),L=lum(r,g,b),s=Math.max(r,g,b)-Math.min(r,g,b); if(L<62)return '#ffffff'; if(L>206&&s<44)return '#1b2430'; if(L>172&&s<64)return '#5a6472'; return m; }
    function tx(str){ if(!str)return str;
      str=str.replace(/#[0-9a-fA-F]{6}/g,function(m){ var k=m.toLowerCase(); return EX[k]||hh(k); });
      str=str.replace(/rgba?\((\d+),\s*(\d+),\s*(\d+)([^)]*)\)/g,function(m,r,g,b,rest){ r=+r;g=+g;b=+b; var L=lum(r,g,b),s=Math.max(r,g,b)-Math.min(r,g,b),pre=/^rgba/i.test(m)?'rgba(':'rgb('; if(L<62)return pre+'255,255,255'+rest+')'; if(L>206&&s<44)return pre+'27,36,48'+rest+')'; if(L>172&&s<64)return pre+'90,100,114'+rest+')'; return m; });
      return str;
    }
    function skip(sel){ return sel && /pxa|kv-|#kv|\.kv|data-aw/.test(sel); }
    /* Text contrast (Knovay 2.0, M1.5): the palette above keeps each sim's hues, but several mid-tone text colours
       stayed too light on the light surfaces (#e2e7ea is the darkest of them). Any *text* colour (a `color`
       declaration, or a custom property used by one) that is a mid-tone is darkened, keeping its hue, until it
       reaches at least 4.5:1 on every light surface. White or near-white text (on coloured buttons) and dark text are left alone;
       fills, strokes and backgrounds are never touched. */
    var MAXL=0.10;    // relative luminance giving 4.5:1 even on the tinted chips (#cad7e1); 5.6:1 on #e2e7ea
    function lin(c){ c/=255; return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4); }
    function unlin(c){ c=c<=0.0031308?c*12.92:1.055*Math.pow(c,1/2.4)-0.055; return Math.max(0,Math.min(255,Math.round(c*255))); }
    function rgbOf(v){ var m=/^#([0-9a-f]{6})$/i.exec(v); if(m){ var h=m[1]; return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),null]; }
      m=/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+%?))?\s*\)$/i.exec(v); return m?[+m[1],+m[2],+m[3],m[4]==null?null:m[4]]:null; }
    function textSafe(v){ var c=rgbOf(String(v).trim()); if(!c)return v; var R=lin(c[0]),G=lin(c[1]),B=lin(c[2]),L=0.2126*R+0.7152*G+0.0722*B;
      if(L<=MAXL||L>=0.55)return v; var k=(MAXL-0.004)/L; var o=[unlin(R*k),unlin(G*k),unlin(B*k)];
      return (c[3]!=null?'rgba(':'rgb(')+o.join(', ')+(c[3]!=null?', '+c[3]:'')+')'; }
    var textVars={};
    function collect(rules){ for(var j=0;j<rules.length;j++){ var r=rules[j]; if(r.style&&!skip(r.selectorText)){ var m=/var\((--[\w-]+)/.exec(r.style.getPropertyValue('color')||''); if(m)textVars[m[1]]=1; } if(r.cssRules)collect(r.cssRules); } }
    function fixText(st){ var c=st.getPropertyValue('color'); if(c&&!/var\(/.test(c)){ var x=textSafe(c); if(x!==c)st.setProperty('color',x,st.getPropertyPriority('color')); }
      for(var k in textVars){ var v=st.getPropertyValue(k); if(v){ var y=textSafe(v.trim()); if(y!==v.trim())st.setProperty(k,y); } } }
    function walk(rules){ for(var j=0;j<rules.length;j++){ var r=rules[j]; if(r.style){ if(!skip(r.selectorText)){ var c=r.style.cssText,x=tx(c); if(x!==c)r.style.cssText=x; fixText(r.style); } } if(r.cssRules)walk(r.cssRules); } }
    for(var i0=0;i0<document.styleSheets.length;i0++){ try{ var rl0=document.styleSheets[i0].cssRules; if(rl0)collect(rl0); }catch(e){} }
    for(var i=0;i<document.styleSheets.length;i++){ var sh=document.styleSheets[i],rl; try{ rl=sh.cssRules; }catch(e){ continue; } if(rl)walk(rl); }
    document.querySelectorAll('[style]').forEach(function(el){ if(el.closest && el.closest('#pxa-ov,#pxa-chip,.pxa-sw,#pxa-bar,.kv-strip,#kv-report-card,#kv-report-btn,#kv-report-ov'))return; var c=el.getAttribute('style'),x=tx(c); if(x!==c)el.setAttribute('style',x); fixText(el.style); });
    document.querySelectorAll('[fill],[stroke],[stop-color]').forEach(function(el){ if(el.closest && el.closest('.kv-strip,#pxa-bar,.pxa-sw,#kv-report-card,#kv-report-btn,#kv-report-ov'))return; ['fill','stroke','stop-color'].forEach(function(a){ var v=el.getAttribute(a); if(v){ var x=tx(v); if(x!==v)el.setAttribute(a,x); } }); });
    var g=document.createElement('style'); g.textContent='html,body{background:#e7ecef !important}'; (document.head||document.documentElement).appendChild(g);
  } catch(e) {}
})();

/* =========================================================================
   DATA BRIDGE — localStorage <-> Firestore
   ========================================================================= */
const origSet = Storage.prototype.setItem;
let applying = false;          // true while we write remote data into localStorage
let currentUser = null;
let unsub = null;
let pushTimer = null;

function readLocal(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
function writeLocal(k, v) {
  applying = true;
  try { origSet.call(localStorage, k, JSON.stringify(v)); } finally { applying = false; }
}
function fireChange() { try { window.dispatchEvent(new Event('physica:change')); } catch (e) {} }

/* Intercept every localStorage write. When a signed-in user changes favorites/notes
   (star toggle, note edit, restore, clear) we debounce-push the whole set to their account. */
Storage.prototype.setItem = function (key, value) {
  origSet.call(this, key, value);
  if (this === window.localStorage && !applying && (key === KF || key === KN)) schedulePush();
};

function schedulePush() {
  if (!currentUser || !db) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushNow, 600);
}
async function pushNow() {
  if (!currentUser || !db) return;
  try {
    await setDoc(doc(db, 'users', currentUser.uid), {
      favorites: readLocal(KF, []),
      notes: readLocal(KN, {}),
      updatedAt: serverTimestamp()
    });
  } catch (e) { console.warn('[physica] sync up failed:', e && (e.code || e.message)); }
}

/* Live remote -> local. Skip our own pending writes so we never loop. */
function subscribe(uid) {
  if (unsub) { unsub(); unsub = null; }
  unsub = onSnapshot(doc(db, 'users', uid),
    function (snap) {
      if (snap.metadata && snap.metadata.hasPendingWrites) return;
      if (!snap.exists()) return;
      const d = snap.data() || {};
      writeLocal(KF, Array.isArray(d.favorites) ? d.favorites : []);
      writeLocal(KN, (d.notes && typeof d.notes === 'object') ? d.notes : {});
      fireChange();
    },
    function (err) { console.warn('[physica] sync listener error:', err && (err.code || err.message)); }
  );
}

/* On login, union this browser's data with the account so nothing is ever lost. */
async function mergeOnLogin(uid) {
  const ref = doc(db, 'users', uid);
  let cloudFav = [], cloudNotes = {};
  try {
    const s = await getDoc(ref);
    if (s.exists()) {
      const d = s.data() || {};
      if (Array.isArray(d.favorites)) cloudFav = d.favorites;
      if (d.notes && typeof d.notes === 'object') cloudNotes = d.notes;
    }
  } catch (e) { console.warn('[physica] initial read failed:', e && (e.code || e.message)); }

  const localFav = readLocal(KF, []), localNotes = readLocal(KN, {});
  const mergedFav = Array.from(new Set(cloudFav.concat(localFav)));
  const mergedNotes = Object.assign({}, cloudNotes, localNotes); // local edits win on conflict

  writeLocal(KF, mergedFav);
  writeLocal(KN, mergedNotes);
  fireChange();
  try {
    await setDoc(ref, { favorites: mergedFav, notes: mergedNotes, updatedAt: serverTimestamp() });
  } catch (e) { console.warn('[physica] merge write failed:', e && (e.code || e.message)); }
}

/* =========================================================================
   AUTH STATE
   ========================================================================= */
firebaseReady.then(function (ok) {
  if (!ok || !auth) return;
  onAuthStateChanged(auth, async function (user) {
    currentUser = user || null;
    paintChip();
    if (user) {
      await mergeOnLogin(user.uid);
      subscribe(user.uid);
    } else if (unsub) { unsub(); unsub = null; }
  });
});

/* =========================================================================
   UI — the Physica bar (account, copy link, Labs menu) + sign-in modal
   ========================================================================= */
const CSS = `
#pxa-bar{background:#fff;border-bottom:1px solid #D9DEE5;font-family:"Source Sans 3","Segoe UI",Roboto,Helvetica,Arial,sans-serif;position:relative;z-index:60}
#pxa-bar *{box-sizing:border-box}
.pxa-bar-in{max-width:1180px;margin:0 auto;padding:0 32px;min-height:60px;display:flex;align-items:center;gap:10px 22px;flex-wrap:wrap}
.pxa-brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:#1C2430;font-weight:800;font-size:21px;letter-spacing:-.01em}
.pxa-brand svg{width:32px;height:32px;display:block}
.pxa-brand:hover span{text-decoration:underline;text-decoration-color:#6C46D6;text-decoration-thickness:2px;text-underline-offset:4px}
.pxa-crumbs{display:flex;gap:18px;font-size:16px;font-weight:600}
.pxa-crumbs a{color:#4A5565;text-decoration:none}
.pxa-crumbs a:hover{color:#1C2430;text-decoration:underline}
#pxa-top{margin-left:auto;display:flex;align-items:center;gap:8px}
@media(max-width:700px){.pxa-bar-in{padding:0 14px;gap:8px 14px}.pxa-brand span{display:none}.pxa-crumbs{font-size:15px}}
html[data-dark] #pxa-bar{background:#152130;border-bottom-color:#2A3748}
html[data-dark] .pxa-brand{color:#E6EBF2}
html[data-dark] .pxa-crumbs a{color:#B9C3D0}
html[data-dark] .pxa-crumbs a:hover{color:#fff}
html[data-dark] #pxa-chip,html[data-dark] .pxa-sw-btn,html[data-dark] .pxa-copy{background:#1B2A3C;color:#E6EBF2;border-color:#33445A}
html.kv-embed #pxa-bar{display:none}
#pxa-chip{display:flex;align-items:center;gap:8px;
  background:#fff;color:#1C2430;border:1.5px solid #D9DEE5;
  font:600 15px "Source Sans 3","Segoe UI",Roboto,Helvetica,Arial,sans-serif;padding:7px 12px 7px 8px;border-radius:6px;cursor:pointer}
#pxa-chip:hover{border-color:#6C46D6}
#pxa-chip .pxa-av{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font:700 12px Inter,sans-serif;color:#ffffff;background:linear-gradient(135deg,#1f74b5,#6c46d6);
  background-size:cover;background-position:center;overflow:hidden;flex:0 0 auto}
.pxa-sw{position:relative}
.pxa-sw-btn{display:flex;align-items:center;gap:8px;background:#fff;color:#1C2430;
  border:1.5px solid #D9DEE5;font:600 15px "Source Sans 3","Segoe UI",Roboto,Helvetica,Arial,sans-serif;padding:7px 12px;border-radius:6px;
  cursor:pointer}
.pxa-sw-btn:hover{border-color:#6C46D6}
.pxa-sw-btn svg{display:block;flex:0 0 auto;width:22px;height:22px}
.pxa-sw-chev{font-size:10px;color:#59626f;transition:transform .15s}
.pxa-sw.open .pxa-sw-chev{transform:rotate(180deg)}
.pxa-sw-menu{position:absolute;top:calc(100% + 8px);right:0;min-width:200px;background:#ffffff;
  border:1px solid #D9DEE5;border-radius:8px;box-shadow:0 20px 50px -14px rgba(0,0,0,.78);
  padding:6px;display:none;z-index:10000}
.pxa-sw.open .pxa-sw-menu{display:block}
.pxa-sw-menu a{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:6px;text-decoration:none;
  color:#1C2430;font-size:15.5px;font-weight:600}
.pxa-sw-menu a:hover{background:rgba(40,58,84,.12)}
.pxa-sw-ic{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;font-size:13px;flex:none;line-height:1}
.pxa-sw-cur{font-weight:700}
.pxa-sw-tick{margin-left:auto;color:#6C46D6;font-size:13px}
.pxa-copy{display:flex;align-items:center;gap:7px;background:#fff;color:#1C2430;
  border:1.5px solid #D9DEE5;font:600 15px "Source Sans 3","Segoe UI",Roboto,Helvetica,Arial,sans-serif;padding:7px 12px;border-radius:6px;
  cursor:pointer}
.pxa-copy:hover{border-color:#6C46D6}
.pxa-copy svg{display:block;flex:0 0 auto}
@media (max-width:600px){.pxa-copy span{display:none}}
@media (max-width:520px){.pxa-sw-btn span:not(.pxa-sw-chev){display:none}}
#pxa-ov{position:fixed;inset:0;z-index:10001;display:none;align-items:center;justify-content:center;
  background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
#pxa-ov.on{display:flex}
#pxa-modal{width:min(400px,94vw);background:rgba(255,255,255,.98);border:1px solid rgba(40,58,84,.28);
  border-radius:18px;box-shadow:0 40px 120px -30px rgba(0,0,0,.9);padding:26px 26px 24px;
  font-family:Inter,system-ui,sans-serif;color:#1b2430;position:relative}
#pxa-modal h2{font-family:Fraunces,Georgia,serif;font-weight:600;font-size:24px;margin:0 0 4px}
#pxa-modal .pxa-sub{font-size:13px;color:#59626f;line-height:1.55;margin:0 0 18px}
#pxa-modal label{display:block;font-size:12px;color:#59626f;margin:12px 0 5px;font-weight:500}
#pxa-modal input{width:100%;box-sizing:border-box;background:rgba(255,255,255,.7);border:1px solid rgba(40,58,84,.28);
  color:#1b2430;font:14px Inter,sans-serif;padding:11px 13px;border-radius:10px;outline:none}
#pxa-modal input:focus{border-color:rgba(31,111,178,.65)}
#pxa-modal .pxa-primary{width:100%;margin-top:18px;background:linear-gradient(135deg,#1668c4,#6c46d6);color:#ffffff;
  border:0;font:700 14px Inter,sans-serif;padding:12px;border-radius:11px;cursor:pointer}
#pxa-modal .pxa-primary:disabled{opacity:.55;cursor:default}
#pxa-modal .pxa-or{display:flex;align-items:center;gap:12px;color:#8a92a0;font-size:11.5px;margin:16px 0}
#pxa-modal .pxa-or::before,#pxa-modal .pxa-or::after{content:"";flex:1;height:1px;background:rgba(40,58,84,.2)}
#pxa-modal .pxa-google{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;
  background:#fff;color:#1f2430;border:0;font:600 14px Inter,sans-serif;padding:11px;border-radius:11px;cursor:pointer}
#pxa-modal .pxa-google:hover{background:#f1f3f7}
#pxa-modal .pxa-foot{margin-top:16px;font-size:12.5px;color:#59626f;text-align:center;line-height:1.7}
#pxa-modal .pxa-link{color:#1668c4;cursor:pointer;background:0;border:0;font:inherit;padding:0}
#pxa-modal .pxa-link:hover{text-decoration:underline}
#pxa-modal .pxa-msg{margin-top:14px;font-size:12.5px;line-height:1.5;padding:9px 12px;border-radius:9px;display:none}
#pxa-modal .pxa-msg.err{display:block;background:rgba(214,84,38,.12);border:1px solid rgba(214,84,38,.4);color:#a8341a}
#pxa-modal .pxa-msg.ok{display:block;background:rgba(18,138,94,.12);border:1px solid rgba(18,138,94,.4);color:#0c5e46}
#pxa-x{position:absolute;top:14px;right:15px;background:0;border:0;color:#8a92a0;font-size:22px;line-height:1;cursor:pointer}
#pxa-x:hover{color:#1b2430}
#pxa-acct{font-size:13.5px;color:#59626f;line-height:1.6}
#pxa-acct b{color:#1b2430}
#pxa-modal .pxa-signout{width:100%;margin-top:18px;background:rgba(214,84,38,.1);border:1px solid rgba(214,84,38,.4);
  color:#a8341a;font:600 13.5px Inter,sans-serif;padding:11px;border-radius:11px;cursor:pointer}
#pxa-modal .pxa-signout:hover{background:rgba(214,84,38,.16)}
`;

let chip, ov, modal, mode = 'signin';

function friendly(e) {
  const c = e && e.code || '';
  const map = {
    'auth/invalid-email': "That doesn't look like a valid email address.",
    'auth/missing-password': "Please enter your password.",
    'auth/user-not-found': "Email or password is incorrect.",
    'auth/wrong-password': "Email or password is incorrect.",
    'auth/invalid-credential': "Email or password is incorrect.",
    'auth/email-already-in-use': "An account with this email already exists — try signing in instead.",
    'auth/weak-password': "Password should be at least 6 characters.",
    'auth/popup-closed-by-user': "Sign-in window was closed before finishing.",
    'auth/cancelled-popup-request': "Sign-in was cancelled.",
    'auth/popup-blocked': "Your browser blocked the popup — allow popups for this site and try again.",
    'auth/unauthorized-domain': "This site isn't authorized for sign-in yet. (Add its domain in Firebase → Authentication → Settings.)",
    'auth/network-request-failed': "Network error — check your connection and try again.",
    'auth/too-many-requests': "Too many attempts. Please wait a moment and try again."
  };
  return map[c] || (e && e.message) || "Something went wrong. Please try again.";
}

function el(tag, attrs, html) {
  const n = document.createElement(tag);
  if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (html != null) n.innerHTML = html;
  return n;
}

/* Cross-product "labs" switcher — added to the top-right cluster on every page.
   Skipped when the page already has an inline switcher (the hub's #psw). */
function buildLabSwitcher() {
  const wrap = el('div', { id: 'pxa-sw', class: 'pxa-sw' },
    '<button type="button" class="pxa-sw-btn" aria-haspopup="true" aria-expanded="false" aria-label="Physica: switch labs">'
    + '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#6C46D6"/><path d="M14 13 H50" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M32 13 L43 42" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M19 40 A30 30 0 0 0 45 40" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="3 4" stroke-linecap="round" opacity=".8"/><circle cx="43" cy="43" r="7.5" fill="#F2B632" stroke="#6C46D6" stroke-width="2"/></svg>'
    + '<span>Physica</span><span class="pxa-sw-chev">▾</span></button>'
    + '<div class="pxa-sw-menu" role="menu">'
    + '<a role="menuitem" href="https://knovay.com/"><span class="pxa-sw-ic" style="background:transparent"><svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true" style="display:block"><rect width="64" height="64" rx="14" fill="#12305A"/><ellipse cx="32" cy="32" rx="23" ry="9" transform="rotate(-25 32 32)" fill="none" stroke="#fff" stroke-width="2.6"/><polygon points="32,19 34.55,29.45 45,32 34.55,34.55 32,45 29.45,34.55 19,32 29.45,29.45" fill="#F2B632" stroke="#12305A" stroke-width="2" stroke-linejoin="round"/><circle cx="51.95" cy="27.66" r="3.8" fill="#fff" stroke="#12305A" stroke-width="1.6"/></svg></span> Knovay home</a>'
    + '<a role="menuitem" href="https://geoproof.knovay.com/"><span class="pxa-sw-ic" style="background:transparent"><svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true" style="display:block"><rect width="64" height="64" rx="14" fill="#1F6FB2"/><path d="M16 48 L48 48 L16 16 Z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><rect x="16" y="39" width="9" height="9" fill="#F2B632"/><path d="M16 48 L48 48 L16 16 Z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg></span> GeoProof</a>'
    + '<a role="menuitem" class="pxa-sw-cur" aria-current="page" href="https://physica.knovay.com/"><span class="pxa-sw-ic" style="background:transparent"><svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true" style="display:block"><rect width="64" height="64" rx="14" fill="#6C46D6"/><path d="M14 13 H50" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M32 13 L43 42" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M19 40 A30 30 0 0 0 45 40" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="3 4" stroke-linecap="round" opacity=".8"/><circle cx="43" cy="43" r="7.5" fill="#F2B632" stroke="#6C46D6" stroke-width="2"/></svg></span> Physica <span class="pxa-sw-tick">✓</span></a>'
    + '<a role="menuitem" href="https://calculo.knovay.com/"><span class="pxa-sw-ic" style="background:transparent"><svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true" style="display:block"><rect width="64" height="64" rx="14" fill="#0E8A67"/><path d="M10 47 C22 47 26 19 54 17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M13.3 46.8 L38.7 16.1" stroke="#F2B632" stroke-width="3.4" stroke-linecap="round"/><circle cx="26" cy="31.75" r="5.4" fill="#F2B632" stroke="#0E8A67" stroke-width="2"/></svg></span> Calculo</a>'
    + '<a role="menuitem" href="https://knovay.com/linear-algebra/"><span class="pxa-sw-ic" style="background:transparent"><svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true" style="display:block"><rect width="64" height="64" rx="14" fill="#5A7A0A"/><path d="M14 48 L36 40 L50 14 L28 22 Z" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 48 L36 40" stroke="#F2B632" stroke-width="5" stroke-linecap="round"/><path d="M14 48 L28 22" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg></span> Linearia</a>'
    + '<a role="menuitem" href="https://uil.knovay.com/"><span class="pxa-sw-ic" style="background:transparent"><svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true" style="display:block"><g transform="scale(2)"><rect width="32" height="32" rx="7" fill="#f7c600"/><path d="M8.5 23.5 L20.5 11.5 L23.5 14.5 L11.5 26.5 L7.5 27.5 Z" fill="#141518"/><path d="M21.8 10.2 L23.3 8.7 L26.3 11.7 L24.8 13.2 Z" fill="#d1121f"/></g></svg></span> UIL Practice</a>'
    + '<a role="menuitem" href="https://knovay.com/games/"><span class="pxa-sw-ic" style="background:transparent"><svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true" style="display:block"><rect width="64" height="64" rx="14" fill="#A63D3D"/><rect x="14" y="14" width="16" height="16" rx="3.5" fill="#fff"/><rect x="34" y="14" width="16" height="16" rx="3.5" fill="#F2B632"/><rect x="14" y="34" width="16" height="16" rx="3.5" fill="#fff"/><rect x="34" y="34" width="16" height="16" rx="3.5" fill="#fff"/></svg></span> Math Games</a>'
    + '<a role="menuitem" href="https://knovay.com/settings/"><span class="pxa-sw-ic" style="background:rgba(74,85,101,.14);color:#4a5565"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false" style="display:block"><path fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-width="1" stroke-linejoin="round" d="M10.23 4.61 L10.43 1.52 L13.57 1.52 L13.77 4.61 L15.97 5.52 L18.31 3.48 L20.52 5.69 L18.48 8.03 L19.39 10.23 L22.48 10.43 L22.48 13.57 L19.39 13.77 L18.48 15.97 L20.52 18.31 L18.31 20.52 L15.97 18.48 L13.77 19.39 L13.57 22.48 L10.43 22.48 L10.23 19.39 L8.03 18.48 L5.69 20.52 L3.48 18.31 L5.52 15.97 L4.61 13.77 L1.52 13.57 L1.52 10.43 L4.61 10.23 L5.52 8.03 L3.48 5.69 L5.69 3.48 L8.03 5.52 Z M15.7 12 A3.7 3.7 0 1 0 8.3 12 A3.7 3.7 0 1 0 15.7 12 Z"/></svg></span> Settings</a>'
    + '</div>');
  const btn = wrap.querySelector('.pxa-sw-btn');
  btn.addEventListener('click', function (e) { e.stopPropagation(); const o = wrap.classList.toggle('open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  document.addEventListener('click', function (e) { if (wrap.classList.contains('open') && !wrap.contains(e.target)) { wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap.classList.contains('open')) { wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
  return wrap;
}

/* ---- copy-link-to-setup: share a simulator at its current settings ----
   Encodes the page's control values into ?setup= and restores them on load.
   Only appears on pages that actually have tunable controls (the simulators). */
function pxaOwnUI(c) { return c.closest && (c.closest('#pxa-ov') || c.closest('#pxa-top') || c.closest('#kv-report-ov')); }
function collectState() {
  var out = {};
  document.querySelectorAll('input[id], select[id]').forEach(function (c) {
    if (pxaOwnUI(c)) return;                       // skip our own account / switcher / report inputs
    var t = (c.type || '').toLowerCase();
    if (t === 'checkbox') out[c.id] = c.checked ? 1 : 0;
    else if (t === 'radio') { if (c.checked) out[c.id] = c.value; }
    else out[c.id] = c.value;
  });
  // segmented preset controls (Physica house style: <div class="seg" id="..."> with the active <button class="on">)
  var seg = {};
  document.querySelectorAll('.seg[id]').forEach(function (g) {
    if (pxaOwnUI(g)) return;
    var btns = Array.prototype.slice.call(g.querySelectorAll('button'));
    var i = -1; btns.forEach(function (b, k) { if (b.classList.contains('on')) i = k; });
    if (i >= 0) seg[g.id] = i;
  });
  if (Object.keys(seg).length) out.__seg = seg;
  return out;
}
function applyState(obj) {
  Object.keys(obj).forEach(function (id) {
    if (id === '__seg') return;
    var c = document.getElementById(id);
    if (!c || pxaOwnUI(c)) return;
    var t = (c.type || '').toLowerCase();
    if (t === 'checkbox') c.checked = (obj[id] == 1);
    else if (t === 'radio') c.checked = (String(c.value) === String(obj[id]));
    else c.value = obj[id];
    try { c.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
    try { c.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
  });
  if (obj.__seg) Object.keys(obj.__seg).forEach(function (gid) {   // restore preset buttons by clicking the right one
    var g = document.getElementById(gid); if (!g) return;
    var btns = g.querySelectorAll('button'); var i = obj.__seg[gid];
    if (btns[i] && !btns[i].classList.contains('on')) { try { btns[i].click(); } catch (e) {} }
  });
}
function applyStateFromURL() {
  try {
    var raw = new URLSearchParams(location.search).get('setup');
    if (!raw) return;
    var obj = JSON.parse(raw);
    if (obj && typeof obj === 'object') applyState(obj);
  } catch (e) {}
}
function fallbackCopy(text, ok) {
  try {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
    if (ok) ok();
  } catch (e) {}
}
function buildCopyLink() {
  var b = el('button', { type: 'button', class: 'pxa-copy', 'aria-label': 'Copy link to this setup' },
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10 13a4 4 0 0 0 5.66 0l3-3a4 4 0 1 0-5.66-5.66l-1.5 1.5M14 11a4 4 0 0 0-5.66 0l-3 3a4 4 0 1 0 5.66 5.66l1.5-1.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Copy link</span>');
  b.addEventListener('click', function () {
    var url = location.origin + location.pathname + '?setup=' + encodeURIComponent(JSON.stringify(collectState()));
    function ok() { var t = b.querySelector('span'); if (t) { var old = t.textContent; t.textContent = 'Copied ✓'; b.setAttribute('aria-label', 'Link copied'); setTimeout(function () { t.textContent = old; b.setAttribute('aria-label', 'Copy link to this setup'); }, 1600); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function () { fallbackCopy(url, ok); });
    else fallbackCopy(url, ok);
  });
  return b;
}

function buildUI() {
  if (document.getElementById('pxa-chip')) return;
  document.head.appendChild(el('style', null, CSS));

  const bar = el('div', { id: 'pxa-bar' },
    '<div class="pxa-bar-in"><a class="pxa-brand" href="index.html" aria-label="Physica home"><svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#6C46D6"/><path d="M14 13 H50" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M32 13 L43 42" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M19 40 A30 30 0 0 0 45 40" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="3 4" stroke-linecap="round" opacity=".8"/><circle cx="43" cy="43" r="7.5" fill="#F2B632" stroke="#6C46D6" stroke-width="2"/></svg><span>Physica</span></a>'
    + '<nav class="pxa-crumbs" aria-label="Physica"></nav></div>');
  const crumbs = bar.querySelector('.pxa-crumbs');
  // a simulator's own top row (brand + back links) moves into the bar
  const oldNav = document.querySelector('body > nav.nav');
  if (oldNav && !document.body.classList.contains('lab-home')) {
    oldNav.querySelectorAll('.links a').forEach(function (a) {
      var h = a.getAttribute('href') || '';
      if (h === 'index.html' || h === './' || h === '/') return;
      crumbs.appendChild(a.cloneNode(true));
    });
    oldNav.style.display = 'none';
  }
  const top = el('div', { id: 'pxa-top' });
  const hasControls = document.querySelector('input[type=range], input[type=number], select');
  if (hasControls) top.appendChild(buildCopyLink());                        // simulators only
  if (!document.getElementById('psw')) top.appendChild(buildLabSwitcher());  // hub already has an inline switcher

  chip = el('button', { id: 'pxa-chip' });
  chip.addEventListener('click', openModal);
  top.appendChild(chip);
  bar.querySelector('.pxa-bar-in').appendChild(top);
  const strip = document.querySelector('body > .kv-strip');
  if (strip) strip.insertAdjacentElement('afterend', bar); else document.body.insertBefore(bar, document.body.firstChild);

  if (hasControls) {
    if (document.readyState === 'complete') setTimeout(applyStateFromURL, 90);
    else window.addEventListener('load', function () { setTimeout(applyStateFromURL, 90); });
  }

  ov = el('div', { id: 'pxa-ov' });
  modal = el('div', { id: 'pxa-modal' });
  ov.appendChild(modal);
  ov.addEventListener('click', function (e) { if (e.target === ov) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  document.body.appendChild(ov);

  paintChip();
  firebaseReady.then(initVisitCounter);
}

/* =========================================================================
   VISIT COUNTER — global, server-side (Firestore stats/site.visits)
   Displays live in #visitCount if present (hub). Counts once per browser session.
   ========================================================================= */
function initVisitCounter() {
  if (!db) return;
  var el = document.getElementById('visitCount');   // may be absent — counting still runs
  try { var cv = parseInt(localStorage.getItem('physica.vc') || '', 10);   // instant paint from cache (no "—" flash on repeat visits)
        if (el && !isNaN(cv)) { el.textContent = cv.toLocaleString(); var l0 = document.getElementById('visitLine'); if (l0) l0.style.visibility = 'visible'; } } catch (e) {}
  var ref = doc(db, 'stats', 'site');
  // Live display — ticks up as other visitors arrive.
  onSnapshot(ref,
    function (s) {
      var v = (s.exists() && typeof s.data().visits === 'number') ? s.data().visits : 0;
      try { localStorage.setItem('physica.vc', String(v)); } catch (e) {}
      if (el) el.textContent = v.toLocaleString();
      var line = document.getElementById('visitLine'); if (line) line.style.visibility = 'visible';
    },
    function (e) { console.warn('[physica] visit counter read:', e && (e.code || e.message)); }
  );
  // Count this visit once per browser session.
  try {
    if (!sessionStorage.getItem('physica.counted')) {
      sessionStorage.setItem('physica.counted', '1');
      setDoc(ref, { visits: increment(1) }, { merge: true })
        .catch(function (e) { console.warn('[physica] visit counter write:', e && (e.code || e.message)); });
    }
  } catch (e) { /* sessionStorage unavailable — skip counting, still displays */ }
}

function paintChip() {
  if (!chip) return;
  if (currentUser) {
    const label = currentUser.displayName || (currentUser.email || 'Account').split('@')[0];
    const av = currentUser.photoURL
      ? '<span class="pxa-av" aria-hidden="true" style="background-image:url(' + currentUser.photoURL + ')"></span>'
      : '<span class="pxa-av" aria-hidden="true">' + (label[0] || '?').toUpperCase() + '</span>';
    chip.innerHTML = av + '<span>' + escapeHtml(label) + '</span>';
    chip.setAttribute('aria-label', 'Account: ' + label);
  } else {
    chip.innerHTML = '<span class="pxa-av" aria-hidden="true">↪</span><span>Sign in</span>';
    chip.setAttribute('aria-label', 'Sign in');
  }
}
function escapeHtml(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }

function openModal() { renderModal(); ov.classList.add('on'); }
function closeModal() { if (ov) ov.classList.remove('on'); }

function renderModal() {
  if (!auth) {
    const loading = fbState === 'loading';
    modal.innerHTML = '<button id="pxa-x" aria-label="Close">&times;</button>'
      + (loading ? '<h2>Sign-in is still loading</h2><p class="pxa-sub">Give it a moment, then try again.</p>'
                 : '<h2>Sign-in unavailable</h2><p class="pxa-sub">The sign-in service could not load (a network filter or blocker may be stopping it). Your favorites and notes are still saved in this browser.</p>');
    modal.querySelector('#pxa-x').addEventListener('click', closeModal);
    if (loading) firebaseReady.then(function () { if (ov && ov.classList.contains('on')) renderModal(); });
    return;
  }
  if (currentUser) return renderAccount();

  const signup = mode === 'signup';
  modal.innerHTML =
    '<button id="pxa-x" aria-label="Close">&times;</button>'
    + '<h2>' + (signup ? 'Create your account' : 'Welcome back') + '</h2>'
    + '<p class="pxa-sub">' + (signup
        ? 'Save your favorites and private notes to your account and pick them up on any device.'
        : 'Sign in to sync your favorites and notes across every device.') + '</p>'
    + '<label for="pxa-email">Email</label><input id="pxa-email" type="email" autocomplete="email" placeholder="you@example.com">'
    + '<label for="pxa-pass">Password</label><input id="pxa-pass" type="password" autocomplete="' + (signup ? 'new-password' : 'current-password') + '" placeholder="' + (signup ? 'At least 6 characters' : 'Your password') + '">'
    + (signup ? '' : '<div style="text-align:right;margin-top:7px"><button class="pxa-link" id="pxa-forgot">Forgot password?</button></div>')
    + '<button class="pxa-primary" id="pxa-go">' + (signup ? 'Create account' : 'Sign in') + '</button>'
    + '<div class="pxa-or">or</div>'
    + '<button class="pxa-google" id="pxa-google">' + googleSVG() + 'Continue with Google</button>'
    + '<div class="pxa-msg" id="pxa-msg"></div>'
    + '<div class="pxa-foot">' + (signup
        ? 'Already have an account? <button class="pxa-link" id="pxa-toggle">Sign in</button>'
        : 'New to Physica? <button class="pxa-link" id="pxa-toggle">Create an account</button>')
    + '<br><a href="https://knovay.com/privacy.html" target="_blank" rel="noopener">How we handle your account</a></div>';

  modal.querySelector('#pxa-x').addEventListener('click', closeModal);
  modal.querySelector('#pxa-toggle').addEventListener('click', function () { mode = signup ? 'signin' : 'signup'; renderModal(); });
  modal.querySelector('#pxa-go').addEventListener('click', emailSubmit);
  modal.querySelector('#pxa-google').addEventListener('click', googleSubmit);
  const forgot = modal.querySelector('#pxa-forgot');
  if (forgot) forgot.addEventListener('click', forgotPass);
  modal.querySelector('#pxa-pass').addEventListener('keydown', function (e) { if (e.key === 'Enter') emailSubmit(); });
  setTimeout(function () { const em = modal.querySelector('#pxa-email'); if (em) em.focus(); }, 60);
}

function renderAccount() {
  const u = currentUser;
  modal.innerHTML =
    '<button id="pxa-x" aria-label="Close">&times;</button>'
    + '<h2>Your account</h2>'
    + '<p id="pxa-acct">Signed in as <b>' + escapeHtml(u.email || u.displayName || 'your account') + '</b>.<br>'
    + 'Your favorites and notes sync automatically across every device you sign in on.</p>'
    + '<div class="pxa-msg ok" style="display:block">✓ Syncing is on for this browser.</div>'
    + '<button class="pxa-signout" id="pxa-out">Sign out</button>';
  modal.querySelector('#pxa-x').addEventListener('click', closeModal);
  modal.querySelector('#pxa-out').addEventListener('click', function () {
    signOut(auth).then(closeModal).catch(function (e) { msg(friendly(e), 'err'); });
  });
}

function msg(text, kind) {
  const m = modal.querySelector('#pxa-msg');
  if (!m) return;
  m.className = 'pxa-msg ' + (kind || 'err');
  m.textContent = text;
}
function busy(on) {
  const b = modal.querySelector('#pxa-go'); if (b) { b.disabled = on; b.textContent = on ? 'Please wait…' : (mode === 'signup' ? 'Create account' : 'Sign in'); }
}

async function emailSubmit() {
  const email = (modal.querySelector('#pxa-email') || {}).value || '';
  const pass = (modal.querySelector('#pxa-pass') || {}).value || '';
  if (!email.trim()) return msg('Please enter your email.', 'err');
  if (!pass) return msg('Please enter your password.', 'err');
  busy(true);
  try {
    if (mode === 'signup') await createUserWithEmailAndPassword(auth, email.trim(), pass);
    else await signInWithEmailAndPassword(auth, email.trim(), pass);
    closeModal();
  } catch (e) { msg(friendly(e), 'err'); }
  finally { busy(false); }
}

async function googleSubmit() {
  try {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
    closeModal();
  } catch (e) { msg(friendly(e), 'err'); }
}

async function forgotPass() {
  const email = (modal.querySelector('#pxa-email') || {}).value || '';
  if (!email.trim()) return msg('Enter your email above, then tap “Forgot password?” again.', 'err');
  try {
    await sendPasswordResetEmail(auth, email.trim());
    msg('Password reset link sent to ' + email.trim() + '. Check your inbox.', 'ok');
  } catch (e) { msg(friendly(e), 'err'); }
}

function googleSVG() {
  return '<svg width="17" height="17" viewBox="0 0 48 48" style="flex:0 0 auto">'
    + '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>'
    + '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>'
    + '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>'
    + '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>'
    + '</svg>';
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI);
else buildUI();

/* Accessibility (Knovay 2.0, M1.5): announce slider values together with their units.
   Sliders carry data-unit (added by knovay/tools/a11y/label-controls.py); screen readers then hear
   "25 meters per second" instead of a bare "25". Values set by the simulation are re-read on focus. */
(function () {
  function sync(el) { var u = el.getAttribute('data-unit'); if (u) el.setAttribute('aria-valuetext', el.value + ' ' + u); }
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('input[type="range"][data-unit]'), function (el) {
      sync(el); ['input', 'change', 'focus'].forEach(function (t) { el.addEventListener(t, function () { sync(el); }); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
