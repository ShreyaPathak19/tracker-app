# After Hours

A phone web app for study, gym and daily tasks, with a private "Your Space" for notes.
This is the frontend only: sample data is saved in the browser, there is no backend or login.

```bash
npm install
npm run dev      # http://localhost:5180
npm test         # logic tests
npm run build    # production build in dist/
```

| Folder | Holds |
|---|---|
| `src/screens` | One file per screen |
| `src/components` | Headers, menus, icons and small shared pieces |
| `src/store` | Data: sample data, calculations and changes. The backend plugs in here |

## Sign-in (Supabase)

1. Create a project at supabase.com.
2. Authentication → Users → add the two accounts. Turn off new sign-ups under Authentication → Sign In / Providers.
3. Run `supabase/schema.sql` in the SQL Editor, with the two emails filled in.
4. Copy `.env.example` to `.env.local`, fill it in, and restart `npm run dev`.

5. Run `supabase/focus.sql` the same way. It saves the focus timer online, so Shreya can stop it from her own phone.
6. Run `supabase/data.sql` too. It saves courses, subjects, tasks, study and gym days, weight and goals online.
7. Run `supabase/notes.sql`. Notes written from Shreya's account then reach Pratik's phone when due.
8. Run `supabase/history.sql`. It keeps a record of focus timers.
9. Run `supabase/away.sql`. Time spent outside the app then doesn't count, and Shreya sees that he left.

Without `.env.local` there is no sign-in. Data still stays in the browser.

## Put it online (Vercel)

1. At vercel.com, sign in with GitHub and choose Add New → Project → `tracker-app`.
2. Before deploying, add two Environment Variables with the values from `.env.local`:
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Never add the secret key.
3. Deploy. Open the link on each phone, sign in, and choose Add to Home Screen.

Without those two variables the online copy has no sign-in and saves nothing online.
Pushing to `main` deploys again by itself.

Colours, fonts and spacing from the design are in `src/index.css`.
