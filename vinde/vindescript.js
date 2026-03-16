import { supabase } from '../config.js';

document.addEventListener('DOMContentLoaded', () => {
    'use strict';
  
    /* ══ 1. ANIMATII SCROLL (Intersection Observer) ══ */
    const revealElements = document.querySelectorAll('[data-reveal="true"]');
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const delay = el.getAttribute('data-delay') || 0;
                setTimeout(() => el.classList.add('is-revealed'), parseInt(delay));
                observer.unobserve(el);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
    revealElements.forEach(el => revealObserver.observe(el));
  
    /* ══ 2. MODIFICATORI DE PRET ══ */
    const storageModifiers = {
        '64GB': 0.80,   // scade pretul cu 20%
        '128GB': 0.90,  // scade pretul cu 10%
        '256GB': 1.00,  // baza
        '512GB': 1.15,  // creste pretul cu 15%
        '1TB': 1.30     // creste pretul cu 30%
    };

    /* ══ 3. STATE MANAGEMENT WIZARD ══ */
    let currentStep = 1;
    const totalSteps = 4;
    const state = {
        deviceType: '',
        brand: '',
        modelName: '',
        storage: '',
        battery: null, // Am setat bateria pe null la inceput ca sa arate "-"
        batteryUnknown: false,
        condition: '',
        condModifier: 1
    };

    const btnNext = document.getElementById('btn-next');
    const btnPrev = document.getElementById('btn-prev');
    const btnSubmit = document.getElementById('btn-submit');
    const errorMsg = document.getElementById('v-error');
    
    const sumBrand = document.getElementById('sum-brand');
    const sumModel = document.getElementById('sum-model');
    const sumStorage = document.getElementById('sum-storage');
    const sumBattery = document.getElementById('sum-battery');
    const sumCond = document.getElementById('sum-cond');

    /* ══ 4. LOGICA DE INTERFATA SI CALCUL ══ */

    function updateLiveSummary() {
        state.brand = document.getElementById('v-brand').value.trim();
        state.modelName = document.getElementById('v-model').value.trim();

        sumBrand.textContent = state.brand || '-';
        sumModel.textContent = state.modelName || '-';
        sumStorage.textContent = state.storage || '-';
        
        // Afiseaza bateria doar daca a fost setata sau daca a bifat necunoscut
        if (state.batteryUnknown) {
            sumBattery.textContent = 'Necunoscut';
        } else if (state.battery !== null) {
            sumBattery.textContent = `${state.battery}%`;
        } else {
            sumBattery.textContent = '-';
        }

        sumCond.textContent = state.condition || '-';
    }

    // A. Device Type Chips
    document.querySelectorAll('input[name="deviceType"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.deviceType = e.target.value;
            updateLiveSummary();
        });
    });

    document.getElementById('v-brand').addEventListener('input', updateLiveSummary);
    document.getElementById('v-model').addEventListener('input', updateLiveSummary);

    // B. Storage Select
    document.querySelectorAll('input[name="storage"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.storage = e.target.value;
            updateLiveSummary();
        });
    });

    // C. Battery Slider & Android Checkbox
    const battSlider = document.getElementById('v-battery');
    const battValText = document.getElementById('batt-val');
    
    battSlider.addEventListener('input', (e) => {
        state.battery = parseInt(e.target.value);
        battValText.textContent = `${state.battery}%`;
        const percent = ((state.battery - 50) / 50) * 100;
        battValText.style.left = `calc(${percent}% + (${8 - percent * 0.15}px))`;
        updateLiveSummary();
    });

    const battUnknownCheck = document.getElementById('battery-unknown');
    const battRangeWrap = document.getElementById('battery-range-wrap');
    
    battUnknownCheck.addEventListener('change', (e) => {
        state.batteryUnknown = e.target.checked;
        if (state.batteryUnknown) {
            battRangeWrap.style.opacity = '0.4';
            battRangeWrap.style.pointerEvents = 'none';
            state.battery = null; // resetam valoarea bateriei
        } else {
            battRangeWrap.style.opacity = '1';
            battRangeWrap.style.pointerEvents = 'auto';
            state.battery = parseInt(battSlider.value); // preluam valoarea curenta
        }
        updateLiveSummary();
    });

    // D. Condition Select
    document.querySelectorAll('input[name="condition"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.condition = e.target.value;
            state.condModifier = parseFloat(e.target.dataset.mod); 
            updateLiveSummary();
        });
    });

    // E. Algoritm Generare Pret Fals
    function calculateSimulatedOffer() {
        let base = 2000 + (state.brand.length * 50) + (state.modelName.length * 100);
        
        if (state.deviceType === 'Tabletă') base += 500;
        if (state.deviceType === 'Laptop') base += 1500;
        if (state.deviceType === 'Smartwatch') base -= 800;

        let price = base;

        const storeMod = storageModifiers[state.storage] || 1;
        price = price * storeMod;

        // Bateria scade pretul doar daca o stim si e sub 80%
        let currentBatt = state.battery || 85; 
        if (!state.batteryUnknown && currentBatt < 80) {
            price -= 250; 
        }

        price = price * state.condModifier;

        return Math.max(Math.round(price / 10) * 10, 150); 
    }

    function animatePriceCounter(targetValue) {
        const display = document.getElementById('price-counter');
        const loader = document.querySelector('.calc-loader');
        const resultDiv = document.querySelector('.calc-result');
        
        loader.style.display = 'flex';
        resultDiv.style.display = 'none';
        
        setTimeout(() => {
            loader.style.display = 'none';
            resultDiv.style.display = 'block';
            
            document.querySelector('.cr-label').textContent = 'Până la:';
            document.querySelector('.cr-note').textContent = '*Prețul este estimativ. Suma finală se stabilește la testare.';
            
            display.innerHTML = '0';
            
            let cur = 0;
            const step = targetValue / 40; 
            
            const tick = () => {
                cur += step;
                if (cur >= targetValue) {
                    display.textContent = targetValue.toLocaleString('ro-RO') + ' lei';
                } else {
                    display.textContent = Math.floor(cur).toLocaleString('ro-RO');
                    requestAnimationFrame(tick);
                }
            };
            requestAnimationFrame(tick);
            
        }, 1500);
    }

    /* ══ 5. NAVIGARE STEPPER ══ */
    function updateStepperUI() {
        errorMsg.textContent = ''; 

        document.querySelectorAll('.step').forEach(stepEl => {
            const stepNum = parseInt(stepEl.dataset.step);
            stepEl.classList.remove('active', 'done');
            if (stepNum === currentStep) stepEl.classList.add('active');
            else if (stepNum < currentStep) stepEl.classList.add('done');
        });
  
        document.querySelectorAll('.step-line').forEach((line, index) => {
            if (index < currentStep - 1) line.classList.add('done');
            else line.classList.remove('done');
        });
  
        document.querySelectorAll('.form-step').forEach(form => form.classList.remove('active'));
        document.getElementById(`step-${currentStep}`).classList.add('active');
  
        btnPrev.style.display = currentStep > 1 ? 'inline-flex' : 'none';
        
        if (currentStep === totalSteps) {
            btnNext.style.display = 'none';
            btnSubmit.style.display = 'inline-flex';
            
            const simulatedPrice = calculateSimulatedOffer();
            animatePriceCounter(simulatedPrice);

        } else {
            btnNext.style.display = 'inline-flex';
            btnSubmit.style.display = 'none';
        }
    }
  
    // Validatorul Strict
    function validateStep(step) {
        if (step === 1) {
            if (!state.deviceType) { shakeError('Alege tipul dispozitivului!'); return false; }
            if (state.brand.length < 2) { shakeError('Introdu numele producătorului!'); return false; }
            if (state.modelName.length < 2) { shakeError('Introdu modelul exact al dispozitivului!'); return false; }
        }
        if (step === 2) {
            if (!state.storage) { shakeError('Selectează capacitatea de stocare!'); return false; }
            // Daca a trecut de pasul 2 fara sa atinga sliderul si fara sa bifeze Android, preluam valoarea implicita (85)
            if (state.battery === null && !state.batteryUnknown) {
                state.battery = parseInt(document.getElementById('v-battery').value);
                updateLiveSummary();
            }
        }
        if (step === 3) {
            if (!state.condition) { shakeError('Bifează starea fizică a dispozitivului!'); return false; }
        }
        if (step === 4) {
            const name = document.getElementById('v-name').value.trim();
            const phone = document.getElementById('v-phone').value.trim();
            if (name.length < 3) { shakeError('Introdu un nume valid!'); return false; }
            if (phone.length < 10) { shakeError('Introdu un număr de telefon valid!'); return false; }
        }
        return true;
    }
  
    function shakeError(msg) {
        errorMsg.textContent = msg;
        errorMsg.style.animation = 'none';
        void errorMsg.offsetWidth; 
        errorMsg.style.animation = 'shake .4s ease';
    }
  
    btnNext.addEventListener('click', () => {
        if (validateStep(currentStep)) {
            currentStep++;
            updateStepperUI();
        }
    });
  
    btnPrev.addEventListener('click', () => {
        currentStep--;
        updateStepperUI();
    });

    /* ══ 6. ACTIUNE RESETARE GLOBALA ══ */
    document.getElementById('top-reset-btn')?.addEventListener('click', () => {
        location.reload(); 
    });
  
    /* ══ 7. FINALIZARE (SUBMIT) ══ */
    btnSubmit.addEventListener('click', async () => {
        if (validateStep(4)) {
            const origText = btnSubmit.innerHTML;
            btnSubmit.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" style="animation: spin 1s linear infinite;"><circle cx="12" cy="12" r="9" stroke="rgba(255,255,255,.3)" stroke-width="3"/><path d="M12 3a9 9 0 0 1 9 9" stroke="white" stroke-width="3" stroke-linecap="round"/></svg> Se trimite...`;
            btnSubmit.disabled = true;
            btnPrev.disabled = true;
            
            // Preluam datele finale
            const finalName = document.getElementById('v-name').value.trim();
            const finalPhone = document.getElementById('v-phone').value.trim();
            const finalEmail = document.getElementById('v-email').value.trim();
            const estimatedPrice = calculateSimulatedOffer();

            try {
                // Trimitem datele catre Supabase
                const { data, error } = await supabase
                    .from('cereri_buyback')
                    .insert([
                        {
                            nume: finalName,
                            telefon: finalPhone,
                            email: finalEmail || '-', // Daca nu a pus email, punem o liniuta
                            tip_device: state.deviceType,
                            brand: state.brand,
                            model: state.modelName,
                            stocare: state.storage,
                            baterie: state.batteryUnknown ? 'Necunoscut' : state.battery + '%',
                            stare: state.condition,
                            pret_estimat: estimatedPrice.toString(),
                            status: 'Nou'
                        }
                    ]);

                if (error) throw error;

                // Animam interfata pt succes
                document.getElementById('vf-actions').style.display = 'none'; 
                document.getElementById('step-4').classList.remove('active');
                document.getElementById('step-success').classList.add('active'); 
                document.querySelector('.vf-stepper-wrap').style.display = 'none';
                document.querySelector('.vf-header').style.display = 'none';
                
                toast('Cerere înregistrată cu succes!', 'ok');

            } catch (err) {
                console.error("Eroare la trimiterea in baza de date:", err);
                toast('A apărut o eroare. Încearcă din nou!', 'error');
                
                // Resetam butonul daca a dat eroare ca sa mai incerce o data
                btnSubmit.innerHTML = origText;
                btnSubmit.disabled = false;
                btnPrev.disabled = false;
            }
        }
    });

    document.getElementById('btn-reset-final')?.addEventListener('click', () => {
        location.reload(); 
    });
  
    /* ══ 8. LOGICA FAQ ACORDEON ══ */
    document.querySelectorAll('.faq-question').forEach(btn => {
        btn.addEventListener('click', () => {
            const item = btn.parentElement;
            const answer = item.querySelector('.faq-answer');
            const isActive = item.classList.contains('active');
            
            document.querySelectorAll('.faq-item').forEach(i => {
                i.classList.remove('active');
                i.querySelector('.faq-answer').style.maxHeight = null;
            });

            if (!isActive) {
                item.classList.add('active');
                answer.style.maxHeight = answer.scrollHeight + "px";
            }
        });
    });

    /* ══ 9. TOAST MESSAGES ALERTS ══ */
    let toastTimer;
    function toast(msg, type='ok') {
      const el = document.getElementById('v-toast');
      const ic = document.getElementById('v-toast-ic');
      const ms = document.getElementById('v-toast-msg');
      if (!el||!ic||!ms) return;
      clearTimeout(toastTimer);
      el.classList.remove('show','hide');
      ms.textContent = msg;
      ic.className = 'p-toast-ic ' + type;
      ic.innerHTML = type==='ok'
        ? `<svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="3" fill="none"><polyline points="20 6 9 17 4 12"/></svg>`
        : `<svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="3" fill="none"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      void el.offsetWidth;
      el.classList.add('show');
      toastTimer = setTimeout(()=>{el.classList.replace('show','hide'); setTimeout(()=>el.classList.remove('hide'),400); }, 3000);
    }
});