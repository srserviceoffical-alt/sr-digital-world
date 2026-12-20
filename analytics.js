// SR Digital World. Keep automatic outbound and form tracking off in this stream.
// A WhatsApp handoff is an order enquiry, never evidence of payment.
(() => {
  'use strict';
  const id = 'G-1H0TMS3XV9';
  if (!/^G-[A-Z0-9]+$/.test(id) || location.origin !== 'https://www.srdigitalworld.shop' ||
      window.srdAnalyticsStarted || navigator.globalPrivacyControl === true) return;
  window.srdAnalyticsStarted = true;
  const queue = window.dataLayer = window.dataLayer || [];
  function tag() { queue.push(arguments); }
  function track(name, params) { tag('event', name, {send_to: id, ...params}); }
  const url = new URL(location.origin + location.pathname);
  // Keep campaign attribution, discard arbitrary query values and fragments.
  for (const [key, value] of new URLSearchParams(location.search)) {
    if (/^utm_(source|medium|campaign|content|term)$/.test(key) &&
        /^[a-z0-9 _.-]{1,80}$/i.test(value) && !/\d{7}/.test(value)) url.searchParams.set(key, value);
  }
  const ref = /^https?:/.test(document.referrer) ? new URL(document.referrer).origin : '';
  tag('consent', 'default', {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
  tag('js', new Date());
  tag('config', id, {
    page_location: url.href, page_referrer: ref, allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(script);

  const find = selector => document.querySelector(selector);
  const text = (scope, selector) => scope.querySelector(selector)?.textContent.trim() || '';
  const amount = str => Number(str.replace(/[^0-9]/g, ''));
  const slug = path => path.match(/^\/products\/([a-z0-9-]+)\/$/)?.[1];
  const detail = slug(location.pathname);
  function item(card) {
    const scope = card || document;
    const item_id = card ? slug(card.dataset.href || '') : detail;
    if (!item_id) return null;
    return {item_id, item_name: text(scope, card ? '.product-name' : '.pd-name'),
      item_variant: text(scope, card ? '.dur-tab.active' : '#pdDur').replace(/^\/\s*/, ''),
      price: amount(text(scope, card ? '.price-amount' : '#pdPrice')), quantity: 1};
  }
  function commerce(event, product) {
    if (product) track(event, {currency:'PKR', value:product.price, items:[product]});
  }
  if (detail) commerce('view_item', item());
  let checkout;
  function whatsapp(source, order) {
    const item_id = source === 'order_form' ? checkout?.item_id : detail;
    const data = {contact_source:source, ...(item_id ? {item_id} : {})};
    track('whatsapp_click', data);
    if (order) track('generate_lead', {...data, lead_source:'WhatsApp'});
  }
  // Listen after the cart's own handlers. Never intercept clicks or read form fields.
  document.addEventListener('click', e => {
    const el = e.target.closest('button,a');
    if (!el || el.disabled || e.defaultPrevented) return;
    const card = el.closest('.product-card');
    if (el.matches('.order-btn,button#pdOrder') && find('#orderModal.open,#modalOverlay.open')) {
      checkout = item(card);
      commerce('begin_checkout', checkout);
    } else if (el.matches('a[href^="https://wa.me/"]')) {
      if (el.id === 'srCartWa') whatsapp('cart', !!find('.sr-cart-item'));
      else if (el.id === 'bsOrder') whatsapp('bundle', !!find('.bundle-card.selected'));
      else if (el.matches('.wiki-btn')) whatsapp('guide', /^Order Now/i.test(el.textContent.trim()));
      else whatsapp(el.matches('.pd-chat') ? 'product_question' : 'support', false);
    }
  });
  // Store code emits these only after a successful cart write or valid order form.
  document.addEventListener('srd:added', e => {
    const button = e.detail;
    commerce('add_to_cart', button ? item(button.closest('.product-card')) :
      {item_id:'bundle', item_name:'Bundle Deal', price:amount(text(document,'#bsTotal')), quantity:1});
  });
  document.addEventListener('srd:contact', () => whatsapp('contact_form', false));
  document.addEventListener('srd:order', () => whatsapp('order_form', true));
})();
