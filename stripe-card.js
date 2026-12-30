// Card entry for businesses whose card payments run on Stripe (Stripe Connect). The card number goes to Stripe only
// (Stripe.js Elements, on the business's connected account); Dozfi receives a payment method id. When the bank asks
// the customer to confirm (3-D Secure), Stripe shows its own check. Used by the booking page, the invoice page and the
// owner's checkout; with the simulated test provider those pages keep their labelled test cards instead.
window.DozfiCard = {
  // Stripe's bank-check window without a card form (a page reopened during a check).
  async actions(card) {
    if (!card || card.provider !== 'stripe_connect' || !card.publishableKey) return null;
    await this.load();
    const stripe = window.Stripe(card.publishableKey, card.account ? { stripeAccount: card.account } : {});
    return {
      async confirmSetup(secret) { const r = await stripe.confirmCardSetup(secret); if (r.error) throw new Error(r.error.message || 'The card was not confirmed.'); return r.setupIntent ? r.setupIntent.status : 'unknown'; }
    };
  },
  async load() {
    if (!window.Stripe) {
      await new Promise((ok, no) => {
        const s = document.createElement('script'); s.src = 'https://js.stripe.com/v3/'; s.onload = ok;
        s.onerror = () => no(new Error("The card form couldn't load. Check your connection and try again."));
        document.head.appendChild(s);
      });
    }
  },
  async mount(el, card) {
    if (!el || !card || card.provider !== 'stripe_connect' || !card.publishableKey) return null;
    await this.load();
    const stripe = window.Stripe(card.publishableKey, card.account ? { stripeAccount: card.account } : {});
    const ce = stripe.elements().create('card');
    ce.mount(el);
    return {
      async token() { const r = await stripe.createPaymentMethod({ type: 'card', card: ce }); if (r.error) throw new Error(r.error.message || 'Check the card details.'); return r.paymentMethod.id; },
      // A card being saved (SetupIntent) that the bank asks the customer to confirm.
      async confirmSetup(secret) { const r = await stripe.confirmCardSetup(secret); if (r.error) throw new Error(r.error.message || 'The card was not confirmed.'); return r.setupIntent ? r.setupIntent.status : 'unknown'; },
      async confirm(secret) { const r = await stripe.handleNextAction({ clientSecret: secret }); if (r.error) throw new Error(r.error.message || 'The card was not confirmed.'); return r.paymentIntent ? r.paymentIntent.status : null; }
    };
  }
};
// The bank's check on a card being saved, the same on every page: Stripe's window (or the test buttons), then Dozfi is
// asked what happened. opts: { box (element to draw in), api(path, body), setup, handle, onDone(result), onFail(msg) }.
window.DozfiCardCheck = function (opts) {
  const box = opts.box, su = opts.setup;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let tries = 0;
  const ask = async outcome => {
    const m = box.querySelector('[data-cc-msg]');
    try {
      const r = await opts.api(`/public/card-setups/${su.id}/confirm`, Object.assign({ confirmToken: su.confirmToken }, outcome ? { outcome } : {}));
      if (r.pending) { if (++tries <= 40) return setTimeout(() => ask(null), 3000); if (m) { m.textContent = "Your bank hasn't answered yet. You can close this page; we'll finish when it does."; m.style.display = 'block'; } return; }
      opts.onDone(r);
    } catch (e) { opts.onFail(e.message, e); }
  };
  box.innerHTML = `<div class="step-t" style="margin-bottom:6px">Confirm your card with your bank</div>
    <div class="chosen" style="margin-bottom:12px">${esc(opts.message || 'Your bank needs you to confirm this card before it can be saved.')} Nothing is booked or charged until you do.</div>
    ${su.clientSecret && opts.handle ? '<div class="fine">Your bank\'s check opens in a window. Follow its steps.</div>'
      : su.clientSecret ? '<div class="fine">Checking with your bank… If you finished its check, this page updates by itself.</div>'
      : `<button class="btn" type="button" data-cc="approve" style="width:100%">Confirm the card (test bank check)</button><button class="change" type="button" data-cc="decline" style="margin-top:8px">My bank declines it (test)</button>`}
    <div class="msg" data-cc-msg role="status"></div>`;
  box.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => { b.disabled = true; ask(b.dataset.cc); });
  if (su.clientSecret && opts.handle) opts.handle.confirmSetup(su.clientSecret).then(() => ask(null)).catch(() => ask(null));
  return { resume: () => ask(null) };
};
