# AI Notes — Proiect Cloud Computing

**VERMAN GEORGE BOGDAN** — Grupa **RECUPERARE MATERIE (AN 2)** — SIMPRE 2026

🔗 **Link publicare (live):** [https://ai-notes-swart.vercel.app](https://ai-notes-swart.vercel.app)
📺 **Link video prezentare (YouTube nelistat):** [https://youtu.be/...](https://)
💻 **Repository GitHub:** [https://github.com/giliman191/ai-notes](https://github.com/giliman191/ai-notes)

---

## 1. Introducere

**AI Notes** este o aplicație web care permite utilizatorilor autentificați să trimită întrebări către modelul AI **Google Gemini** și să-și salveze automat istoricul conversațiilor într-o bază de date personală. Fiecare utilizator vede doar propriile notițe, iar sesiunea se păstrează între refresh-uri prin cookie-uri HTTP-only.

Aplicația demonstrează:

- utilizarea a **două servicii cloud** distincte, accesate prin **REST API**;
- **autentificare cu persistență** (cookie sesiune refresh-uit automat la fiecare request);
- **deploy live** pe o platformă cloud (Vercel);
- cod sursă publicat pe **GitHub**.

## 2. Descriere problemă

Conversațiile cu un asistent AI sunt utile, dar majoritatea interfețelor publice (chat-uri AI generale) **nu păstrează istoricul** între sesiuni decât pentru cont propriu, cu setări care diferă, sau forțează utilizatorul să caute în firul lung de conversație. Pentru un student / profesionist care folosește AI-ul ca **bibliotecă personală de explicații** (cod, concepte, definiții), pierderea contextului este o frustrare reală.

**AI Notes** rezolvă această problemă oferind:

1. un cont personal cu autentificare email/parolă;
2. un input simplu pentru întrebări și un răspuns concret de la un model AI rapid (`gemini-2.5-flash`);
3. salvare automată a perechii **întrebare → răspuns** într-o bază de date privată;
4. un istoric ordonat cronologic, cu opțiunea de ștergere a notițelor.

Întreaga interacțiune se face printr-un singur ecran (dashboard), iar securitatea datelor între utilizatori este garantată la nivel de bază de date prin **Row Level Security (RLS)**.

## 3. Descriere API

Aplicația folosește **două servicii cloud** apelate prin REST API. Vercel — platforma de hosting — **nu se numără** ca serviciu cloud, ci doar ca platformă de publicare.

### 3.1. Supabase (Backend-as-a-Service)

[Supabase](https://supabase.com) oferă două API-uri REST pe care aplicația le folosește:

| Sub-API | Bază URL | Scop |
|---|---|---|
| **GoTrue Auth** | `https://<project>.supabase.co/auth/v1` | Înregistrare, login, refresh sesiune, logout |
| **PostgREST** | `https://<project>.supabase.co/rest/v1` | CRUD pe tabela `notes` din Postgres |

**Autentificare la API:**

- Toate request-urile poartă header-ul `apikey: <anon_key>` (cheia publică a proiectului — sigură pentru frontend, deoarece accesul real e controlat prin RLS).
- După login, Supabase emite un **access token JWT** (semnat cu cheia secretă a proiectului) + un **refresh token**. Tokenii sunt stocați în **cookie-uri HTTP-only** prin biblioteca `@supabase/ssr` (vezi `lib/supabase/middleware.ts`). Pe request-urile autenticate, JWT-ul este trimis ca `Authorization: Bearer <token>`.
- **Row Level Security**: tabela `notes` are policies care permit `SELECT/INSERT/DELETE` doar dacă `auth.uid() = user_id`. Astfel, chiar dacă cheia anon e publică, niciun user nu poate vedea sau șterge notițele altui user.

### 3.2. Google Gemini API

[Google Gemini](https://ai.google.dev) oferă acces la modele generative prin REST.

| Detaliu | Valoare |
|---|---|
| Bază URL | `https://generativelanguage.googleapis.com/v1beta` |
| Model folosit | `gemini-2.5-flash` |
| Autentificare | Cheie API (query param `?key=<GEMINI_API_KEY>`) |

**Securitate:** cheia Gemini este **secretă** și e folosită **exclusiv pe server** (în route handler-ul `/api/ask`). Nu este expusă niciodată în browser. La erori tranzitorii (HTTP 5xx / model overloaded) request-ul este re-încercat automat de până la 3 ori cu exponential backoff (1.5s → 3s → 4.5s).

## 4. Flux de date

### 4.1. Schemă generală

```
                ┌──────────────────┐
                │     Browser      │
                │  (React client)  │
                └────────┬─────────┘
                         │ cookie sesiune (HTTP-only)
                         ▼
                ┌──────────────────┐
                │   Next.js API    │
                │    (Vercel)      │
                └──┬────────────┬──┘
                   │            │
         JWT user  │            │ key API (server-side)
                   ▼            ▼
           ┌────────────┐  ┌──────────────┐
           │  Supabase  │  │ Google Gemini│
           │ Auth+REST  │  │   REST API   │
           └────────────┘  └──────────────┘
```

### 4.2. Metodele HTTP utilizate

#### Supabase Auth (`/auth/v1`)

| Metodă | Endpoint | Apelat din | Scop |
|---|---|---|---|
| `POST` | `/auth/v1/signup` | Browser | Înregistrare email + parolă |
| `POST` | `/auth/v1/token?grant_type=password` | Browser | Login |
| `POST` | `/auth/v1/logout` | `/auth/signout` route | Logout (revocă tokenii) |
| `POST` | `/auth/v1/token?grant_type=refresh_token` | Middleware Next.js | Refresh sesiune la fiecare request |
| `GET` | `/auth/v1/user` | Server components | Verifică sesiunea curentă |

#### Supabase PostgREST (`/rest/v1`)

| Metodă | Endpoint | Apelat din | Scop |
|---|---|---|---|
| `GET` | `/rest/v1/notes?select=id,prompt,response,created_at&order=created_at.desc` | `/dashboard` (server) | Listează notițele user-ului curent |
| `POST` | `/rest/v1/notes` | `/api/ask` (server) | Inserează o notiță nouă |
| `DELETE` | `/rest/v1/notes?id=eq.<uuid>` | `/api/notes/[id]` (server) | Șterge o notiță |

#### Google Gemini

| Metodă | Endpoint | Apelat din | Scop |
|---|---|---|---|
| `POST` | `/v1beta/models/gemini-2.5-flash:generateContent?key=…` | `/api/ask` (server) | Generează răspuns AI pentru un prompt |

### 4.3. Exemple de request / response

#### A. Login (Supabase Auth)

**Request** (din browser, prin SDK-ul `@supabase/ssr`):

```http
POST /auth/v1/token?grant_type=password HTTP/1.1
Host: <project>.supabase.co
apikey: <NEXT_PUBLIC_SUPABASE_ANON_KEY>
Content-Type: application/json

{
  "email": "test@exemplu.ro",
  "password": "Parola123"
}
```

**Response (200 OK):**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 3600,
  "refresh_token": "kf3...xK",
  "user": {
    "id": "f8a1...",
    "email": "test@exemplu.ro",
    "created_at": "2026-05-07T10:00:00Z"
  }
}
```

`access_token` și `refresh_token` sunt salvate de `@supabase/ssr` în cookie-uri HTTP-only, asigurând persistența sesiunii la refresh.

#### B. Trimitere prompt → AI (flux complet)

**B.1. Cererea către aplicația proprie** (browser → Next.js):

```http
POST /api/ask HTTP/1.1
Host: ai-notes.vercel.app
Cookie: sb-<ref>-auth-token=...
Content-Type: application/json

{
  "prompt": "Explică-mi pe scurt ce este Row Level Security în Postgres."
}
```

**B.2. Server-ul apelează Gemini:**

```http
POST /v1beta/models/gemini-2.5-flash:generateContent?key=<GEMINI_API_KEY> HTTP/1.1
Host: generativelanguage.googleapis.com
Content-Type: application/json

{
  "contents": [{
    "parts": [{
      "text": "Explică-mi pe scurt ce este Row Level Security în Postgres."
    }]
  }]
}
```

**B.3. Răspuns Gemini (200 OK):**

```json
{
  "candidates": [{
    "content": {
      "parts": [{
        "text": "Row Level Security (RLS) este o funcționalitate Postgres care permite definirea unor reguli (policies) la nivel de rând. Fiecare query e filtrat automat..."
      }]
    },
    "finishReason": "STOP"
  }],
  "usageMetadata": { "promptTokenCount": 14, "candidatesTokenCount": 78 }
}
```

**B.4. Server-ul salvează rezultatul în Supabase:**

```http
POST /rest/v1/notes HTTP/1.1
Host: <project>.supabase.co
apikey: <SUPABASE_ANON_KEY>
Authorization: Bearer <user_jwt>
Content-Type: application/json
Prefer: return=representation

{
  "user_id": "f8a1...",
  "prompt": "Explică-mi pe scurt...",
  "response": "Row Level Security (RLS)..."
}
```

**B.5. Răspuns final către browser (200 OK):**

```json
{
  "id": "9e4c...",
  "prompt": "Explică-mi pe scurt...",
  "response": "Row Level Security (RLS)...",
  "created_at": "2026-05-07T11:23:45.012Z"
}
```

#### C. Listare notițe (server component)

```http
GET /rest/v1/notes?select=id,prompt,response,created_at&order=created_at.desc HTTP/1.1
Host: <project>.supabase.co
apikey: <SUPABASE_ANON_KEY>
Authorization: Bearer <user_jwt>
```

**Response (200 OK):**

```json
[
  { "id": "9e4c...", "prompt": "...", "response": "...", "created_at": "2026-05-07T11:23:45Z" },
  { "id": "1b22...", "prompt": "...", "response": "...", "created_at": "2026-05-06T09:15:10Z" }
]
```

Datorită RLS, răspunsul conține **doar** notițele user-ului autentificat — chiar dacă request-ul nu specifică explicit `user_id`.

#### D. Ștergere notiță

```http
DELETE /rest/v1/notes?id=eq.9e4c... HTTP/1.1
Host: <project>.supabase.co
apikey: <SUPABASE_ANON_KEY>
Authorization: Bearer <user_jwt>
```

**Response:** `204 No Content`. RLS împiedică ștergerea unei notițe care nu aparține user-ului curent.

### 4.4. Autentificare și autorizare — sumar

| Serviciu | Mecanism | Locul cheii | Notă |
|---|---|---|---|
| Supabase (frontend) | `apikey` (anon, public) + JWT user în cookie HTTP-only | `NEXT_PUBLIC_SUPABASE_ANON_KEY` (poate fi în client) | Acces real controlat de RLS |
| Supabase (server) | Același anon key + JWT extras din cookie sesiune | Server-side | RLS aplică `auth.uid() = user_id` |
| Google Gemini | Cheie API în query param `?key=…` | `GEMINI_API_KEY` (DOAR server) | Niciodată expusă în browser |

## 5. Capturi ecran aplicație

> Capturile sunt în folderul `screenshots/`.

![Pagina de login](./screenshots/01-login.png)
*Fig. 1 — Ecranul de conectare (mod „Login"), cu accent indigo și layout split hero/form pe desktop.*

![Pagina de înregistrare](./screenshots/02-register.png)
*Fig. 2 — Ecranul de înregistrare (mod „Cont nou"), cu accent emerald, indicator de putere a parolei și confirm password.*

![Dashboard gol](./screenshots/03-dashboard-empty.png)
*Fig. 3 — Dashboard imediat după primul login: prompt input + sugestii rapide + empty state.*

![Dashboard cu notițe](./screenshots/04-dashboard-with-notes.png)
*Fig. 4 — Dashboard cu istoric. Fiecare notiță are zone separate vizual: prompt-ul user-ului (sus) și răspunsul AI (jos, pe fundal indigo).*

![Generare răspuns AI](./screenshots/05-ai-response.png)
*Fig. 5 — Loading state în timp ce Gemini generează răspunsul (buton dezactivat + spinner).*

![Pagina de profil](./screenshots/06-profile.png)
*Fig. 6 — Pagina de profil: banner gradient cu inițiale, statistici cont, formular de schimbare parolă cu verificarea parolei curente.*

## 6. Referințe

### Documentație tehnică

- [Next.js 14 Documentation](https://nextjs.org/docs) — App Router, Server Components, API Routes, Middleware
- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Auth — Server-Side Rendering with Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs) — pattern oficial folosit pentru autentificare cu cookie HTTP-only
- [PostgREST API Reference](https://postgrest.org/en/stable/references/api.html) — sintaxa folosită de Supabase pentru REST CRUD
- [Row Level Security în PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [Google Gemini API — REST Reference](https://ai.google.dev/api/rest)
- [`@google/generative-ai` SDK](https://github.com/google-gemini/generative-ai-js)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

### Deploy

- [Vercel — Deploy a Next.js Site](https://vercel.com/docs/frameworks/nextjs)
- [Vercel Environment Variables](https://vercel.com/docs/projects/environment-variables)

### Standarde / specificații

- [RFC 6750 — OAuth 2.0 Bearer Token Usage](https://datatracker.ietf.org/doc/html/rfc6750)
- [JSON Web Token (RFC 7519)](https://datatracker.ietf.org/doc/html/rfc7519)

---

## Anexă — Configurare locală

```bash
git clone https://github.com/[user]/ai-notes.git
cd ai-notes
npm install
cp .env.example .env.local
# Completează .env.local cu valorile reale (URL Supabase, anon key, cheie Gemini)
npm run dev
```

Aplicația pornește pe `http://localhost:3000`.

### Schema bazei de date

În SQL Editor din dashboard-ul Supabase rulează scriptul din [`supabase/schema.sql`](./supabase/schema.sql). Acesta creează tabela `notes`, activează RLS și definește cele trei policies (SELECT / INSERT / DELETE) plus indexul pe `(user_id, created_at desc)`.

În **Authentication → Providers → Email**, activează provider-ul Email și **dezactivează** opțiunea „Confirm email" (pentru un demo simplu, fără pași suplimentari de confirmare pe mail).

### Variabile de mediu

| Variabilă | Locul folosirii | Public? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + Server | DA (URL-ul proiectului) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + Server | DA (sigură datorită RLS) |
| `GEMINI_API_KEY` | DOAR Server (`/api/ask`) | NU — secretă |

Aceleași variabile se setează și în dashboard-ul Vercel la deploy (Project → Settings → Environment Variables).
