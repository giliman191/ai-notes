# AI Notes — Proiect Cloud Computing

**Realizat de:** Verman George Bogdan
**Grupa:** SIMPRE, An 2 (Recuperare materie) — ASE București, 2026

🔗 **Repository GitHub:** [https://github.com/giliman191/ai-notes](https://github.com/giliman191/ai-notes)
🌐 **Aplicație live:** [https://ai-notes-swart.vercel.app](https://ai-notes-swart.vercel.app)
📺 **Video prezentare YouTube:** [https://youtu.be/HaQ1RHrlie0](https://youtu.be/HaQ1RHrlie0)

---

## 1. Introducere

În era digitală, asistenții AI au devenit instrumente folosite zilnic pentru a obține rapid explicații, definiții și exemple. Problema este că majoritatea interfețelor publice de chat nu oferă o modalitate simplă de a păstra și regăsi mai târziu răspunsurile valoroase — informația se pierde în firul lung al conversației.

**AI Notes** este o aplicație web care rezolvă această problemă: utilizatorul autentificat trimite o întrebare către un model AI, primește răspunsul și acesta este salvat automat într-un istoric personal, ordonat cronologic și ușor de consultat. Aplicația folosește **două servicii cloud distincte** prin REST API: **Supabase** (autentificare + bază de date PostgreSQL) și **Google Gemini** (generare AI), fiind publicată pe **Vercel**.

**Stack:** Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · Supabase · Google Gemini (`gemini-2.5-flash`).

## 2. Descriere problemă

Pentru un student sau profesionist care folosește AI-ul ca bibliotecă personală de explicații (concepte, fragmente de cod, definiții), pierderea contextului dintre sesiuni reprezintă o frustrare reală. Aplicația oferă:

- cont personal cu autentificare email + parolă;
- un singur ecran principal (dashboard) cu input pentru întrebări și istoric vizibil;
- salvare automată a perechii **întrebare → răspuns** la fiecare interacțiune;
- ștergere individuală a notițelor;
- izolare completă între utilizatori la nivel de bază de date prin **Row Level Security (RLS)** — fiecare utilizator vede doar propriile notițe.

## 3. Descriere API

Aplicația folosește două servicii cloud apelate prin REST. Vercel este doar platforma de hosting și nu se numără ca serviciu cloud propriu-zis.

### 3.1. Supabase (Backend-as-a-Service)

Supabase expune două sub-API-uri REST:

- **GoTrue Auth** (`/auth/v1`) — pentru înregistrare, login, refresh sesiune, logout. Autentificarea se face cu cheia publică `apikey` (anon key), iar după login se primesc un access token JWT și un refresh token, salvate în cookie-uri HTTP-only prin biblioteca `@supabase/ssr`.
- **PostgREST** (`/rest/v1`) — pentru operații CRUD pe tabela `notes`. Pe request-urile autentificate se trimite `Authorization: Bearer <jwt>`, iar accesul real la rânduri este controlat prin policies RLS (`auth.uid() = user_id`).

### 3.2. Google Gemini API

Oferă acces la modele generative prin `https://generativelanguage.googleapis.com/v1beta`. Modelul folosit este `gemini-2.5-flash`, iar autentificarea se face prin cheie API trimisă ca query param (`?key=...`). Cheia este **secretă** și folosită exclusiv pe server, în route handler-ul `/api/ask`. La erori tranzitorii (5xx, model overloaded), request-ul este re-încercat automat de până la 3 ori cu exponential backoff.

## 4. Flux de date

### Metode HTTP utilizate

| Metodă | Endpoint | Scop |
|---|---|---|
| `POST` | `/auth/v1/signup` · `/auth/v1/token?grant_type=password` | Înregistrare / Login |
| `POST` | `/auth/v1/token?grant_type=refresh_token` | Refresh sesiune (din middleware) |
| `POST` | `/auth/v1/logout` | Logout |
| `GET` | `/rest/v1/notes?select=...&order=created_at.desc` | Listare notițe utilizator curent |
| `POST` | `/rest/v1/notes` | Inserare notiță nouă |
| `DELETE` | `/rest/v1/notes?id=eq.<uuid>` | Ștergere notiță |
| `POST` | `/v1beta/models/gemini-2.5-flash:generateContent?key=...` | Generare răspuns AI |

### Exemplu de request / response — flux complet întrebare AI

**1. Browser → aplicație:** `POST /api/ask`

```json
{ "prompt": "Ce este Row Level Security în Postgres?" }
```

**2. Server → Gemini:** `POST /v1beta/models/gemini-2.5-flash:generateContent?key=...`

```json
{
  "contents": [
    { "parts": [{ "text": "Ce este Row Level Security în Postgres?" }] }
  ]
}
```

**3. Gemini răspunde** cu textul generat în `candidates[0].content.parts[0].text`.

**4. Server → Supabase:** `POST /rest/v1/notes` cu `Authorization: Bearer <jwt>` salvează `{ user_id, prompt, response }` în baza de date.

**5. Răspuns final către browser (200 OK):**

```json
{
  "id": "9e4c...",
  "prompt": "Ce este Row Level Security în Postgres?",
  "response": "Row Level Security (RLS) este o funcționalitate Postgres...",
  "created_at": "2026-05-07T11:23:45Z"
}
```

### Descriere flux

Fluxul de date are trei pași principali.

**La autentificare**, browser-ul trimite credențialele direct la Supabase Auth, primește un JWT și un refresh token, iar acestea sunt salvate în cookie-uri HTTP-only. Un middleware Next.js le reîmprospătează automat la fiecare request, păstrând sesiunea activă.

**Când utilizatorul pune o întrebare**, browser-ul trimite prompt-ul către `/api/ask` pe server. Serverul face apoi două apeluri în lanț: întâi la **Google Gemini** (cu cheia API secretă, disponibilă doar pe server) pentru a genera răspunsul, apoi la **Supabase** pentru a salva perechea întrebare-răspuns în tabela `notes`. La final, răspunsul ajunge înapoi în browser și se afișează în istoric.

**La citire și ștergere**, request-urile către Supabase poartă JWT-ul utilizatorului ca Bearer token. Filtrarea pe utilizator nu se face în cod, ci la nivel de bază de date prin **Row Level Security**: PostgreSQL aplică automat condiția `auth.uid() = user_id`, deci fiecare utilizator vede și poate șterge doar propriile notițe.

Pe scurt: **clientul nu vorbește niciodată direct cu Gemini** (cheia ar fi expusă), iar **securitatea datelor între utilizatori e garantată de RLS**, nu de codul aplicației.

### Autentificare și autorizare — sumar

| Serviciu | Mecanism | Cheie | Locație |
|---|---|---|---|
| Supabase | `apikey` (anon, public) + JWT user în cookie HTTP-only | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + Server (acces filtrat de RLS) |
| Google Gemini | API key în query param | `GEMINI_API_KEY` | DOAR pe server — niciodată expusă în browser |

## 5. Capturi ecran aplicație

Capturile sunt în folderul [`screenshots/`](./screenshots/) din repo.

![Login](./screenshots/01-login.png)
*Fig. 1 — Ecran de login cu accent indigo și layout split hero/form.*

![Register](./screenshots/02-register.png)
*Fig. 2 — Ecran de înregistrare cu indicator de putere a parolei.*

![Dashboard gol](./screenshots/03-dashboard-empty.png)
*Fig. 3 — Dashboard imediat după primul login: input prompt + sugestii rapide.*

![Dashboard cu notițe](./screenshots/04-dashboard-with-notes.png)
*Fig. 4 — Dashboard cu istoric. Fiecare notiță afișează prompt-ul și răspunsul AI separat.*

![Profil](./screenshots/05-profile.png)
*Fig. 5 — Pagina de profil cu statistici cont și schimbare parolă.*

## 6. Referințe

- [Next.js 14 — Documentation](https://nextjs.org/docs)
- [Supabase — Documentation](https://supabase.com/docs)
- [Supabase Auth — Server-Side Rendering with Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs)
- [PostgREST — API Reference](https://postgrest.org/en/stable/references/api.html)
- [Row Level Security — PostgreSQL Documentation](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [Google Gemini API — REST Reference](https://ai.google.dev/api/rest)
- [Vercel — Deploy a Next.js Site](https://vercel.com/docs/frameworks/nextjs)
- [Tailwind CSS — Documentation](https://tailwindcss.com/docs)
