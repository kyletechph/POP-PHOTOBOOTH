# Prompt Checker

A free page that scores how complete an AI prompt is for Coding, Animation, Graphic Design or UI/UX,
and helps fill the gaps. The score is a guide to completeness, not a guarantee of a good result.

## Run

```bash
cd prompt-checker
npm install
npm run dev        # http://localhost:5173
npm test
npm run build      # output in dist/
npm run preview
```

## Deploy (Vercel)

Import this repository as a **new** Vercel project (separate from the photobooth) and set
**Root Directory** to `prompt-checker`. Vercel detects Vite; no environment variables are needed.

## Admin setup (once)

1. In Supabase, open the SQL Editor and run `supabase/setup.sql`.
2. Under Authentication → Users, add your user (or reuse an existing one).
3. Run the two commented lines at the end of the script with your email.
4. Visit `/admin` on the deployed site.

Until this is done the checker works normally with the built-in checklists; nothing is counted.

## Privacy

Prompts are checked in the browser and are never sent or stored. The page talks only to Supabase,
to load published checklists and to count these events: visit, check (by field), improve, copy and
helpful yes/no. Counts are approximate, and anyone who reads the code could inflate them.
A content security policy blocks requests to any other host.

## Editing the checklists

Defaults live in `src/config/checklists.ts`. Changes published from `/admin` override the labels,
messages, questions, keywords and weights. Matching uses English keywords, so unusual wording can be missed.

## Credits

Aurora and CountUp come from [React Bits](https://reactbits.dev) (MIT + Commons Clause). Font: Geist.
