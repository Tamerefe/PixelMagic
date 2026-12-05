/**
 * Sensitive pages: banking, payment and checkout, government services — and,
 * optionally, sign-in pages. PixelMagic never runs on them, so nothing festive
 * moves around while someone types a card number or confirms a transfer.
 *
 * Everything here is decided locally from the page's address and the presence
 * of certain form fields; nothing is read from the fields or sent anywhere.
 */

export type SensitiveReason = 'bank' | 'payment' | 'government' | 'card-fields' | 'login';

/** Well-known banking, payment and government sites (a domain also covers its subdomains). */
const DOMAINS: Record<string, SensitiveReason> = {
  // Banks in Türkiye
  'ziraatbank.com.tr': 'bank', 'isbank.com.tr': 'bank', 'garantibbva.com.tr': 'bank', 'akbank.com': 'bank',
  'yapikredi.com.tr': 'bank', 'halkbank.com.tr': 'bank', 'vakifbank.com.tr': 'bank', 'qnb.com.tr': 'bank',
  'denizbank.com': 'bank', 'teb.com.tr': 'bank', 'enpara.com': 'bank', 'ing.com.tr': 'bank',
  'kuveytturk.com.tr': 'bank', 'albaraka.com.tr': 'bank', 'sekerbank.com.tr': 'bank', 'fibabanka.com.tr': 'bank',
  'odeabank.com.tr': 'bank', 'burgan.com.tr': 'bank', 'anadolubank.com.tr': 'bank', 'alternatifbank.com.tr': 'bank',
  'icbc.com.tr': 'bank', 'hsbc.com.tr': 'bank', 'vakifkatilim.com.tr': 'bank', 'ziraatkatilim.com.tr': 'bank',
  'emlakkatilim.com.tr': 'bank', 'turkiyefinans.com.tr': 'bank', 'getirfinans.com': 'bank', 'colendi.com': 'bank',
  // Banks elsewhere
  'chase.com': 'bank', 'bankofamerica.com': 'bank', 'wellsfargo.com': 'bank', 'citi.com': 'bank', 'hsbc.com': 'bank',
  'hsbc.co.uk': 'bank', 'barclays.co.uk': 'bank', 'lloydsbank.com': 'bank', 'natwest.com': 'bank', 'santander.com': 'bank',
  'ing.com': 'bank', 'ing.de': 'bank', 'deutsche-bank.de': 'bank', 'commerzbank.de': 'bank', 'n26.com': 'bank',
  'revolut.com': 'bank', 'monzo.com': 'bank', 'wise.com': 'bank', 'bnpparibas': 'bank', 'credit-agricole.fr': 'bank',
  // Payments, wallets and checkout providers
  'paypal.com': 'payment', 'stripe.com': 'payment', 'iyzico.com': 'payment', 'iyzipay.com': 'payment', 'paytr.com': 'payment',
  'papara.com': 'payment', 'param.com.tr': 'payment', 'ininal.com': 'payment', 'tosla.com': 'payment', 'sipay.com.tr': 'payment',
  'moka.com': 'payment', 'craftgate.io': 'payment', 'payu.com': 'payment', 'payu.com.tr': 'payment', 'klarna.com': 'payment',
  'adyen.com': 'payment', 'checkout.com': 'payment', 'braintreegateway.com': 'payment', 'squareup.com': 'payment',
  'pay.google.com': 'payment', 'payments.google.com': 'payment', 'coinbase.com': 'payment', 'binance.com': 'payment',
  'binance.tr': 'payment', 'btcturk.com': 'payment', 'paribu.com': 'payment', 'bitlo.com': 'payment',
  // Government services
  'turkiye.gov.tr': 'government', 'gib.gov.tr': 'government', 'sgk.gov.tr': 'government', 'enabiz.gov.tr': 'government',
  'mhrs.gov.tr': 'government', 'uyap.gov.tr': 'government', 'gov.uk': 'government', 'irs.gov': 'government',
};

/** Subdomains that announce a secure or payment flow: secure.x.com, odeme.x.com, checkout.shop.com… */
const HOST_HINT = /(^|\.)(secure|3dsecure|3ds|acs|odeme|payment|payments|pay|checkout|bireysel|internetbankaciligi|internetsubesi|onlinebanking|netbanking|ebanking)[.-]/i;
/** Hostnames that are clearly banks: "...bank.", "...banka.", "bank-..." */
const BANK_HOST = /(^|\.|-)[a-z0-9]*bank(a|asi|ing)?(\.|-)/i;
/** Paths for checkout and payment steps. */
/** Whole path segments only, so a forum topic called "odeme--123" isn't mistaken for a payment step. */
const PATH_HINT = /\/(checkout|payment|payments|pay|odeme|ödeme|3d-?secure|3ds|billing|secure-checkout|kart-bilgileri|odeme-yap)(\/|$|[?#.])/i;

/** Card, CVV and one-time-code fields, and embedded payment frames. */
const CARD_FIELDS = [
  'input[autocomplete^="cc-"]',
  'input[autocomplete="one-time-code"]',
  'input[name*="cardnumber" i]', 'input[name*="card_number" i]', 'input[name*="card-number" i]', 'input[name*="ccnumber" i]',
  'input[name*="cvv" i]', 'input[name*="cvc" i]', 'input[id*="cvv" i]', 'input[id*="cvc" i]', 'input[name*="kartno" i]',
  'iframe[src*="stripe.com"]', 'iframe[src*="paypal.com"]', 'iframe[src*="iyzipay"]', 'iframe[src*="iyzico"]',
  'iframe[src*="paytr.com"]', 'iframe[src*="adyen"]', 'iframe[src*="braintree"]', 'iframe[src*="3dsecure"]', 'iframe[src*="checkout.com"]',
].join(',');

function hostOf(url: string) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Decides from the address alone (also used by the popup, which can't see the page). */
export function sensitiveUrl(url: string | undefined): SensitiveReason | null {
  if (!url || !/^https?:/i.test(url)) return null;
  const host = hostOf(url);
  if (!host) return null;
  for (const [domain, reason] of Object.entries(DOMAINS)) {
    if (domain.includes('.') ? host === domain || host.endsWith(`.${domain}`) : host.includes(domain)) return reason;
  }
  if (BANK_HOST.test(`${host}.`)) return 'bank';
  if (HOST_HINT.test(`${host}.`)) return 'payment';
  try {
    if (PATH_HINT.test(new URL(url).pathname)) return 'payment';
  } catch {
    /* ignore */
  }
  return null;
}

/** Decides from the page's fields (content script only). Only the presence of fields is checked, never their values. */
export function sensitivePage(doc: Document, includeLogins: boolean): SensitiveReason | null {
  return sensitiveIn(doc, includeLogins);
}

/** Same check for a part of the page — e.g. a form that was just added. */
export function sensitiveIn(root: Document | Element, includeLogins: boolean): SensitiveReason | null {
  const self = root instanceof Element ? root : null;
  if (self?.matches(CARD_FIELDS) || root.querySelector(CARD_FIELDS)) return 'card-fields';
  if (includeLogins && (self?.matches('input[type="password"]') || root.querySelector('input[type="password"]'))) return 'login';
  return null;
}
