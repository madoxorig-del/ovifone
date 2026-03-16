import { supabase } from '../config.js'; // Conectarea reala la baza de date

document.addEventListener('DOMContentLoaded', async () => {
  'use strict';

  /* ══ CART BADGE ═══════════════════════════════════════ */
  function updateBadge() {
    let t = 0;
    try { JSON.parse(localStorage.getItem('ovifone_cart')||'[]').forEach(i=>t+=i.qty); } catch(e){}
    document.querySelectorAll('.cart-badge').forEach(b=>{b.textContent=t;b.style.display=t>0?'flex':'none';});
  }
  updateBadge();
  window.addEventListener('cartUpdated', updateBadge);
  window.addEventListener('storage', updateBadge);

  /* ══ STATE & SESIUNE SUPABASE ═════════════════════════ */
  const authScreen    = document.getElementById('auth-screen');
  const profileScreen = document.getElementById('profile-screen');
  let currentUser = null;

  // Verificam daca utilizatorul este deja logat in Supabase cand intra pe pagina
  async function checkUserSession() {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (session && session.user) {
        currentUser = session.user;
        showProfile(currentUser);
    } else {
        showAuth();
    }
  }
  
  // Ascultam schimbarile de stare
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        currentUser = session.user;
        showProfile(currentUser);
    } else if (event === 'SIGNED_OUT') {
        currentUser = null;
        showAuth();
    }
  });

  checkUserSession();

  /* ══ SCROLL REVEAL ════════════════════════════════════ */
  const rio = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const delay = parseInt(el.dataset.rd || 0);
      setTimeout(() => el.classList.add('visible'), delay);
      rio.unobserve(el);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -20px 0px' });

  function revealCards(container) {
    const sel = '.acard, .acard-add, .wcard'; 
    const cards = (container || document).querySelectorAll(sel);
    cards.forEach((c, i) => {
      c.dataset.rd = i * 75;
      c.classList.remove('visible');
      rio.observe(c);
    });
  }

  /* ══ PROFIL & AUTENTIFICARE UI ════════════════════════ */
  function showProfile(user) {
    authScreen.style.display = 'none';
    profileScreen.style.display = 'block';
    fillProfileData(user);
    startCounters();
    revealCards();
    initTabLine();
  }

  function showAuth() {
    profileScreen.style.display = 'none';
    authScreen.style.display = '';
    initAuthTabLine();
  }

  /* ══ AUTH TABS ════════════════════════════════════════ */
  function initAuthTabLine() {
    const tabs  = document.querySelectorAll('.a-tab');
    const line  = document.getElementById('a-tab-line');
    const forms = document.querySelectorAll('.a-form');

    function moveLine(btn) {
      if (!line || !btn) return;
      const tr = btn.closest('.auth-tabs-row').getBoundingClientRect();
      const br = btn.getBoundingClientRect();
      line.style.left  = (br.left - tr.left) + 'px';
      line.style.width = br.width + 'px';
    }

    function switchForm(name) {
      tabs.forEach(t => t.classList.toggle('active', t.dataset.form === name));
      forms.forEach(f => f.classList.toggle('active', f.id === 'form-' + name));
      const activeTab = document.querySelector(`.a-tab[data-form="${name}"]`);
      moveLine(activeTab);
    }

    const firstActive = document.querySelector('.a-tab.active');
    if (firstActive) setTimeout(() => moveLine(firstActive), 50);

    tabs.forEach(tab => tab.addEventListener('click', () => switchForm(tab.dataset.form)));
    document.querySelectorAll('.af-switch-btn').forEach(btn => btn.addEventListener('click', () => switchForm(btn.dataset.to)));
  }

  /* ══ EYE TOGGLE & PASSWORD STRENGTH ═══════════════════ */
  document.querySelectorAll('.af-eye').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.t);
      if (!inp) return;
      const isPass = inp.type === 'password';
      inp.type = isPass ? 'text' : 'password';
      btn.querySelector('.eye-open').style.display = isPass ? 'none' : '';
      btn.querySelector('.eye-shut').style.display = isPass ? '' : 'none';
    });
  });

  const rgPass = document.getElementById('rg-pass');
  const pwFill = document.getElementById('pw-fill') || document.getElementById('pw-bar-fill');
  const pwLbl  = document.getElementById('pw-lbl');
  const levels = [
    { w:'0%',   color:'#e5e5ea', label:'' },
    { w:'25%',  color:'#ff3b30', label:'Slabă' },
    { w:'50%',  color:'#ff9500', label:'Medie' },
    { w:'75%',  color:'#34c759', label:'Bună' },
    { w:'100%', color:'#007aff', label:'Puternică' },
  ];
  function scorePass(p) {
    if (!p) return 0;
    let s=1;
    if (p.length>=8) s++;
    if (/[A-Z]/.test(p)&&/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)&&p.length>=12) s++;
    return Math.min(4, s);
  }
  rgPass?.addEventListener('input', () => {
    const lv = levels[scorePass(rgPass.value)];
    if (pwFill) { pwFill.style.width = lv.w; pwFill.style.background = lv.color; }
    if (pwLbl)  { pwLbl.textContent = lv.label; pwLbl.style.color = lv.color; }
  });

  function showErr(id, msg) { const el = document.getElementById(id); if (el) el.textContent = msg; }
  function clearErr(id) { showErr(id, ''); }
  function shakeInput(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.animation = 'none'; void el.offsetWidth;
    el.style.borderColor = '#ff3b30';
    el.style.animation = 'shake .4s ease';
    el.addEventListener('animationend', ()=>{ el.style.animation=''; el.style.borderColor=''; },{once:true});
  }

  const sk = document.createElement('style');
  sk.textContent = `@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(7px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}`;
  document.head.appendChild(sk);

  function setLoading(btnId, on) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.querySelector('.af-submit-txt').style.display = on ? 'none' : '';
    btn.querySelector('.af-spin').style.display = on ? '' : 'none';
    btn.disabled = on;
  }

  /* ══ LOGARE REALA SUPABASE ════════════════════════════ */
  document.getElementById('form-login')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErr('e-li-email'); clearErr('e-li-pass');
    const email = document.getElementById('li-email')?.value.trim();
    const pass  = document.getElementById('li-pass')?.value;
    let valid = true;

    if (!email || !email.includes('@')) { showErr('e-li-email','Email invalid'); shakeInput('li-email'); valid=false; }
    if (!pass) { showErr('e-li-pass','Introduceți parola'); shakeInput('li-pass'); valid=false; }
    if (!valid) return;

    setLoading('btn-login', true);
    
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: pass,
    });

    setLoading('btn-login', false);

    if (error) {
        showErr('e-li-pass', 'Email sau parolă incorectă!');
        shakeInput('li-email'); shakeInput('li-pass');
        toast('Date de conectare greșite!', 'err');
    } else {
        toast('Te-ai autentificat cu succes!', 'ok');
    }
  });

  /* ══ INREGISTRARE REALA SUPABASE ══════════════════════ */
  document.getElementById('form-register')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErr('e-rg-fname'); clearErr('e-rg-email'); clearErr('e-rg-pass'); clearErr('e-rg-terms');
    const fname = document.getElementById('rg-fname')?.value.trim();
    const lname = document.getElementById('rg-lname')?.value.trim() || '';
    const email = document.getElementById('rg-email')?.value.trim();
    const pass  = document.getElementById('rg-pass')?.value;
    const terms = document.getElementById('rg-terms')?.checked;
    let valid = true;

    if (!fname) { showErr('e-rg-fname','Câmp obligatoriu'); shakeInput('rg-fname'); valid=false; }
    if (!email || !email.includes('@')) { showErr('e-rg-email','Email invalid'); shakeInput('rg-email'); valid=false; }
    if (!pass || pass.length < 8) { showErr('e-rg-pass','Min. 8 caractere'); shakeInput('rg-pass'); valid=false; }
    if (!terms) { showErr('e-rg-terms','Acceptă termenii'); valid=false; }
    if (!valid) return;

    setLoading('btn-register', true);
    
    const { data, error } = await supabase.auth.signUp({
        email: email,
        password: pass,
        options: {
            data: {
                first_name: fname,
                last_name: lname,
                full_name: `${fname} ${lname}`,
                avatar_url: ''
            }
        }
    });

    setLoading('btn-register', false);

    if (error) {
        if(error.message.includes("already registered")) {
             showErr('e-rg-email', 'Există deja un cont cu acest email!');
             shakeInput('rg-email');
        } else {
             toast('Eroare: ' + error.message, 'err');
        }
    } else {
        if(data.user && data.user.identities && data.user.identities.length === 0) {
            toast('Cont deja existent!', 'err');
        } else {
            toast('Cont creat! Verifică email-ul pentru confirmare.', 'ok');
            document.getElementById('form-register').reset();
            document.querySelector('.a-tab[data-form="login"]').click();
        }
    }
  });

  /* ══ LOGARE GOOGLE (OAUTH) ════════════════════════════ */
  async function signInWithProvider(providerName) {
      const { data, error } = await supabase.auth.signInWithOAuth({
          provider: providerName,
          options: {
              redirectTo: window.location.href // Redirect corect pe aceeasi pagina
          }
      });
      if (error) toast('Eroare la conectare: ' + error.message, 'err');
  }

  // Atasam functia de Google pe ambele butoane ramase (Logare si Inregistrare)
  const socialBtns = document.querySelectorAll('.af-soc-btn');
  socialBtns.forEach(btn => {
      btn.addEventListener('click', () => signInWithProvider('google'));
  });


  /* ══ PROFIL & SALVARE DATE (SUPABASE) ═════════════════ */
  function fillProfileData(user) {
    if (!user) return;
    
    const meta = user.user_metadata || {};
    const fname = meta.first_name || '';
    const lname = meta.last_name || '';
    const fullName = meta.full_name || [fname, lname].filter(Boolean).join(' ');
    const phone = meta.phone || '';
    const avatar = meta.avatar_url || '';
    
    const initials = (fname[0] || user.email[0] || '').toUpperCase() + (lname[0] || '').toUpperCase();
    
    const d = new Date(user.created_at);
    const sinceText = d.toLocaleDateString('ro-RO', { month: 'long', year: 'numeric' });

    setText('ph-name', fullName || 'Utilizator');
    setText('ph-email', user.email || '');
    setText('ph-initials', initials || 'U');
    setText('ph-since', `Membru din ${sinceText}`);

    setVal('pf-fname', fname);
    setVal('pf-lname', lname);
    setVal('pf-email', user.email);
    setVal('pf-phone', phone);

    const av = document.getElementById('ph-avatar');
    const initEl = document.getElementById('ph-initials');
    if (avatar && av && initEl) {
      av.style.backgroundImage = `url(${avatar})`;
      av.style.backgroundSize = 'cover';
      av.style.backgroundPosition = 'center';
      initEl.style.display = 'none';
    } else if(av && initEl) {
      av.style.backgroundImage = '';
      initEl.style.display = '';
    }
  }

  function setText(id, val) { const el=document.getElementById(id); if(el) el.textContent=val; }
  function setVal(id, val)  { const el=document.getElementById(id); if(el) el.value=val; }

  // Actualizare Live a initialelor
  ['pf-fname','pf-lname'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
      const fn = document.getElementById('pf-fname')?.value.trim() || '';
      const ln = document.getElementById('pf-lname')?.value.trim() || '';
      setText('ph-name', [fn,ln].filter(Boolean).join(' ')||'Utilizator');
      setText('ph-initials', (fn[0]||'').toUpperCase() + (ln[0]||'').toUpperCase() || 'U');
    });
  });

  // Salvare Date Profil
  document.getElementById('save-profile')?.addEventListener('click', async () => {
    const fn = document.getElementById('pf-fname')?.value.trim() || '';
    const ln = document.getElementById('pf-lname')?.value.trim() || '';
    const ph = document.getElementById('pf-phone')?.value.trim() || '';
    
    const { data, error } = await supabase.auth.updateUser({
        data: { 
            first_name: fn, 
            last_name: ln, 
            full_name: `${fn} ${ln}`,
            phone: ph 
        }
    });

    if (error) {
        toast('Eroare la salvare: ' + error.message, 'err');
    } else {
        currentUser = data.user;
        fillProfileData(currentUser);
        btnSuccess('save-profile');
        toast('Profilul a fost salvat!', 'ok');
    }
  });

  /* ══ SCHIMBARE PAROLA STRICTA (SUPABASE) ══════════════ */
  document.querySelectorAll('.pi-eye').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.t);
      if (!inp) return;
      const isP = inp.type === 'password';
      inp.type = isP ? 'text' : 'password';
      btn.querySelector('.eye-open').style.display = isP ? 'none' : '';
      btn.querySelector('.eye-shut').style.display = isP ? '' : 'none';
    });
  });

  const pfNewpw = document.getElementById('pf-newpw');
  const pwFillP = document.getElementById('pw-fill');
  const pwLblP  = document.getElementById('pw-lbl');
  pfNewpw?.addEventListener('input', () => {
    const lv = levels[scorePass(pfNewpw.value)];
    if (pwFillP) { pwFillP.style.width = lv.w; pwFillP.style.background = lv.color; }
    if (pwLblP)  { pwLblP.textContent = lv.label; pwLblP.style.color = lv.color; }
    const conf = document.getElementById('pf-confpw');
    if (conf?.value) conf.style.borderColor = conf.value===pfNewpw.value ? '#28a745' : '#ff3b30';
  });
  document.getElementById('pf-confpw')?.addEventListener('input', () => {
    const conf = document.getElementById('pf-confpw');
    const newp = document.getElementById('pf-newpw');
    if (conf && newp) conf.style.borderColor = conf.value===newp.value ? '#28a745' : '#ff3b30';
  });

  document.getElementById('save-password')?.addEventListener('click', async () => {
    const newp = document.getElementById('pf-newpw')?.value;
    const conf = document.getElementById('pf-confpw')?.value;
    
    if (!newp || newp.length < 8) { toast('Parola nouă trebuie să aibă min. 8 caractere!','err'); shakeInput('pf-newpw'); return; }
    if (newp !== conf) { toast('Parolele noi nu coincid!','err'); shakeInput('pf-confpw'); return; }
    
    const { data, error } = await supabase.auth.updateUser({ password: newp });

    if(error) {
        toast('Eroare: ' + error.message, 'err');
    } else {
        toast('Parola a fost actualizată cu succes!','ok');
        ['pf-oldpw','pf-newpw','pf-confpw'].forEach(id => { const el=document.getElementById(id); if(el){el.value='';el.style.borderColor='';} });
        if (pwFillP) pwFillP.style.width='0';
        if (pwLblP) pwLblP.textContent='';
    }
  });

  /* ══ LOGOUT REALA SUPABASE ════════════════════════════ */
  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    toast('Te deconectezi...','ok');
    const { error } = await supabase.auth.signOut();
  });

  /* ══ NAVIGATIE SIDEBAR / BOTTOM ═══════════════════════ */
  const pnItems = document.querySelectorAll('.pn-item[data-section]');
  const mnItems = document.querySelectorAll('.mn-item[data-section]');
  const psecs   = document.querySelectorAll('.psec');
  let curSec = 'profil';

  function switchSec(name) {
    if (name === curSec) return;
    curSec = name;
    pnItems.forEach(b => b.classList.toggle('active', b.dataset.section === name));
    mnItems.forEach(b => b.classList.toggle('active', b.dataset.section === name));
    psecs.forEach(s => {
      if (s.id === 'sec-'+name) {
        s.classList.add('active');
        setTimeout(() => revealCards(s), 60);
      } else {
        s.classList.remove('active');
      }
    });
    if (window.innerWidth < 768) {
      document.querySelector('.pb-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  pnItems.forEach(b => b.addEventListener('click', () => switchSec(b.dataset.section)));
  mnItems.forEach(b => b.addEventListener('click', () => switchSec(b.dataset.section)));
  function initTabLine() {}

  /* ══ COMENZI SI STATISTICI (SUPABASE) ════════════════ */
  function updateAddressCount() {
    const count = document.querySelectorAll('.acard:not(.acard-add)').length;
    const statAdrese = document.querySelectorAll('.ph-stat-n')[1];
    if (statAdrese) statAdrese.textContent = count;
  }

  async function loadUserOrders() {
      if (!currentUser) return;
      
      // 1. Cerem de la Supabase toate comenzile acestui utilizator (ordonate de la cea mai noua)
      const { data: comenzi, error } = await supabase
          .from('comenzi')
          .select('*')
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false });

      if (error) {
          console.error('Eroare la incarcarea comenzilor:', error);
          return;
      }

      const ordersContainer = document.querySelector('.orders-list');
      const badgeComenzi = document.getElementById('bdg-comenzi');
      const statComenzi = document.querySelectorAll('.ph-stat-n')[0];

      // 2. Actualizam numerele de sus din profil si bulina rosie din meniu
      const numarComenzi = comenzi ? comenzi.length : 0;
      if(statComenzi) statComenzi.textContent = numarComenzi;
      if(badgeComenzi) {
          badgeComenzi.textContent = numarComenzi;
          badgeComenzi.style.display = numarComenzi > 0 ? 'inline-flex' : 'none';
      }

      // 3. Daca nu are comenzi, lasam mesajul gol
      if (numarComenzi === 0) return;

      // 4. Daca are comenzi, stergem mesajul gol si cream lista
      ordersContainer.innerHTML = ''; 

      comenzi.forEach((comanda, index) => {
          // Facem un ID scurt din ID-ul lung generat de Supabase
          const shortId = comanda.id.split('-')[0].toUpperCase();
          const dataComanda = new Date(comanda.created_at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
          
          // Culori inteligente pentru status
          let badgeColor = 'rgba(227,91,0,.1)'; 
          let textColor = 'var(--accent)';
          if (comanda.status.includes('Anulata')) { badgeColor = '#fee2e2'; textColor = '#ef4444'; } 
          if (comanda.status.includes('Expediata') || comanda.status.includes('Finalizata')) { badgeColor = '#d1fae5'; textColor = '#10b981'; } 

          const card = document.createElement('div');
          card.className = 'acard';
          card.style.cssText = `margin-bottom: 16px; opacity: 0; transform: translateY(14px); transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) ${index * 0.1}s; cursor: default;`;
          
          card.innerHTML = `
              <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border); padding-bottom: 14px; margin-bottom: 14px;">
                  <div>
                      <strong style="font-size: 15px; font-weight: 800; color: var(--txt); display: block; font-family: 'Montserrat', sans-serif;">Comanda #${shortId}</strong>
                      <span style="font-size: 12px; color: var(--txt2); font-weight: 500;">Plasată pe ${dataComanda}</span>
                  </div>
                  <span style="background: ${badgeColor}; color: ${textColor}; font-size: 11px; font-weight: 700; padding: 5px 10px; border-radius: 8px; letter-spacing: 0.03em; text-transform: uppercase;">${comanda.status}</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: flex-end;">
                  <div style="font-size: 13px; color: var(--txt2); line-height: 1.6;">
                      <p style="margin: 0;">Plată: <strong>${comanda.metoda_plata.toUpperCase()}</strong></p>
                      <p style="margin: 0;">Destinație: <strong>${comanda.localitate}, ${comanda.tara || 'România'}</strong></p>
                  </div>
                  <div style="text-align: right;">
                      <span style="font-size: 11px; color: var(--txt2); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 2px;">Total</span>
                      <strong style="font-size: 18px; font-weight: 800; color: var(--txt); font-family: 'Montserrat', sans-serif;">${comanda.total} lei</strong>
                  </div>
              </div>
          `;
          
          ordersContainer.appendChild(card);
          
          // Declanșăm animația
          requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                  card.style.opacity = '1';
                  card.style.transform = 'translateY(0)';
              });
          });
      });
  }

  function startCounters() {
    setTimeout(updateAddressCount, 500); 
    loadUserOrders(); 
  }

  /* ══ MODAL ADRESE ═════════════════════════════════════ */
  const addrModal = document.getElementById('addr-modal');
  function openAddrModal(title) {
    if (!addrModal) return;
    document.getElementById('addr-modal-title').textContent = title || 'Adresă nouă';
    addrModal.classList.add('open'); document.body.style.overflow = 'hidden';
  }
  function closeAddrModal() {
    if (!addrModal) return;
    addrModal.classList.remove('open'); document.body.style.overflow = '';
    ['am-fname','am-lname','am-street','am-city','am-zip','am-phone'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  }

  document.getElementById('open-addr-modal')?.addEventListener('click', () => openAddrModal('Adresă nouă'));
  document.getElementById('close-addr-modal')?.addEventListener('click', closeAddrModal);
  document.getElementById('cancel-addr')?.addEventListener('click', closeAddrModal);
  addrModal?.addEventListener('click', e => { if (e.target === addrModal) closeAddrModal(); });

  document.getElementById('save-addr')?.addEventListener('click', () => {
    const fname  = document.getElementById('am-fname')?.value.trim();
    const street = document.getElementById('am-street')?.value.trim();
    if (!fname || !street) { toast('Completați câmpurile obligatorii!','err'); return; }
    
    const grid = document.getElementById('addr-grid');
    const addBtn = document.getElementById('open-addr-modal');
    if (!grid || !addBtn) return;
    
    const card = document.createElement('div');
    card.className = 'acard';
    card.style.cssText = 'opacity:0;transform:scale(.88) translateY(14px);transition:all .5s cubic-bezier(.34,1.56,.64,1)';
    card.innerHTML = `<div class="acard-ico"><svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg></div><strong class="acard-type">Nouă</strong><div class="acard-txt"><p>${fname}</p><p>${street}</p></div><div class="acard-acts"><button class="acard-btn edit-addr-btn" title="Editează"><svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="2" fill="none"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></button><button class="acard-btn del-addr-btn" title="Șterge"><svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="2" fill="none"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path></svg></button></div>`;
    grid.insertBefore(card, addBtn);
    requestAnimationFrame(() => { requestAnimationFrame(() => { card.style.opacity='1'; card.style.transform='scale(1) translateY(0)'; }); });
    
    card.querySelector('.del-addr-btn')?.addEventListener('click', () => { 
      card.style.transition='all .4s ease'; card.style.transform='scale(.86) translateY(10px)'; card.style.opacity='0'; 
      setTimeout(()=> { card.remove(); updateAddressCount(); toast('Adresa a fost ștearsă.','err'); }, 400); 
    });
    card.querySelector('.edit-addr-btn')?.addEventListener('click', ()=>openAddrModal('Editează adresa'));

    closeAddrModal(); 
    updateAddressCount();
    toast('Adresa a fost adăugată!','ok');
  });

  /* ══ PREFERINTE & DELETE ══════════════════════════════ */
  document.querySelectorAll('.tog-sw input').forEach(chk => {
    chk.addEventListener('change', () => {
      const label = chk.closest('.tog-row')?.querySelector('.tinfo strong')?.textContent||'';
      toast(chk.checked?`"${label}" activat.`:`"${label}" dezactivat.`, chk.checked?'ok':'err');
    });
  });

  document.querySelector('.pbtn-danger')?.addEventListener('click', async () => {
     if(confirm("Esti sigur ca vrei sa stergi contul definitiv?")) {
        toast('Cerere inregistrata.', 'err');
     }
  });

  /* ══ INCARCARE POZA PROFIL ════════════════════════════ */
  const camBtn = document.getElementById('ph-cam');
  const fileInput = document.getElementById('avatar-upload');
  const avatarEl = document.getElementById('ph-avatar');
  const initialsEl = document.getElementById('ph-initials');

  if(camBtn && fileInput) {
    camBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
    fileInput.addEventListener('change', async function() {
      const file = this.files[0];
      if (file) {
        toast('Se încarcă poza...', 'ok');
        const reader = new FileReader();
        reader.onload = async function(e) {
          const imgUrl = e.target.result;
          
          const { data, error } = await supabase.auth.updateUser({
              data: { avatar_url: imgUrl }
          });

          if(error) {
              toast('Eroare încărcare: ' + error.message, 'err');
          } else {
              avatarEl.style.backgroundImage = `url(${imgUrl})`; 
              avatarEl.style.backgroundSize = 'cover'; 
              avatarEl.style.backgroundPosition = 'center';
              if(initialsEl) initialsEl.style.display = 'none';
              toast('Poza de profil a fost actualizată!', 'ok');
          }
        }; reader.readAsDataURL(file);
      }
    });
  }

  /* ══ TOAST / MESAJE VIZUALE ═══════════════════════════ */
  let toastTimer;
  function toast(msg, type='ok') {
    const el = document.getElementById('p-toast'); const ic = document.getElementById('p-toast-ic'); const ms = document.getElementById('p-toast-msg');
    if (!el||!ic||!ms) return;
    clearTimeout(toastTimer); el.classList.remove('show','hide'); ms.textContent = msg; ic.className = 'p-toast-ic ' + type;
    ic.innerHTML = type==='ok' ? `<svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="3" fill="none"><polyline points="20 6 9 17 4 12"/></svg>` : `<svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="3" fill="none"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
    void el.offsetWidth; el.classList.add('show');
    toastTimer = setTimeout(()=>{el.classList.replace('show','hide'); setTimeout(()=>el.classList.remove('hide'),400); }, 3000);
  }

  function btnSuccess(id) {
    const btn = document.getElementById(id); if (!btn) return;
    const orig = btn.innerHTML; btn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" style="margin-right:6px"><polyline points="20 6 9 17 4 12"/></svg>Salvat!`;
    btn.classList.add('success'); setTimeout(()=>{ btn.innerHTML=orig; btn.classList.remove('success'); }, 2200);
  }
});