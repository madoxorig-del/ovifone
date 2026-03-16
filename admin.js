import { supabase } from './config.js';

const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
let toateProdusele = [];
let toateComenzile = []; 
let toateCererileBB = [];

/* ═══════════════════════════════════════════════
   SECURITATE — forțează logout dacă cineva
   încearcă să manipuleze DOM-ul manual
═══════════════════════════════════════════════ */
let _sessionValid = false;

// Verifică sesiunea la Supabase la fiecare 60 secunde
setInterval(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
        forceLogout();
    }
}, 60000);

// Observă dacă cineva încearcă să afișeze dashboard-ul manual din DevTools
const _dashObserver = new MutationObserver(() => {
    if (!_sessionValid && dashboardScreen.style.display !== 'none') {
        forceLogout();
    }
});
_dashObserver.observe(dashboardScreen, { attributes: true, attributeFilter: ['style', 'class'] });

function forceLogout() {
    _sessionValid = false;
    // Șterge toate datele din UI
    ['admin-product-list','admin-orders-list','admin-bb-list'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = '';
    });
    toateProdusele = [];
    toateComenzile = [];
    toateCererileBB = [];
    // Ascunde dashboard
    dashboardScreen.style.display = 'none';
    loginScreen.style.display = 'flex';
    // Deconectează și sesiunea Supabase
    supabase.auth.signOut();
}

async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
        _sessionValid = true;
        loginScreen.style.display = 'none';
        dashboardScreen.style.display = 'flex';
        incarcaProduseInTabel();
        incarcaComenzi();
        incarcaBuyBack();
    } else {
        _sessionValid = false;
        loginScreen.style.display = 'flex';
        dashboardScreen.style.display = 'none';
    }
}
checkUser();

// Ascultă schimbările de sesiune de la Supabase (tab-uri multiple, token expirat)
supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session) {
        forceLogout();
    } else if (event === 'SIGNED_IN' && session) {
        _sessionValid = true;
    }
});

document.getElementById('btn-login').addEventListener('click', async () => {
    const email = document.getElementById('auth-email').value;
    const pass = document.getElementById('auth-pass').value;
    const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
    if (error) document.getElementById('login-error').textContent = "Eroare logare!";
    else checkUser();
});

document.getElementById('btn-logout').addEventListener('click', async () => {
    await supabase.auth.signOut();
    checkUser();
});

function switchTab(targetId) {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.querySelector(`[data-target="${targetId}"]`).classList.add('active');
    document.getElementById(targetId).classList.add('active');
}

document.querySelectorAll('.nav-btn:not(.logout)').forEach(btn => {
    btn.addEventListener('click', () => { switchTab(btn.getAttribute('data-target')); });
});

/* ========================================================
   LOGICA CULORI AVANSATE
   ======================================================== */
let currentColors = [];

function renderColors() {
    const container = document.getElementById('colors-container');
    container.innerHTML = '';
    currentColors.forEach((c, index) => {
        const tag = document.createElement('div');
        tag.style.cssText = `display: flex; align-items: center; gap: 8px; background: #e5e5ea; padding: 6px 14px; border-radius: 20px; font-size: 13px; font-weight: 600;`;
        tag.innerHTML = `
            <div style="width: 16px; height: 16px; border-radius: 50%; background-color: ${c.hex}; border: 1px solid rgba(0,0,0,0.1);"></div>
            ${c.name}
            <span style="cursor:pointer; color:#ff3b30; margin-left:6px; font-size: 18px; line-height: 1;" onclick="removeColor(${index})">×</span>
        `;
        container.appendChild(tag);
    });
    // Convertim in string format: "Nume|#hex,Nume|#hex" pentru baza de date
    document.getElementById('p-colors').value = currentColors.map(c => `${c.name}|${c.hex}`).join(',');
}

window.removeColor = function(index) {
    currentColors.splice(index, 1);
    renderColors();
}

document.getElementById('btn-add-color').addEventListener('click', () => {
    const name = document.getElementById('color-name').value.trim();
    const hex = document.getElementById('color-picker').value;
    if (name) {
        currentColors.push({ name, hex });
        document.getElementById('color-name').value = '';
        renderColors();
    } else {
        alert("Te rog să introduci un nume pentru culoare (ex: Alb, Titan, etc.)");
    }
});


/* ========================================================
   LOGICĂ PENTRU COMENZI
   ======================================================== */

async function incarcaComenzi() {
    const tableBody = document.getElementById('admin-orders-list');
    const { data: comenzi, error } = await supabase.from('comenzi').select('*').order('created_at', { ascending: false });
    
    if (error) { 
        tableBody.innerHTML = `<tr><td colspan="5" style="color:red;">Eroare: ${error.message}</td></tr>`; 
        return; 
    }
    
    const now = new Date();
    const comenziFiltrate = (comenzi || []).filter(c => {
        if (c.status === 'Anulata') {
            const timpCreare = new Date(c.created_at);
            const diferentaMinute = (now - timpCreare) / (1000 * 60);
            if (diferentaMinute > 10) return false; 
        }
        return true; 
    });

    toateComenzile = comenziFiltrate;
    afiseazaComenzi();
}

function getStatusColor(status) {
    const s = status.toLowerCase();
    if (s.includes('platita') || s.includes('finalizat') || s.includes('succes')) return 'status-verde';
    if (s.includes('anulat') || s.includes('eroare')) return 'status-rosu';
    if (s.includes('expediat') || s.includes('curier')) return 'status-albastru';
    return 'status-galben';
}

window.schimbaStatusComanda = async function(id, selectElement) {
    const newStatus = selectElement.value;
    selectElement.className = `status-select ${getStatusColor(newStatus)}`;
    const { error } = await supabase.from('comenzi').update({ status: newStatus }).eq('id', id);
    if (error) {
        alert("Eroare la actualizare: " + error.message);
        incarcaComenzi(); 
    } else {
        const index = toateComenzile.findIndex(c => c.id == id);
        if(index !== -1) toateComenzile[index].status = newStatus;
        afiseazaComenzi(); 
    }
};

function afiseazaComenzi() {
    const tableBody = document.getElementById('admin-orders-list');
    
    if (toateComenzile.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 30px;">Nu există nicio comandă momentan.</td></tr>`;
        return;
    }

    tableBody.innerHTML = '';
    toateComenzile.forEach(c => {
        const d = new Date(c.created_at);
        const dataF = d.toLocaleDateString('ro-RO') + ' - ' + d.toLocaleTimeString('ro-RO').slice(0, 5);

        const isAnulata = c.status === 'Anulata';
        const blocatStr = isAnulata ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : '';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>#${c.id}</strong><br><small style="color:var(--txt2);">${dataF}</small></td>
            <td><strong>${c.nume_complet}</strong><br><small>${c.telefon}</small></td>
            <td><strong>${c.total} lei</strong><br><small style="text-transform: uppercase;">${c.metoda_plata}</small></td>
            <td>
                <select class="status-select ${getStatusColor(c.status)}" onchange="schimbaStatusComanda('${c.id}', this)" ${blocatStr}>
                    <option value="Noua" ${c.status === 'Noua' ? 'selected' : ''}>⏳ Nouă (Ramburs)</option>
                    <option value="In asteptare (Neplatita)" ${c.status === 'In asteptare (Neplatita)' ? 'selected' : ''}>⚠️ În așteptare (Neplătită)</option>
                    <option value="Platita" ${c.status === 'Platita' ? 'selected' : ''}>✅ Plătită (Card)</option>
                    <option value="Expediata" ${c.status === 'Expediata' ? 'selected' : ''}>🚚 Expediată</option>
                    <option value="Anulata" ${c.status === 'Anulata' ? 'selected' : ''}>❌ Anulată</option>
                </select>
                ${isAnulata ? '<br><small style="color:#ef4444; font-weight:bold;">Se va ascunde automat.</small>' : ''}
            </td>
            <td>
                <button class="action-btn btn-edit" onclick="deschideFactura('${c.id}')" ${blocatStr}>
                    ${isAnulata ? '🔒 Blocată' : '📄 Vezi Factura'}
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

// LOGICA PENTRU FACTURA
window.deschideFactura = function(id) {
    const comanda = toateComenzile.find(c => c.id == id);
    if(!comanda || comanda.status === 'Anulata') return;

    const d = new Date(comanda.created_at);
    const dataF = d.toLocaleDateString('ro-RO');

    let prodHtml = '';
    let taxaLivrare = 19; 
    if(comanda.detalii_cos && Array.isArray(comanda.detalii_cos)) {
        prodHtml = comanda.detalii_cos.map(p => `
            <tr>
                <td>
                    <div class="prod-info">
                        <img src="${p.img}" alt="produs">
                        <div>
                            <div class="prod-name">${p.title}</div>
                            <div class="prod-meta">${p.variant || 'Standard'}</div>
                        </div>
                    </div>
                </td>
                <td class="text-center">${p.price} lei</td>
                <td class="text-center">x${p.qty}</td>
                <td class="text-right"><strong>${p.price * p.qty} lei</strong></td>
            </tr>
        `).join('');
    }

    if(comanda.metoda_plata.toLowerCase() === 'magazin' || comanda.adresa.toLowerCase().includes('magazin')) {
        taxaLivrare = 0;
    }
    const subtotal = comanda.total - taxaLivrare;
    const statusCuloare = getStatusColor(comanda.status);

    const invoiceContainer = document.getElementById('invoice-content');
    invoiceContainer.innerHTML = `
        <div class="invoice-actions no-print">
            <button class="btn-print" onclick="window.print()">🖨️ Printează Factura</button>
            <button class="btn-close-inv" onclick="inchideFactura()">❌ Închide</button>
        </div>

        <div class="invoice-header">
            <div class="invoice-logo">OVI<span>FONE</span></div>
            <div class="invoice-title">
                <h2>Comanda #${comanda.id}</h2>
                <p>Data emiterii: ${dataF}</p>
            </div>
        </div>

        <div class="invoice-addresses">
            <div class="address-box">
                <h3>Facturat către / Livrare</h3>
                <p><strong>${comanda.nume_complet}</strong></p>
                <p>${comanda.telefon}</p>
                <p>${comanda.email}</p>
                <p>${comanda.adresa}</p>
                <p>${comanda.localitate}, ${comanda.judet}</p>
                <p><strong>${comanda.tara || 'România'}</strong></p>
            </div>
            <div class="address-box" style="text-align: right;">
                <h3>Vânzător</h3>
                <p><strong>Ovifone Electronics S.R.L.</strong></p>
                <p>CUI: RO12345678</p>
                <p>Strada Tehnologiei, Nr. 1</p>
                <p>București, România</p>
                <div class="invoice-status-badge ${statusCuloare}">${comanda.status.toUpperCase()}</div>
                <div style="margin-top:5px; font-size:13px; color:var(--txt2);">Metodă plată: <strong>${comanda.metoda_plata.toUpperCase()}</strong></div>
            </div>
        </div>

        <table class="invoice-products">
            <thead>
                <tr>
                    <th>Produs / Descriere</th>
                    <th class="text-center">Preț Unitar</th>
                    <th class="text-center">Cantitate</th>
                    <th class="text-right">Total</th>
                </tr>
            </thead>
            <tbody>
                ${prodHtml}
            </tbody>
        </table>

        <div class="invoice-summary">
            <div class="summary-box">
                <div class="summary-row">
                    <span>Subtotal Produse</span>
                    <span>${subtotal} lei</span>
                </div>
                <div class="summary-row">
                    <span>Taxă Livrare</span>
                    <span>${taxaLivrare === 0 ? 'Gratuit' : taxaLivrare + ' lei'}</span>
                </div>
                <div class="summary-row total">
                    <span>TOTAL PLATĂ</span>
                    <span>${comanda.total} LEI</span>
                </div>
            </div>
        </div>

        <div class="invoice-footer">
            Mulțumim pentru comandă! Această factură a fost generată automat și este valabilă fără ștampilă și semnătură conform legii.
        </div>
    `;

    document.getElementById('invoice-modal').classList.add('active');
};

window.inchideFactura = function() {
    document.getElementById('invoice-modal').classList.remove('active');
};


/* ========================================================
   LOGICĂ PENTRU PRODUSE
   ======================================================== */

async function incarcaProduseInTabel() {
    const tableBody = document.getElementById('admin-product-list');
    const { data: produse, error } = await supabase.from('produse').select('*').order('created_at', { ascending: false });
    if (error) { tableBody.innerHTML = `<tr><td colspan="6" style="color:red;">Eroare: ${error.message}</td></tr>`; return; }
    toateProdusele = produse || [];
    afiseazaProduseFiltrate(); 
}

function afiseazaProduseFiltrate() {
    const tableBody = document.getElementById('admin-product-list');
    const searchVal = document.getElementById('search-table').value.toLowerCase();
    const catVal = document.getElementById('filter-table-cat').value;

    const filtrate = toateProdusele.filter(p => {
        const matchSearch = (p.nume && p.nume.toLowerCase().includes(searchVal)) || (p.brand && p.brand.toLowerCase().includes(searchVal));
        const matchCat = (catVal === 'toate') || (p.categorie === catVal);
        return matchSearch && matchCat;
    });

    if (filtrate.length === 0) { 
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 30px;">Nu am găsit niciun produs.</td></tr>`; 
        return; 
    }

    tableBody.innerHTML = '';
    filtrate.forEach(p => {
        const tr = document.createElement('tr');
        const stocBuc = p.stoc || 0;
        const stocBadge = stocBuc > 0 ? `<span class="stoc-badge stoc-ok">${stocBuc} buc</span>` : `<span class="stoc-badge stoc-zero">Stoc 0</span>`;
        const catName = p.categorie ? p.categorie.charAt(0).toUpperCase() + p.categorie.slice(1) : '-';

        tr.innerHTML = `
            <td><img src="${p.imagine_url}" alt="poza"></td>
            <td><strong>${p.nume}</strong><br><small>${p.brand || '-'}</small></td>
            <td><span style="background: #f0f0f0; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 600;">${catName}</span></td>
            <td>${p.pret} lei</td>
            <td>${stocBadge}</td>
            <td>
                <button class="action-btn btn-edit" onclick="editeazaProdus('${p.id}')">Editează</button>
                <button class="action-btn btn-delete" onclick="stergeProdus('${p.id}')">Șterge</button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

document.getElementById('search-table').addEventListener('input', afiseazaProduseFiltrate);
document.getElementById('filter-table-cat').addEventListener('change', afiseazaProduseFiltrate);

const catSelector = document.getElementById('p-cat');
const grupTech = document.getElementById('grup-specific-tech');
const grupCasti = document.getElementById('grup-specific-casti');
const grupProtectie = document.getElementById('grup-specific-protectie');
const grupAccesorii = document.getElementById('grup-specific-accesorii');

function actualizeazaCampuri() {
    const cat = catSelector.value;
    grupTech.style.display = 'none';
    grupCasti.style.display = 'none';
    grupProtectie.style.display = 'none';
    grupAccesorii.style.display = 'none';

    if (cat === 'telefoane' || cat === 'telefoane altele' || cat === 'tablete') grupTech.style.display = 'block';
    else if (cat === 'casti') grupCasti.style.display = 'block';
    else if (cat === 'huse' || cat === 'folii') grupProtectie.style.display = 'block';
    else if (cat === 'accesorii') grupAccesorii.style.display = 'block';
}
catSelector.addEventListener('change', actualizeazaCampuri);

window.stergeProdus = async function(id) {
    if(confirm("Ești sigur că vrei să ștergi definitiv acest produs?")) {
        const { error } = await supabase.from('produse').delete().eq('id', id);
        if (error) alert("Eroare la ștergere: " + error.message);
        else incarcaProduseInTabel();
    }
};

window.editeazaProdus = async function(id) {
    const { data: p, error } = await supabase.from('produse').select('*').eq('id', id).single();
    if (error) { alert("Eroare la gasire produs"); return; }

    document.getElementById('edit-id').value = p.id;
    document.getElementById('edit-image-url').value = p.imagine_url;
    document.getElementById('p-name').value = p.nume || '';
    document.getElementById('p-brand').value = p.brand || '';
    document.getElementById('p-price').value = p.pret || '';
    document.getElementById('p-old-price').value = p.pret_vechi || '';
    document.getElementById('p-stoc').value = p.stoc || 0; 
    
    // Incarcam culorile
    currentColors = [];
    if (p.culori) {
        const parts = p.culori.split(',');
        parts.forEach(part => {
            if (part.includes('|')) {
                const [n, h] = part.split('|');
                currentColors.push({ name: n.trim(), hex: h.trim() });
            } else if (part.trim() !== '') {
                currentColors.push({ name: part.trim(), hex: '#cccccc' }); 
            }
        });
    }
    renderColors();

    document.getElementById('p-cat').value = p.categorie || 'telefoane';
    document.getElementById('p-storage').value = p.stocare || '';
    document.getElementById('p-baterie').value = p.baterie || '100%';
    document.getElementById('p-stare').value = p.stare || 'Nou'; 
    document.getElementById('p-conectivitate').value = p.conectivitate || 'Wireless'; 
    document.getElementById('p-compat').value = p.compatibilitate || '';
    document.getElementById('p-material').value = p.material || '';
    document.getElementById('p-caracteristici-prot').value = p.caracteristici || '';
    document.getElementById('p-conector').value = p.conector || '';
    document.getElementById('p-caracteristici-acc').value = p.caracteristici || '';
    document.getElementById('p-desc').value = p.descriere || '';
    document.getElementById('p-specs').value = p.specificatii || '';

    document.getElementById('form-title').textContent = "Editează Produsul";
    document.getElementById('btn-upload').textContent = "Actualizează Produsul";
    document.getElementById('btn-cancel-edit').style.display = "block";
    document.getElementById('poza-help').style.display = "block";

    actualizeazaCampuri();
    switchTab('panel-adaugare');
};

document.getElementById('btn-cancel-edit').addEventListener('click', () => {
    resetForm();
    switchTab('panel-gestiune');
});

function resetForm() {
    document.getElementById('edit-id').value = '';
    document.getElementById('edit-image-url').value = '';
    document.querySelectorAll('input:not([type="hidden"]), textarea').forEach(i => i.value = '');
    document.getElementById('p-stoc').value = '0';
    document.getElementById('p-baterie').value = '100%';
    document.getElementById('p-stare').value = 'Nou'; 
    document.getElementById('p-conectivitate').value = 'Wireless'; 
    document.getElementById('p-cat').value = 'telefoane';
    
    currentColors = [];
    renderColors();
    document.getElementById('color-picker').value = '#000000';

    document.getElementById('form-title').textContent = "Adaugă Produs Nou";
    document.getElementById('btn-upload').textContent = "Salvează Produsul";
    document.getElementById('btn-cancel-edit').style.display = "none";
    document.getElementById('poza-help').style.display = "none";
    document.getElementById('upload-status').textContent = '';
    
    actualizeazaCampuri(); 
}

document.getElementById('btn-upload').addEventListener('click', async () => {
    const statusDiv = document.getElementById('upload-status');
    const btn = document.getElementById('btn-upload');
    const fileInput = document.getElementById('p-image');
    const galleryInput = document.getElementById('p-gallery'); 
    const editId = document.getElementById('edit-id').value; 
    
    const name = document.getElementById('p-name').value;
    const price = document.getElementById('p-price').value;

    if (!name || !price) {
        statusDiv.style.color = "red";
        statusDiv.textContent = "Numele și Prețul sunt obligatorii!";
        return;
    }

    if (!editId && !fileInput.files[0]) {
        statusDiv.style.color = "red";
        statusDiv.textContent = "Trebuie să urci o poză principală!";
        return;
    }

    btn.textContent = "Se salvează... Te rugăm așteaptă!";
    btn.disabled = true;

    try {
        let imageUrl = document.getElementById('edit-image-url').value; 

        if (fileInput.files[0]) {
            const file = fileInput.files[0];
            const fileName = `main_${Date.now()}_${file.name}`;
            const { error: imgError } = await supabase.storage.from('imagini_produse').upload(fileName, file);
            if (imgError) throw imgError;

            const { data: publicUrlData } = supabase.storage.from('imagini_produse').getPublicUrl(fileName);
            imageUrl = publicUrlData.publicUrl; 
        }

        let galerieUrls = [];
        if (galleryInput && galleryInput.files.length > 0) {
            for (let i = 0; i < galleryInput.files.length; i++) {
                const gFile = galleryInput.files[i];
                const gName = `gal_${Date.now()}_${i}_${gFile.name}`;
                
                const { error: gErr } = await supabase.storage.from('imagini_produse').upload(gName, gFile);
                if (!gErr) {
                    const { data: gData } = supabase.storage.from('imagini_produse').getPublicUrl(gName);
                    galerieUrls.push(gData.publicUrl);
                }
            }
        }
        const galerieString = galerieUrls.join(',');

        const productData = {
            nume: name, brand: document.getElementById('p-brand').value || null, pret: price, 
            pret_vechi: document.getElementById('p-old-price').value || null,
            stoc: parseInt(document.getElementById('p-stoc').value) || 0, 
            culori: document.getElementById('p-colors').value || null,
            descriere: document.getElementById('p-desc').value || null, 
            specificatii: document.getElementById('p-specs').value || null,
            categorie: document.getElementById('p-cat').value, imagine_url: imageUrl,
            galerie: galerieString 
        };

        const cat = productData.categorie;
        if (cat === 'telefoane' || cat === 'telefoane altele' || cat === 'tablete') {
            productData.stocare = document.getElementById('p-storage').value || null;
            productData.baterie = document.getElementById('p-baterie').value || null;
            productData.stare = document.getElementById('p-stare').value || null;
        } else if (cat === 'casti') {
            productData.conectivitate = document.getElementById('p-conectivitate').value || null;
        } else if (cat === 'huse' || cat === 'folii') {
            productData.compatibilitate = document.getElementById('p-compat').value || null;
            productData.material = document.getElementById('p-material').value || null;
            productData.caracteristici = document.getElementById('p-caracteristici-prot').value || null;
        } else if (cat === 'accesorii') {
            productData.conector = document.getElementById('p-conector').value || null;
            productData.caracteristici = document.getElementById('p-caracteristici-acc').value || null;
        }

        if (editId) {
            if(galerieUrls.length === 0) delete productData.galerie; 
            const { error } = await supabase.from('produse').update(productData).eq('id', editId);
            if (error) throw error;
            statusDiv.textContent = "Produs actualizat cu succes!";
        } else {
            const { error } = await supabase.from('produse').insert([productData]);
            if (error) throw error;
            statusDiv.textContent = "Produs nou adăugat cu succes!";
        }

        statusDiv.style.color = "green";
        resetForm();
        incarcaProduseInTabel(); 
        setTimeout(() => { switchTab('panel-gestiune'); statusDiv.textContent = ''; }, 1500);

    } catch (error) {
        statusDiv.style.color = "red";
        statusDiv.textContent = "Eroare: " + error.message;
    } finally {
        btn.textContent = editId ? "Actualizează Produsul" : "Salvează Produsul";
        btn.disabled = false;
    }
});

/* ========================================================
   LOGICĂ PENTRU CERERI BUYBACK (VINDE TELEFON)
   ======================================================== */

async function incarcaBuyBack() {
    const tableBody = document.getElementById('admin-bb-list');
    const { data: cereri, error } = await supabase.from('cereri_buyback').select('*').order('created_at', { ascending: false });

    if (error) {
        tableBody.innerHTML = `<tr><td colspan="6" style="color:red;">Eroare: ${error.message}</td></tr>`;
        return;
    }

    toateCererileBB = cereri || [];
    afiseazaBuyBack();
}

function getStatusColorBB(status) {
    if (!status) return 'status-galben';
    const s = status.toLowerCase();
    if (s.includes('acceptat') || s.includes('finalizat')) return 'status-verde';
    if (s.includes('respins') || s.includes('anulat')) return 'status-rosu';
    if (s.includes('discutie') || s.includes('contactat')) return 'status-albastru';
    return 'status-galben';
}

window.schimbaStatusBB = async function(id, selectElement) {
    const newStatus = selectElement.value;
    selectElement.className = `status-select ${getStatusColorBB(newStatus)}`;
    const { error } = await supabase.from('cereri_buyback').update({ status: newStatus }).eq('id', id);
    if (error) {
        alert("Eroare la actualizare: " + error.message);
        incarcaBuyBack();
    } else {
        const index = toateCererileBB.findIndex(c => c.id == id);
        if(index !== -1) toateCererileBB[index].status = newStatus;
    }
};

function afiseazaBuyBack() {
    const tableBody = document.getElementById('admin-bb-list');

    if (toateCererileBB.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 30px;">Nu există nicio cerere de BuyBack momentan.</td></tr>`;
        return;
    }

    tableBody.innerHTML = '';
    toateCererileBB.forEach(c => {
        const d = new Date(c.created_at);
        const dataF = d.toLocaleDateString('ro-RO') + ' - ' + d.toLocaleTimeString('ro-RO').slice(0, 5);
        const statusActual = c.status || 'Nou';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>#${c.id}</strong><br><small style="color:var(--txt2);">${dataF}</small></td>
            <td><strong>${c.nume}</strong><br><small>${c.telefon}</small></td>
            <td><strong>${c.brand} ${c.model}</strong><br><small>${c.stocare} | Baterie: ${c.baterie}</small></td>
            <td><strong style="color: var(--accent); font-size: 16px;">${c.pret_estimat}</strong></td>
            <td>
                <select class="status-select ${getStatusColorBB(statusActual)}" onchange="schimbaStatusBB('${c.id}', this)">
                    <option value="Nou" ${statusActual === 'Nou' ? 'selected' : ''}>🌟 Nou (Necontactat)</option>
                    <option value="In discutie" ${statusActual === 'In discutie' ? 'selected' : ''}>📞 În discuție</option>
                    <option value="Acceptat" ${statusActual === 'Acceptat' ? 'selected' : ''}>✅ Acceptat (Aduce device)</option>
                    <option value="Respins" ${statusActual === 'Respins' ? 'selected' : ''}>❌ Respins</option>
                </select>
            </td>
            <td>
                <button class="action-btn" style="background: #f3f4f6; border: 1px solid #d1d5db; color: #111827;" onclick="deschideDetaliiBB('${c.id}')">
                    🔍 Fișă Evaluare
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

window.deschideDetaliiBB = function(id) {
    const c = toateCererileBB.find(x => x.id == id);
    if(!c) return;

    const d = new Date(c.created_at);
    const dataF = d.toLocaleDateString('ro-RO') + ' ' + d.toLocaleTimeString('ro-RO');
    const statusCuloare = getStatusColorBB(c.status || 'Nou');

    const container = document.getElementById('bb-content');
    container.innerHTML = `
        <div class="invoice-actions no-print">
            <button class="btn-print" onclick="window.print()">🖨️ Printează Fișa</button>
            <button class="btn-close-inv" onclick="inchideDetaliiBB()">❌ Închide</button>
        </div>

        <div style="border-bottom: 2px solid var(--border); padding-bottom: 20px; margin-bottom: 30px; display:flex; justify-content:space-between; align-items:center;">
            <div>
                <h2 style="margin:0; font-size:24px; color:var(--txt); font-weight:800; text-transform: uppercase;">Fișă Evaluare Device</h2>
                <p style="margin:5px 0 0 0; color:var(--txt2); font-size:14px;">ID Cerere: #${c.id} | Data recepției: ${dataF}</p>
            </div>
            <div class="invoice-status-badge ${statusCuloare}" style="font-size:14px;">${(c.status || 'Nou').toUpperCase()}</div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 30px;">
            <div style="background: #f9fafb; padding: 20px; border-radius: 12px; border: 1px solid var(--border);">
                <h3 style="margin: 0 0 15px 0; font-size: 13px; text-transform: uppercase; color: var(--txt2); letter-spacing: 0.5px;">👤 Date Client</h3>
                <div style="margin-bottom: 8px; font-size: 15px;"><strong>Nume:</strong> ${c.nume}</div>
                <div style="margin-bottom: 8px; font-size: 15px;"><strong>Telefon:</strong> <a href="tel:${c.telefon}" style="color:var(--txt); font-weight: 600;">${c.telefon}</a></div>
                <div style="margin-bottom: 8px; font-size: 15px;"><strong>Email:</strong> ${c.email !== '-' ? `<a href="mailto:${c.email}" style="color:var(--txt);">${c.email}</a>` : '<span style="color:var(--txt2);">Nespecificat</span>'}</div>
            </div>

            <div style="background: rgba(227,91,0,0.04); padding: 20px; border-radius: 12px; border: 1px solid rgba(227,91,0,0.2);">
                <h3 style="margin: 0 0 15px 0; font-size: 13px; text-transform: uppercase; color: var(--accent); letter-spacing: 0.5px;">💰 Ofertă Sistem</h3>
                <div style="font-size: 34px; font-weight: 900; color: var(--txt); font-family:'Montserrat', sans-serif;">${c.pret_estimat}</div>
                <p style="margin: 5px 0 0 0; font-size: 12px; color: var(--txt2); line-height: 1.4;">*Aceasta este valoarea calculată automat de platformă pe baza declarațiilor. Prețul final se negociază la testarea fizică.</p>
            </div>
        </div>

        <h3 style="margin: 0 0 15px 0; font-size: 16px; color: var(--txt); border-bottom: 1px solid var(--border); padding-bottom: 10px;">📱 Specificații Dispozitiv Declarate</h3>
        
        <table style="width:100%; border-collapse: collapse; font-size:15px;">
            <tbody>
                <tr><td style="padding:14px 0; border-bottom:1px solid var(--border); color:var(--txt2); width:40%;">Tip Dispozitiv</td><td style="padding:14px 0; border-bottom:1px solid var(--border); font-weight:600;">${c.tip_device}</td></tr>
                <tr><td style="padding:14px 0; border-bottom:1px solid var(--border); color:var(--txt2);">Producător / Brand</td><td style="padding:14px 0; border-bottom:1px solid var(--border); font-weight:600;">${c.brand}</td></tr>
                <tr><td style="padding:14px 0; border-bottom:1px solid var(--border); color:var(--txt2);">Model Exact</td><td style="padding:14px 0; border-bottom:1px solid var(--border); font-weight:600; font-size: 16px;">${c.model}</td></tr>
                <tr><td style="padding:14px 0; border-bottom:1px solid var(--border); color:var(--txt2);">Capacitate Stocare</td><td style="padding:14px 0; border-bottom:1px solid var(--border); font-weight:600;">${c.stocare}</td></tr>
                <tr><td style="padding:14px 0; border-bottom:1px solid var(--border); color:var(--txt2);">Sănătate Baterie</td><td style="padding:14px 0; border-bottom:1px solid var(--border); font-weight:600;">${c.baterie}</td></tr>
                <tr><td style="padding:14px 0; color:var(--txt2);">Stare Estetică/Fizică</td><td style="padding:14px 0; font-weight:700; color:var(--accent);">${c.stare}</td></tr>
            </tbody>
        </table>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid var(--border); text-align: center; color: var(--txt2); font-size: 13px;">
            Document intern Ovifone - Gestiune Trade-In
        </div>
    `;
    document.getElementById('bb-modal').classList.add('active');
};

window.inchideDetaliiBB = function() {
    document.getElementById('bb-modal').classList.remove('active');
};