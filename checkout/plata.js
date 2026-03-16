import { supabase } from '../config.js'; // Verifică dacă calea către config e corectă (../config.js sau ./config.js)

document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('order_id');
    const statusText = document.querySelector('p'); 
    const spinner = document.querySelector('.spinner');
    const title = document.querySelector('h2');

    if (!orderId) {
        afiseazaEroareClient();
        return;
    }

    try {
        // 1. Căutăm comanda în baza de date
        const { data: comanda, error } = await supabase
            .from('comenzi')
            .select('*')
            .eq('id', orderId)
            .single();

        if (error || !comanda) throw new Error('Nu am putut găsi comanda.');

        // 2. Apelăm funcția de plată de pe server
        const { data, error: functionError } = await supabase.functions.invoke('plata-stripe', {
            body: { orderId: comanda.id, total: comanda.total }
        });

        if (functionError || (data && data.error)) {
            // Ascundem eroarea reală doar în consolă pentru tine
            console.error("Eroare server/Stripe:", functionError || data.error);
            throw new Error('Eroare conexiune');
        }

        // 3. Totul e ok, mergem la plată!
        if (data && data.url) {
            window.location.href = data.url;
        } else {
            throw new Error('Lipsă link');
        }

    } catch (err) {
        console.error("Eroare rețea:", err);
        afiseazaEroareClient();
    }

    // Funcția care afișează mesajul frumos pentru client
    function afiseazaEroareClient() {
        spinner.style.display = 'none'; // Ascundem cercul de încărcare
        title.textContent = 'Oops! Ceva nu a mers bine.';
        title.style.color = '#ef4444'; // Îl facem roșu
        
        // Înlocuiește 40700000000 cu numărul tău (ex: 40740123456)
        const numarWhatsApp = "40738700777"; 
        
        statusText.innerHTML = `
            Ne pare rău, conexiunea cu procesatorul de plăți a fost întreruptă. <strong>Nu ți-au fost retrași bani din cont.</strong><br><br>
            Te rugăm să te întorci la magazin și să reîncerci, sau contactează-ne pentru suport tehnic:<br>
            
            <a href="https://wa.me/${numarWhatsApp}" target="_blank" style="display:inline-flex; align-items:center; justify-content:center; gap:8px; margin-top:20px; background:#25D366; color:#fff; padding:12px 24px; border-radius:12px; text-decoration:none; font-weight:700; transition:0.3s; font-size: 15px;">
                💬 Contactează-ne pe WhatsApp
            </a>
            <br><br>
            <a href="../checkout.html" style="color:#635bff; text-decoration:none; font-weight:600; font-size: 14px;">&larr; Înapoi la finalizare comandă</a>
        `;
    }
});