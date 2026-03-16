import { supabase } from './config.js';

document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('search');

    const termDisplay  = document.getElementById('search-term-display');
    const countDisplay = document.getElementById('search-count');
    const grid         = document.getElementById('search-results-grid');
    const controlsBar  = document.getElementById('search-controls-bar');
    const sortSelect   = document.getElementById('sort-select');
    const heroInput    = document.getElementById('search-hero-input');
    const heroForm     = document.getElementById('search-hero-form');

    if (heroInput && query) heroInput.value = query;

    heroForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = heroInput?.value.trim();
        if (val) window.location.href = 'cautare.html?search=' + encodeURIComponent(val);
    });

    if (!query) {
        termDisplay.textContent = 'nimic';
        grid.innerHTML = buildEmptyState('Nu ai introdus un termen.', 'Încearcă să cauți un produs, brand sau categorie.');
        return;
    }

    termDisplay.textContent = query;

    let allRezultate = [];
    let activeFilter = 'all';

    try {
        const { data: produse, error } = await supabase.from('produse').select('*');
        if (error) throw error;

        const q = query.toLowerCase();
        allRezultate = produse.filter(p =>
            (p.nume      && p.nume.toLowerCase().includes(q)) ||
            (p.brand     && p.brand.toLowerCase().includes(q)) ||
            (p.categorie && p.categorie.toLowerCase().includes(q)) ||
            (p.culori    && p.culori.toLowerCase().includes(q))
        );

        if (allRezultate.length > 0) controlsBar.style.display = 'block';

        renderResults(allRezultate);

        document.querySelectorAll('.filter-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                activeFilter = chip.dataset.filter;
                renderResults(getSorted(getFiltered(allRezultate)));
            });
        });

        sortSelect?.addEventListener('change', () => {
            renderResults(getSorted(getFiltered(allRezultate)));
        });

    } catch (err) {
        console.error(err);
        grid.innerHTML = `<div style="grid-column:1/-1;color:red;text-align:center;padding:60px;">Eroare la conectarea cu baza de date.</div>`;
    }

    function getFiltered(arr) {
        if (activeFilter === 'all') return arr;
        return arr.filter(p => p.categorie && p.categorie.toLowerCase().includes(activeFilter));
    }

    function getSorted(arr) {
        const val = sortSelect?.value || 'relevanta';
        const copy = [...arr];
        if (val === 'pret-asc')  return copy.sort((a, b) => (a.pret || 0) - (b.pret || 0));
        if (val === 'pret-desc') return copy.sort((a, b) => (b.pret || 0) - (a.pret || 0));
        if (val === 'nume')      return copy.sort((a, b) => (a.nume || '').localeCompare(b.nume || '', 'ro'));
        return copy;
    }

    // Parsează "Negru|#111111, Alb|#ffffff" → [{name, hex}]
    function parseCulori(raw) {
        if (!raw) return [];
        return raw.split(',').map(c => {
            const parts = c.trim().split('|');
            return {
                name: parts[0]?.trim() || '',
                hex:  parts[1]?.trim() || null
            };
        }).filter(c => c.name);
    }

    function renderResults(arr) {
        const sorted = getSorted(getFiltered(arr));

        countDisplay.textContent = sorted.length === 1
            ? '1 produs găsit'
            : `${sorted.length} produse găsite`;

        if (sorted.length === 0) {
            grid.innerHTML = buildEmptyState(
                'Nu am găsit niciun produs',
                `Nu există rezultate pentru "${query}"${activeFilter !== 'all' ? ' în categoria selectată' : ''}. Încearcă alți termeni.`
            );
            return;
        }

        grid.innerHTML = '';

        sorted.forEach((p, index) => {
            const card = document.createElement('div');
            card.className = 'premium-card';
            card.style.animationDelay = `${index * 50}ms`;

            const hasSale  = p.pret_vechi && p.pret_vechi > p.pret;
            const discount = hasSale
                ? Math.round(((p.pret_vechi - p.pret) / p.pret_vechi) * 100)
                : 0;
            const pretFmt  = p.pret       ? p.pret.toLocaleString('ro-RO') + ' lei' : '';
            const pretVFmt = p.pret_vechi ? p.pret_vechi.toLocaleString('ro-RO') + ' lei' : '';

            // Culori ca swatches
            const culori = parseCulori(p.culori);
            const swatchesHtml = culori.length > 0 ? `
                <div class="card-color-swatches">
                    ${culori.slice(0, 4).map(c =>
                        c.hex
                            ? `<span class="color-swatch" style="background:${c.hex};" title="${c.name}"></span>`
                            : `<span class="color-swatch" style="background:#ccc;" title="${c.name}"></span>`
                    ).join('')}
                    ${culori.length > 4 ? `<span class="color-swatch-more">+${culori.length - 4}</span>` : ''}
                </div>` : '';

            // Categorie label
            const catMap = { 'telefoane':'Telefon','tablete':'Tabletă','casti':'Căști','accesorii':'Accesoriu','huse':'Husă','folii':'Folie' };
            const catLabel = p.categorie ? (catMap[p.categorie.toLowerCase()] || p.categorie) : '';

            card.innerHTML = `
                <a href="telefoane/produs/produs.html?id=${p.id}" class="premium-card-inner" style="text-decoration:none; color:inherit;">
                    ${hasSale ? '<div class="corner-ribbon">Sale!</div>' : ''}
                    <div class="premium-media">
                        <img src="${p.imagine_url}" alt="${p.nume}" loading="lazy">
                    </div>
                    <div class="premium-info">
                        <div class="card-top-meta">
                            ${p.brand ? `<span class="card-brand">${p.brand}</span>` : ''}
                            ${catLabel  ? `<span class="card-category-dot">${catLabel}</span>` : ''}
                        </div>
                        <h3 class="premium-name">${p.nume}</h3>
                        ${swatchesHtml}
                        <div class="premium-pricing">
                            <div class="price-stack">
                                <span class="price-current">${pretFmt}</span>
                                ${hasSale ? `<span class="price-old">${pretVFmt}</span>` : ''}
                            </div>
                            ${hasSale
                                ? `<span class="price-discount-badge">-${discount}%</span>`
                                : `<div class="card-cta-arrow">
                                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                                   </div>`
                            }
                        </div>
                    </div>
                </a>`;

            grid.appendChild(card);
        });
    }

    function buildEmptyState(title, desc) {
        return `
        <div class="empty-state">
            <div class="empty-state-icon">
                <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                    <circle cx="11" cy="11" r="7"/><path d="M21 21l-5.2-5.2"/>
                </svg>
            </div>
            <h2>${title}</h2>
            <p>${desc}</p>
            <div class="empty-state-actions">
                <a href="telefoane/telefoane.html" class="btn-primary">Telefoane</a>
                <a href="toate/toate.html" class="btn-secondary">Toate produsele</a>
            </div>
        </div>`;
    }
});