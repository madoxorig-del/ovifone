import { supabase } from '../config.js';

window.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('plata') === 'anulata' && urlParams.get('order_id')) {
        const orderId = urlParams.get('order_id');
        await supabase.from('comenzi').update({ status: 'Anulata' }).eq('id', orderId);
        
        const cancelModal = document.getElementById('cancel-modal');
        if(cancelModal) {
            cancelModal.classList.add('active');
            document.getElementById('btn-close-cancel').addEventListener('click', () => {
                cancelModal.classList.remove('active');
            });
        }
        window.history.replaceState({}, document.title, window.location.pathname);
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const DOM = {
        form: document.getElementById('checkout-form'),
        productsList: document.getElementById('cart-products-list'),
        summSubtotal: document.getElementById('summ-subtotal'),
        summShipping: document.getElementById('summ-shipping'),
        summTotal: document.getElementById('summ-total'),
        btnTotal: document.getElementById('btn-total-price'),
        submitBtn: document.getElementById('main-submit-btn'),
        successModal: document.getElementById('success-modal'),
        toastContainer: document.getElementById('toast-container'),
        addressWrapper: document.getElementById('address-fields-wrapper'),
        inputs: {
            nume: document.getElementById('nume_complet'),
            telefon: document.getElementById('telefon'),
            email: document.getElementById('email'),
            tara: document.getElementById('tara'),
            judet: document.getElementById('judet'),
            localitate: document.getElementById('localitate'),
            adresa: document.getElementById('adresa')
        },
        deliveryRadios: document.querySelectorAll('.delivery-card'),
        paymentRadios: document.querySelectorAll('.payment-card'),
        
        // Elemente Promo Code
        promoInput: document.getElementById('promo-input'),
        applyPromoBtn: document.getElementById('apply-promo-btn'),
        promoWrap: document.getElementById('promo-wrap'),
        promoMessage: document.getElementById('promo-message'),
        discountRow: document.getElementById('discount-row'),
        summDiscount: document.getElementById('summ-discount')
    };

    const CODURI_VALIDE = {
        'OVI10': { type: 'percent', val: 10 },
        'REDUCERE50': { type: 'fixed', val: 50 }
    };

    const state = {
        cart: JSON.parse(localStorage.getItem('ovifone_cart') || '[]'),
        subtotal: 0,
        shipping: 30, // Default pentru Romania
        discount: 0,  // Salvam reducerea aici pentru a fi procesata centralizat
        total: 0,
        isSubmitting: false,
        deliveryType: 'curier',
        currentUser: null 
    };

    async function init() {
        if (state.cart.length === 0) {
            window.location.href = '../index.html';
            return;
        }
        renderCart();
        bindEvents();

        const { data: { session } } = await supabase.auth.getSession();
        if (session && session.user) {
            state.currentUser = session.user;
            autoFillUserData(session.user);
        }
    }

    function autoFillUserData(user) {
        const meta = user.user_metadata || {};
        
        if (meta.full_name) DOM.inputs.nume.value = meta.full_name;
        if (user.email) DOM.inputs.email.value = user.email;
        if (meta.phone) DOM.inputs.telefon.value = meta.phone;

        if (meta.tara) DOM.inputs.tara.value = meta.tara;
        if (meta.judet) DOM.inputs.judet.value = meta.judet;
        if (meta.localitate) DOM.inputs.localitate.value = meta.localitate;
        if (meta.adresa) DOM.inputs.adresa.value = meta.adresa;
        
        handleCountryChange();
    }

    function renderCart() {
        DOM.productsList.innerHTML = '';
        state.subtotal = 0;

        state.cart.forEach(item => {
            state.subtotal += item.price * item.qty;
            const el = document.createElement('div');
            el.className = 'prod-item';
            el.innerHTML = `
                <div class="prod-img-box">
                    <img src="${item.img}" alt="Product">
                    <div class="prod-qty">${item.qty}</div>
                </div>
                <div class="prod-details">
                    <div class="prod-title">${item.title}</div>
                    <div class="prod-var">${item.variant || ''}</div>
                </div>
                <div class="prod-price">${item.price * item.qty} lei</div>
            `;
            DOM.productsList.appendChild(el);
        });

        updateTotalsDOM();
    }

    // Actualizare centralizata a preturilor (Rezolva problema reducerilor)
    function updateTotalsDOM() {
        let baseTotal = state.subtotal + state.shipping;
        
        // Nu putem avea o reducere mai mare decat subtotalul
        if (state.discount > state.subtotal) {
            state.discount = state.subtotal;
        }
        
        // Setam TOTALUL REAL care va pleca spre baza de date
        state.total = baseTotal - state.discount;

        DOM.summSubtotal.textContent = `${state.subtotal} lei`;
        DOM.summShipping.textContent = state.shipping === 0 ? 'Gratuit' : `${state.shipping} lei`;
        
        if (state.discount > 0) {
            DOM.discountRow.style.display = 'flex';
            DOM.summDiscount.textContent = `-${state.discount} lei`;
        } else {
            DOM.discountRow.style.display = 'none';
        }

        DOM.summTotal.textContent = `${state.total} lei`;
        DOM.btnTotal.textContent = `${state.total} lei`;
    }

    function handleCountryChange() {
        if (state.deliveryType === 'magazin') return;
        
        const taraAleasa = DOM.inputs.tara.value;
        if (taraAleasa === 'România') {
            state.shipping = 30;
        } else {
            state.shipping = 90; // Taxa pentru Europa
        }
        updateTotalsDOM();
    }

    function arataMesajPromo(text, type) {
        DOM.promoMessage.textContent = text;
        DOM.promoMessage.style.display = 'block';
        DOM.promoMessage.style.color = type === 'error' ? '#ef4444' : '#10b981'; 
    }

    function bindEvents() {
        DOM.inputs.tara.addEventListener('change', handleCountryChange);

        DOM.deliveryRadios.forEach(card => {
            card.addEventListener('click', () => {
                DOM.deliveryRadios.forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                
                const input = card.querySelector('input');
                input.checked = true;
                state.deliveryType = input.value;

                if (state.deliveryType === 'magazin') {
                    state.shipping = 0;
                    DOM.addressWrapper.classList.add('hidden');
                    DOM.inputs.tara.required = false;
                    DOM.inputs.judet.required = false;
                    DOM.inputs.localitate.required = false;
                    DOM.inputs.adresa.required = false;
                } else {
                    DOM.addressWrapper.classList.remove('hidden');
                    DOM.inputs.tara.required = true;
                    DOM.inputs.judet.required = true;
                    DOM.inputs.localitate.required = true;
                    DOM.inputs.adresa.required = true;
                    handleCountryChange(); 
                }
                updateTotalsDOM();
            });
        });

        DOM.paymentRadios.forEach(card => {
            if (card.classList.contains('disabled')) return;
            card.addEventListener('click', () => {
                DOM.paymentRadios.forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                card.querySelector('input').checked = true;
            });
        });

        Object.values(DOM.inputs).forEach(input => {
            input.addEventListener('input', () => removeError(input));
            input.addEventListener('blur', () => validateField(input));
        });

        DOM.form.addEventListener('submit', handleFormSubmit);

        // Eveniment integrat pentru Codul Promoțional
        if (DOM.applyPromoBtn) {
            DOM.applyPromoBtn.addEventListener('click', () => {
                const code = DOM.promoInput.value.trim().toUpperCase();
                if (code === "") {
                    DOM.promoWrap.style.borderColor = '#ef4444';
                    arataMesajPromo('Te rugăm să introduci un cod.', 'error');
                    return;
                }
                if (CODURI_VALIDE[code]) {
                    DOM.promoInput.disabled = true;
                    DOM.promoWrap.style.borderColor = '#10b981'; 
                    DOM.promoInput.style.color = '#10b981';
                    DOM.applyPromoBtn.textContent = 'Aplicat';
                    DOM.applyPromoBtn.style.background = '#10b981';
                    DOM.applyPromoBtn.disabled = true;
                    
                    if (CODURI_VALIDE[code].type === 'percent') {
                        state.discount = Math.round((state.subtotal * CODURI_VALIDE[code].val) / 100);
                    } else {
                        state.discount = CODURI_VALIDE[code].val;
                    }
                    
                    updateTotalsDOM(); // Recalculam totul corect aici!
                    arataMesajPromo(`Cod aplicat! Ai economisit ${state.discount} lei.`, 'success');
                } else {
                    DOM.promoInput.value = '';
                    DOM.promoWrap.style.borderColor = '#ef4444'; 
                    arataMesajPromo('Acest cod nu există sau a expirat.', 'error');
                    setTimeout(() => {
                        if(!DOM.promoInput.disabled) {
                            DOM.promoWrap.style.borderColor = 'var(--border-soft)';
                            DOM.promoMessage.style.display = 'none';
                        }
                    }, 3500);
                }
            });
        }
    }

    function validateField(input) {
        if (!input.required && input.value.trim() === '') {
            removeError(input);
            return true;
        }

        let isValid = true;
        const val = input.value.trim();

        if (val === '') {
            isValid = false;
        } else if (input.id === 'email') {
            const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            isValid = re.test(val);
        } else if (input.id === 'telefon') {
            const re = /^[0-9+ ]{10,15}$/; 
            isValid = re.test(val);
        }

        if (!isValid) {
            input.parentElement.classList.add('error');
        } else {
            removeError(input);
        }
        return isValid;
    }

    function removeError(input) {
        input.parentElement.classList.remove('error');
    }

    function showToast(msg) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg> <span>${msg}</span>`;
        DOM.toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('hide');
            setTimeout(() => toast.remove(), 400);
        }, 4000);
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        if (state.isSubmitting) return;

        let formValid = true;
        Object.values(DOM.inputs).forEach(input => {
            if (!validateField(input)) formValid = false;
        });

        if (!formValid) {
            showToast('Te rugăm să corectezi câmpurile marcate cu roșu.');
            const firstError = document.querySelector('.input-wrapper.error');
            if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        const paymentMethod = document.querySelector('input[name="payment_method"]:checked').value;
        setLoadingState(true);

        let finalTara = DOM.inputs.tara.value;
        let finalJudet = DOM.inputs.judet.value.trim();
        let finalLocalitate = DOM.inputs.localitate.value.trim();
        let finalAdresa = DOM.inputs.adresa.value.trim();

        if (state.deliveryType === 'magazin') {
            finalTara = 'România';
            finalJudet = 'Magazin';
            finalLocalitate = 'Magazin';
            finalAdresa = 'Ridicare personală din magazin';
        }

        const statusComanda = paymentMethod === 'card' ? 'In asteptare (Neplatita)' : 'Noua';

        const orderData = {
            user_id: state.currentUser ? state.currentUser.id : null,
            nume_complet: DOM.inputs.nume.value.trim(),
            telefon: DOM.inputs.telefon.value.trim(),
            email: DOM.inputs.email.value.trim(),
            tara: finalTara, 
            judet: finalJudet,
            localitate: finalLocalitate,
            adresa: finalAdresa,
            metoda_plata: paymentMethod,
            total: state.total, // Acum preia totalul real, inclusiv cu reducere!
            detalii_cos: state.cart,
            status: statusComanda
        };

        try {
            if (state.currentUser && state.deliveryType !== 'magazin') {
                await supabase.auth.updateUser({
                    data: {
                        phone: DOM.inputs.telefon.value.trim(),
                        tara: finalTara, 
                        judet: finalJudet,
                        localitate: finalLocalitate,
                        adresa: finalAdresa
                    }
                });
            }

            const { data, error } = await supabase.from('comenzi').insert([orderData]).select();
            
            if (error) {
                console.error("Eroare Supabase:", error);
                showToast('Eroare baza de date: ' + error.message); // 🟢 ACUM NE VA ARĂTA EROAREA REALĂ!
                setLoadingState(false);
                return;
            }

            const comandaPlasata = data[0];

            if (paymentMethod === 'card') {
                window.location.href = `plata.html?order_id=${comandaPlasata.id}`;
            } else {
                handleSuccess();
            }

        } catch (err) {
            console.error("Eroare generala:", err);
            showToast('A apărut o problemă de rețea. Te rugăm să reîncerci.');
            setLoadingState(false);
        }
    }

    function setLoadingState(isLoading) {
        state.isSubmitting = isLoading;
        if (isLoading) {
            DOM.submitBtn.classList.add('loading');
            DOM.submitBtn.disabled = true;
            Object.values(DOM.inputs).forEach(i => i.disabled = true);
        } else {
            DOM.submitBtn.classList.remove('loading');
            DOM.submitBtn.disabled = false;
            Object.values(DOM.inputs).forEach(i => i.disabled = false);
        }
    }

    function handleSuccess() {
        localStorage.removeItem('ovifone_cart');
        window.dispatchEvent(new Event('cartUpdated'));
        DOM.successModal.classList.add('active');
        setTimeout(() => {
            window.location.href = '../index.html';
        }, 3500);
    }

    init();
});