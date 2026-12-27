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

Without `.env.local` there is no sign-in. Data still stays in the browser.

Colours, fonts and spacing from the design are in `src/index.css`.
