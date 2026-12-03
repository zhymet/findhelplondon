# Safe Night London (prototype)

An Expo / React Native app to help people in London, Ontario find shelter, food and
support, built on the same structure as Project 1 (state in `App.js`, one `style.js`,
prompts shown in a `Modal`).

## Run it

```
npm install
npx expo start
```

Scan the QR code with Expo Go on your phone.

## Supabase (shared public listings)

The app can read public listings from Supabase. Until the project is configured,
or if the request fails, it clearly reports that it is showing the built-in
sample listings. Volunteer, offer and admin-action data are still local.

1. Create a Supabase project and open its SQL Editor.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor
   for listings. Run [`supabase/reports.sql`](./supabase/reports.sql) there for
   the report table and its policies. The app reads from the
   `public_listings` view; addresses marked hidden are masked by the view.
   The underlying table has RLS enabled and grants no direct client access.
   This SQL also creates the reports table and its access policies: anyone can
   submit a report, but only authenticated admins can read or update reports.
3. If you do not already have a root `.env`, copy `.env.example` to `.env`.
   Add the Expo project URL and publishable key, then set `SUPABASE_URL` and
   `SUPABASE_SECRET_KEY` for the one-time seed command. Get the secret key from
   Supabase project API settings; keep it only in this ignored local `.env` file
   and never prefix it with `EXPO_PUBLIC_`.

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SECRET_KEY=your-supabase-secret-key
   ```

4. Run `npm run db:seed-listings` once. It reads `data/listings.js` directly and
   inserts the records into Supabase. Existing IDs are left unchanged if you run
   it again.
5. Start or restart Expo. Only the publishable key is bundled in the client;
   the secret key is used by the local seed command and bypasses RLS. Keep that
   key off the client and remove it from `.env` when you no longer need to run
   the seeder.

The `public_listings` view is read-only for app users. Changes made in the
prototype staff and admin screens are not written back to Supabase. Public
report submissions and admin report review are persisted in Supabase.

### Admin report access

The admin screen now uses Supabase email/password authentication. Create each
admin user in Supabase Authentication, then set trusted `app_metadata` for that
user from the Supabase dashboard, for example:

```json
{ "role": "admin", "name": "Admin name", "org": "city" }
```

Use `fanshawe`, `city`, or `police` for `org`. The `role` must be set in
`app_metadata` (not user-editable `user_metadata`); report RLS policies check
that trusted JWT claim. After changing app metadata, have the admin sign out and
sign in again to refresh their token. Never expose the Supabase secret key in
the app.

## Four kinds of users

| Role | What they can do |
|---|---|
| **Person seeking help** | Browse 13 kinds of help or answer short questions. Filters are saved on the phone and shown as chips with ✕ to remove or Edit. Call, get directions, hide places, report wrong info. No account. |
| **Shelter / service staff** | Claim their listing, share beds (open/full, range, exact count, or split by bed type), mark themselves "a few left", choose how long an update stays current, put up a temporary closed sign, accept volunteer offers. |
| **Volunteer** | Sign up (offers, licence, police check, background, skills), then offer rides, a place to stay, showers, food, clothing or other help. Offers go to shelters only. |
| **Admin team** | Fanshawe College project team, City of London and London Police Service. Verify shelters, approve volunteers and offers, handle reports of wrong info. Every action goes in the audit log. |

## Questions (all skippable)

1. What do you need? (13 kinds of help)
2. Who needs help? Just me (default) / More than one person
3. Are you a family? (if more than one) → Are there children with you? (if a family)
4. How old are you? Under 16 / 16 or 17 / 18 to 24 / 25 or older
5. How do you identify? Man / Woman / Non-binary, Two-Spirit or another identity / Prefer not to say
6. Do you want a 2SLGBTQIA+ safe space? (not asked if non-binary)
7. Anything else? Not safe / Have a pet

Questions 2–6 are only asked for beds, warmth, drugs or alcohol, and drop-ins.

## Bed colours

| Colour | Means |
|---|---|
| Green | Space (more than 3 beds, or "plenty") |
| Yellow | A few left (3 or fewer, or the shelter says it's stretched) |
| Red | Full, or temporarily closed |
| Gray | Not shared, or not updated in 8 hours (each shelter can choose 4, 8, 12 or 24) |

## Languages

All text people seeking help see is in `i18n/en.js`. French can be switched on from
the home screen; until `i18n/fr.js` is filled in it shows English with a notice.
Staff, volunteer and admin screens are English only for now, and listing details
(names, hours, notes) are not translated yet.

## Files

```
App.js                     all state, saving to the phone, which screen is showing
style.js                   colours and styles
lib/                       Supabase client and public listing row mapping
supabase/schema.sql        read-only public listings view and table permissions
i18n/                      en.js (all text), fr.js (French, to do), translate.js, index.js
data/listings.js           35 London places (checked Dec 2026)
data/categories.js         the 13 kinds of help
data/questions.js          the questions and when each is shown
data/volunteering.js       offer types, skills, volunteer rules
data/admins.js             admin organizations
logic/matching.js          who matches what, bed colours, bed types
components/                Button, Modal, Badge, ShelterCard, FilterBar, QuestionStep,
                           ProgressDots, CapacityEditor, MultiSelect, CategoryButton
components/prompts/        ShelterDetails, ReportProblem, Confirm
screens/                   Home, NeedsFinder, Results, ShelterPortal,
                           VolunteerPortal, AdminPanel
```

## What's not done yet

- **Supabase setup is required** for shared listings and report review. Filters,
  hidden places and language are saved on the phone. Volunteers, offers, staff
  changes and the audit log remain local and reset on restart.
- **No real sign-in.** Staff, volunteers and admins pick who they are from a list.
- **French text** still to be written.
- **No 2SLGBTQIA+-specific shelter** is listed because none was found in London; the app
  supports them (`serves.queer: 'specific'`) as soon as one is added.
