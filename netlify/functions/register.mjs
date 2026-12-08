// Zet een aanmelding van de teaser-site door naar het trade-registratieformulier van SSP Hats,
// met Peter Groen (agent_id 82) als handelsagent. Het wachtwoord wordt alleen doorgegeven, nooit opgeslagen of gelogd.

const SSP_URL = 'https://www.ssphats.net/customer/register_trade/?agent=1';
const AGENT_ID = process.env.SSP_AGENT_ID || '82';
const AGENT_NAME = process.env.SSP_AGENT_NAME || 'Peter Groen';

const REQUIRED = ['company', 'first_name', 'last_name', 'email', 'phone', 'address1', 'postcode', 'city', 'province', 'password'];
const PROVINCES = ['Drenthe','Flevoland','Friesland','Gelderland','Groningen','Limburg','Noord-Brabant','Noord-Holland','Overijssel','Utrecht','Zeeland','Zuid-Holland'];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const clean = v => String(v ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 200);

export default async (req) => {
  if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  let d;
  try { d = await req.json(); } catch { return json({ ok: false, error: 'Ongeldige aanvraag.' }, 400); }

  if (d.website) return json({ ok: true }); // honeypot: stil negeren

  for (const k of REQUIRED) if (!clean(d[k])) return json({ ok: false, fieldErrors: true, error: 'Vul alle verplichte velden in.' }, 400);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean(d.email))) return json({ ok: false, fieldErrors: true, error: 'Vul een geldig e-mailadres in.' }, 400);
  if (String(d.password).length < 8) return json({ ok: false, fieldErrors: true, error: 'Kies een wachtwoord van minimaal 8 tekens.' }, 400);
  if (d.password !== d.password_confirm) return json({ ok: false, fieldErrors: true, error: 'De wachtwoorden komen niet overeen.' }, 400);
  if (!PROVINCES.includes(d.province)) return json({ ok: false, fieldErrors: true, error: 'Kies een provincie.' }, 400);

  const email = clean(d.email).toLowerCase();
  const f = new FormData();
  f.append('country', 'Netherlands');
  f.append('first_name', clean(d.first_name));
  f.append('last_name', clean(d.last_name));
  f.append('email', email);
  f.append('email_confirm', email);
  f.append('address_company', clean(d.company));
  f.append('company_registration_number', clean(d.kvk));
  f.append('company_vat_number', clean(d.vat));
  f.append('address_telephone', clean(d.phone));
  f.append('address_fax', '');
  if (d.mailing_list) f.append('mailing_list', '1');
  f.append('address1', clean(d.address1));
  f.append('address2', '');
  f.append('city', clean(d.city));
  f.append('county', d.province);
  f.append('postcode', clean(d.postcode).toUpperCase());
  f.append('password', String(d.password));
  f.append('password_confirm', String(d.password));
  f.append('find_us', 'sales agent');
  f.append('find_us_2', '');
  f.append('find_us_text', AGENT_NAME);
  f.append('agent_id', AGENT_ID);
  f.append('submit', 'Apply');

  let res, body = '';
  try {
    // eerst een sessiecookie ophalen, zoals een browser dat zou doen
    const pre = await fetch(SSP_URL, { headers: { 'User-Agent': 'Mozilla/5.0 (SSP NL teaser-site)' } });
    const cookie = (pre.headers.getSetCookie?.() || []).map(c => c.split(';')[0]).join('; ');

    res = await fetch(SSP_URL, {
      method: 'POST',
      body: f,
      redirect: 'manual',
      headers: {
        'User-Agent': 'Mozilla/5.0 (SSP NL teaser-site)',
        'Referer': SSP_URL,
        'Origin': 'https://www.ssphats.net',
        ...(cookie ? { Cookie: cookie } : {})
      }
    });
    body = res.status < 300 ? await res.text() : '';
  } catch (e) {
    console.error('SSP onbereikbaar:', e.message);
    return json({ ok: false, error: 'SSP Hats was niet bereikbaar' }, 502);
  }

  const loc = res.headers.get('location') || '';
  console.log('SSP antwoord', res.status, loc);

  // Geslaagd = redirect weg van het formulier, of pagina met "Account Successfully Created" / "Trade Success" (getest 7-12-2026)
  if (res.status >= 300 && res.status < 400 && !/register_trade/i.test(loc)) return json({ ok: true });

  const text = body.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (/account successfully created|trade success/i.test(text)) return json({ ok: true });

  if (/(e-?mail).{0,60}(already|in use|exists|registered)/i.test(text)) {
    return json({ ok: false, fieldErrors: true, error: 'Dit e-mailadres is al geregistreerd bij SSP Hats. Log in op ssphats.net of gebruik "wachtwoord vergeten".' });
  }

  // Overige foutmeldingen van SSP proberen mee te geven aan Peter (back-up mail)
  const errs = (body.match(/class="[^"]*(error|alert|warning)[^"]*"[^>]*>([\s\S]{0,300}?)</gi) || [])
    .map(s => s.replace(/<[^>]+>|class="[^"]*"[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 3);
  console.error('SSP registratie onbekend resultaat', res.status, errs.join(' | '));
  return json({ ok: false, error: `onbekend antwoord van SSP (HTTP ${res.status}) ${errs.join(' | ')}`.trim() });
};

export const config = { path: '/api/register' };
