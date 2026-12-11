# Deploy i admini — Aura (Vercel + Convex)

Sajt (Next.js) je na **Vercelu**, a backend (CRM, prijava, lidovi) na **Convexu**. Convex ima dva
deploymenta. Svaki ima svoje funkcije, svoju bazu i svoje env promenljive:

| | Convex deployment | Ko ga koristi |
| --- | --- | --- |
| **dev** | `neighborly-cardinal-504` | `npm run dev` na vašem računaru (`.env.local`, `npx convex dev`) |
| **prod** | `bold-skunk-944` | https://bojanestate.vercel.app (Vercel Production) |

Dashboard: https://dashboard.convex.dev → tim `ckobasti77` → projekat `bojanestate`. Gore levo se bira
dev ili Production.

> Ovako je nastala greška „Prijava trenutno ne radi“ (11.12.2026): sajt je već bio na Vercelu,
> a na prod Convex nisu bile deployovane funkcije (`Could not find public function for
> 'auth:signInWithUsernamePassword'`). Pored toga, prod baza nije imala nijednog admina.
> Zato Convex sada ide na prod automatski, zajedno sa sajtom.

## 1. Deploy na produkciju

### Automatski (podešeno jednom na Vercelu)
Svaki push na `main` pokreće Vercel build. Build prvo deployuje Convex funkcije na prod, pa tek
onda gradi sajt. Tako sajt i backend ne mogu da se raziđu.

Vercel → projekat → **Settings → Build & Development → Build Command** (Override):

```bash
if [ "$VERCEL_ENV" = "production" ]; then npx convex deploy --cmd 'npm run build'; else npm run build; fi
```

- Production: `npx convex deploy` uz `CONVEX_DEPLOY_KEY` deployuje funkcije na `bold-skunk-944`.
  Zatim pokreće `npm run build` sa `NEXT_PUBLIC_CONVEX_URL` i `NEXT_PUBLIC_CONVEX_SITE_URL`
  podešenim na prod.
- Preview (grane, PR-ovi): samo `npm run build`, bez diranja Convexa. Production deploy key se ne sme
  koristiti za preview; Convex CLI to i sam odbija.

### Ručno (rezerva, ako Vercel build ne radi)
Iz foldera projekta, na grani koja je na `main`:

```bash
npx convex deploy
```

Komanda pita za potvrdu jer ide na **prod**. Posle toga uradite Redeploy na Vercelu ako se menjao
i frontend.

### Provera posle deploya

```bash
npx convex function-spec --prod        # spisak funkcija na prod-u (auth.js:signInWithUsernamePassword, …)
npx convex logs --prod --success       # uživo: svaki poziv i svaka greška
npx convex env list --prod             # imena env promenljivih na prod-u
```

## 2. Env promenljive

### Convex prod (`npx convex env set IME vrednost --prod` ili Dashboard → Settings → Environment Variables)
| Ključ | Obavezno | Napomena |
| --- | --- | --- |
| `LEADS_INGEST_SECRET` | da | Najmanje 24 znaka. Mora biti **ista** vrednost kao na Vercelu. Bez nje `/leads/ingest` vraća 401. |

Convex Auth v2 **ne traži** `JWT_PRIVATE_KEY`, `JWKS` ni `SITE_URL`: tokene potpisuje ključ samog
deploymenta (`convex/auth.config.ts` → `convexAuthProvider()`). Za dev važi isto
(`npx convex env set LEADS_INGEST_SECRET … ` bez `--prod`).

### Vercel → Settings → Environment Variables
| Ključ | Environment | Vrednost |
| --- | --- | --- |
| `CONVEX_DEPLOY_KEY` | **samo Production** | Convex Dashboard → Production deployment → Settings → *Generate Production Deploy Key* (dozvola `deployment:deploy`) |
| `LEADS_INGEST_SECRET` | Production (i Preview ako previews šalju forme) | ista kao na Convex prod-u |
| `NEXT_PUBLIC_CONVEX_URL` | Preview / Development | Na Production-u ga postavlja `convex deploy` (`https://bold-skunk-944.eu-west-1.convex.cloud`). Za Preview upišite dev URL ako želite da preview radi sa CRM-om. |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Preview / Development | Isto, sa `.convex.site` (`https://bold-skunk-944.eu-west-1.convex.site` na prod-u) |

Posle izmene env promenljivih na Vercelu uradite Redeploy: `NEXT_PUBLIC_*` se ugrađuju u build.

### Lokalno (`.env.local`, ne ide u git)
`CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL` i `NEXT_PUBLIC_CONVEX_SITE_URL` upisuje `npx convex dev`.
`LEADS_INGEST_SECRET` upisujete sami, sa istom vrednošću kao na dev Convexu.

## 3. Admini

Javne registracije nema. Naloge pravi samo CLI. Bez `--prod` komanda ide na **dev**, a sa `--prod`
na **produkciju**. Svaki deployment ima svoje admine: nalog sa dev-a ne postoji na prod-u.

```bash
# Novi admin. Ispisuje privremenu lozinku samo u vašem terminalu; pošaljite je osobi bezbednim kanalom.
npx convex run admins:create '{"email":"ime@firma.rs","name":"Ime Prezime"}'
npx convex run --prod admins:create '{"email":"ime@firma.rs","name":"Ime Prezime"}'

# Zaboravljena lozinka: nova privremena lozinka (pri prijavi traži promenu)
npx convex run admins:resetPassword '{"email":"ime@firma.rs"}'
npx convex run --prod admins:resetPassword '{"email":"ime@firma.rs"}'

# Ukidanje pristupa (odmah prekida i sve sesije) / vraćanje pristupa
npx convex run admins:setActive '{"email":"ime@firma.rs","active":false}'
npx convex run --prod admins:setActive '{"email":"ime@firma.rs","active":false}'
npx convex run --prod admins:setActive '{"email":"ime@firma.rs","active":true}'

# Promena imena (vidi se uz beleške i kod „Dodeljen“)
npx convex run --prod admins:setName '{"email":"ime@firma.rs","name":"Novo Ime"}'

# Spisak admina
npx convex run admins:list
npx convex run --prod admins:list
```

Prva prijava na `/admin/prijava` sa privremenom lozinkom traži novu lozinku. Kasnije se lozinka
menja na `/admin/nalog`.

## 4. Test lid

Kad proveravate formu na produkciji, u ime i poruku upišite jasno „TEST – obrisati“. CRM nema
brisanje lida. Lid obrišite u Convex Dashboardu: Production → **Data → leads** → red → Delete.
Uz njega obrišite i njegove redove u `activities` i `notes` (polje `leadId`). Drugi način je da ga
u CRM-u označite kao „izgubljen“ sa razlogom „test“.

## 5. Kad prijava ne radi

1. Pogledajte poruku na ekranu:
   - „Pogrešan email ili lozinka.“ znači da nalog ne postoji na **tom** deploymentu ili da je
     lozinka pogrešna. Proverite `npx convex run --prod admins:list`, a po potrebi pokrenite
     `admins:resetPassword`.
   - „Ovaj nalog nema pristup CRM-u.“ znači da je admin deaktiviran. Rešenje je
     `admins:setActive … true`.
   - „Prijava trenutno ne radi.“ znači grešku na serveru. Nastavite na korak 2.
2. U pregledaču otvorite konzolu (F12). Tamo je stvarni uzrok, kao red `[prijava] sign-in failed: …`.
3. Vercel → Deployments → Production → **Logs**: tražite `[auth/signin]`.
4. `npx convex logs --prod` dok ponovo pokušate prijavu. Najčešći uzroci:
   - `Could not find public function` znači da Convex nije deployovan na prod (odeljak 1);
   - `users.onSignIn: refused` znači da admin ne postoji ili je deaktiviran (odeljak 3).
