# Aura CRM (/admin) — rad sa adminima i podešavanje

Privatni CRM za prodajni tim: `/admin` (noindex, `robots.txt` ga isključuje). Backend je Convex (`convex/`), a prijava ide preko Convex Auth v2 (email kao korisničko ime + lozinka).

**Deploy na produkciju, env promenljive i admini na dev-u i prod-u: [DEPLOY.md](./DEPLOY.md).**

## Admini (samo preko CLI-ja, nema javne registracije)
Dodaj `--prod` za produkcioni deployment.

```bash
# Novi admin. Komanda ispisuje privremenu lozinku; pošalji je osobi bezbednim kanalom.
npx convex run admins:create '{"email":"ime@firma.rs","name":"Ime Prezime"}'

# Zaboravljena lozinka: nova privremena lozinka
npx convex run admins:resetPassword '{"email":"ime@firma.rs"}'

# Ukidanje pristupa (odmah prekida i sve sesije) / vraćanje pristupa
npx convex run admins:setActive '{"email":"ime@firma.rs","active":false}'

# Promena imena (prikazuje se uz beleške i kod polja "Dodeljen")
npx convex run admins:setName '{"email":"ime@firma.rs","name":"Novo Ime"}'

# Spisak admina
npx convex run admins:list
```

Pri prvoj prijavi na `/admin/prijava` CRM traži novu lozinku. Lozinka se kasnije menja na `/admin/nalog`.

## Lidovi sa sajta
`ContactForm` i `EnquireModal` šalju na `POST /api/contact` (Next.js). Ruta prosleđuje podatke Convex HTTP akciji `POST /leads/ingest` uz tajni ključ i IP adresu klijenta.

Convex na ulazu:
- proverava sva polja;
- odbacuje honeypot (`website`);
- primenjuje rate limit: 5 / 10 min po IP adresi, 3 / h po kontaktu i 300 / h globalno;
- spaja duplikate: isti email ili telefon dodaje novu prijavu u istoriju postojećeg lida.

Potrebna env promenljiva, ista vrednost na oba mesta:

| Gde | Ključ |
| --- | --- |
| Next.js (`.env.local`, Vercel → Environment Variables) | `LEADS_INGEST_SECRET` |
| Convex (`npx convex env set LEADS_INGEST_SECRET …`, uz `--prod` za produkciju) | `LEADS_INGEST_SECRET` |

Next.js mora imati i `NEXT_PUBLIC_CONVEX_URL` i `NEXT_PUBLIC_CONVEX_SITE_URL`.

Rate limit po IP adresi koristi prvi `x-forwarded-for` zapis. Vercel ga postavlja sam. Ako se aplikacija hostuje iza drugog proxy-ja, proxy mora da prepisuje ovaj header.

## Izvori (za buduće integracije)
`convex/lib/constants.ts` → `vLeadSource` / `LEAD_SOURCES`. Nov kanal (instagram, facebook, tiktok, portal) dobija nov literal i labelu u `src/lib/admin/labels.ts`. Postojeći podaci ostaju validni.

UI ugovor za ekrane: [UI-CONTRACT.md](./UI-CONTRACT.md).
