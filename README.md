# SSP Nederland – teaser-site

Landingspagina die geïnteresseerden een zakelijk account laat aanvragen bij SSP Hats, met Peter Groen (agent 82) als handelsagent.

- `public/index.html` – de site (stijl en script inline)
- `public/privacy.html` – privacyverklaring
- `netlify/functions/register.mjs` – zet aanmeldingen door naar ssphats.net/customer/register_trade/?agent=1
- `scripts/fetch-images.mjs` – downloadt bij elke build de SSP-foto's naar `public/img`
- Netlify Forms-formulier `aanmelding` – back-up van elke aanmelding (zonder wachtwoord) + e-mailmelding

## Netlify instellen
1. Add new site → Import from GitHub → kies deze repo. Build-instellingen komen uit `netlify.toml`.
2. Site configuration → Forms → Form notifications → Add notification → Email: back-upadres.
3. Domain management → Add a domain → volg de DNS-instructies.

Form detection moet aan staan in Netlify (Forms); na het aanzetten opnieuw deployen.
