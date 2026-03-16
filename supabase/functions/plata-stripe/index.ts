import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import Stripe from 'https://esm.sh/stripe@12.0.0?target=deno'

// Conectarea sigură
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') as string, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
})

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: any) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { orderId, total } = await req.json()
    const amountInBani = Math.round(total * 100)
    
    // Ne asigurăm că te poate întoarce pe site-ul tău corect (Live Server)
    const origin = req.headers.get('origin') || 'http://127.0.0.1:5500'

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'], // <--- Am revenit la varianta care a funcționat perfect
      line_items: [
        {
          price_data: {
            currency: 'ron',
            product_data: {
              name: `Comanda #${orderId} - Ovifone`,
            },
            unit_amount: amountInBani,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${origin}/index.html?plata=succes`,
      cancel_url: `${origin}/checkout/checkout.html?plata=anulata&order_id=${orderId}`,
      metadata: { orderId: String(orderId) }, // OBLIGATORIU TEXT
    })

    return new Response(
      JSON.stringify({ url: session.url }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    )
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})