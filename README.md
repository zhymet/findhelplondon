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

Run `npm install` again after updating: the icons come from
`@expo/vector-icons`, which is now in package.json.

## Look and feel

Warm cream background, white cards, one green for anything you can press and
for "open". Buttons keep a raised edge that flattens when pressed. Text uses
the phone's own font and stays large and high-contrast. Icons are Ionicons
(see `data/icons.js` to change them); the moon in a green square is the app's
mark (`components/LogoMark.js`). Colours live in `style.js` (`palette`).

The questions are worded like a person helping you, each with a short line
saying why it's asked (`q.<id>.hint` in `i18n/en.js`), and filter chips can
have shorter labels (`chip.<id>.<value>`).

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

### Admin and volunteer accounts

Admins, volunteers and shelter/service staff sign up in the app. Supabase emails them a confirmation
link through your custom SMTP sender, and an existing admin approves them on
the Admin screen.

1. In the SQL Editor, run `supabase/accounts.sql` (after `schema.sql` and
   `reports.sql`). It creates:
   - `admins`: name, email, `workplace` (`fanshawe`, `city`, `police` or
     `shelter`), `listing_id` (which shelter or service, for shelter staff)
     and `status` (`pending` / `approved` / `declined`).
   - `volunteers`: name, email, phone, area, 18+, `can_offer`, licence,
     vehicle, police check (and whether an admin has seen it), availability,
     `skills`, languages, experience, `status`, and `other`, which holds what
     they typed in the "other" boxes, e.g. `{"offer": "Bike repairs",
     "skills": "Sign language"}`.
   - `staff`: shelter and service staff. Signing up is how a listing is
     claimed: name, role, email, phone, `listing_id` and `status`. Approved
     staff can only change their own listing (beds and the closed sign),
     through `staff_set_capacity` and `staff_set_closure`.
   - A trigger that copies the sign-up details into those tables as `pending`.
   - `review_admin`, `review_volunteer`, `review_staff` and
     `confirm_volunteer_check`, which
     only approved admins can run. Nobody can approve their own request.
   - Access rules: people can only read their own row; approved admins can
     read everyone's. Reports now check the `admins` table too.

   Anyone already set up as an admin with `adminaccount.sql` becomes an
   approved admin automatically, so they can approve everyone else. The
   script is safe to run again, and you need to run it again whenever it changes (for example, after the staff accounts were added).
2. Keep **Authentication → Sign In / Providers → Email → Confirm email** on.
   Nobody can sign in until they click the link.
3. In **Authentication → Emails → Confirm signup**, replace the message body with
   `supabase/email-templates/confirm-signup.html`. It sends a code
   (`{{ .Token }}`) instead of a link, and people type the code in the app. That
   confirms their email and signs them in. Supabase sets the code length (see
   **Authentication → Providers → Email → Email OTP length**). The app accepts
   6 to 10 digits.

Flow: sign up → "Enter your code" → type the code from the email (signs
you in) → "waiting for approval" → an admin presses Approve under **Admin access requests** or
**Volunteers** → sign in again (or press "Check again").

Before approving an admin, confirm with their workplace that they work there.
Never put the Supabase secret key or the Gmail app password in the app.

### Suggested places

Anyone can tell the team about a place or service that isn't in the app, from
the home screen or the bottom of the results ("Know a place...? Tell us").
They don't need an account, and their name and contact details are optional.

1. In the SQL Editor, run `supabase/suggestions.sql` (after `accounts.sql`).
2. Suggestions appear on the Admin screen under **Suggested places**. Check
   the details first, for example by calling them, then press **Add to the
   app**. You can correct the name, type, kinds of help, address, phone and
   hours before you add it, or press **Not adding**.
3. A new listing goes live as "call ahead", unclaimed, with who it serves left
   blank. Fill in more (age, gender, ID needed...) in the Table Editor, or let
   the organization claim it.

Anyone can send a suggestion, so expect the odd spam entry. Press Not adding to
clear it.

## Four kinds of users

| Role | What they can do |
|---|---|
| **Person seeking help** | Browse 13 kinds of help or answer short questions. Filters are saved on the phone and shown as chips with ✕ to remove or Edit. Call, get directions, hide places, report wrong info. No account. |
| **Shelter / service staff** | Claim their listing by making a staff account (confirmed with an emailed code, then verified by an admin), share beds (open/full, range, exact count, or split by bed type), mark themselves "a few left", choose how long an update stays current, put up a temporary closed sign, accept volunteer offers. |
| **Volunteer** | Sign up with email and password (offers, licence, police check, background, skills, anything else), confirm by email, wait for approval, then offer rides, a place to stay, showers, food, clothing or other help. Offers go to shelters only. |
| **Admin team** | Fanshawe College project team, City of London, London Police Service, and shelter or service staff. Request access in the app, confirm by email, get approved by another admin. Approve new admins, verify shelters, approve volunteers and offers, handle reports of wrong info. Every action goes in the audit log. |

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
lib/                       Supabase client, listing row mapping, accounts.js (sign-up,
                           sign-in, email confirmation, approvals)
supabase/schema.sql        read-only public listings view and table permissions
supabase/accounts.sql      admins, volunteers and staff tables, sign-up trigger, approvals
supabase/suggestions.sql   suggested places and adding them as listings
i18n/                      en.js (all text), fr.js (French, to do), translate.js, index.js
data/listings.js           35 London places (checked Dec 2026)
data/categories.js         the 13 kinds of help
data/questions.js          the questions and when each is shown
data/volunteering.js       offer types, skills, volunteer rules
data/admins.js             admin organizations
logic/matching.js          who matches what, bed colours, bed types
components/                Button, Icon, LogoMark, Section, Modal, Badge, ShelterCard, FilterBar, QuestionStep,
                           ProgressDots, CapacityEditor, MultiSelect, CategoryButton,
                           AccountForms (sign-in, check your email)
components/prompts/        ShelterDetails, ReportProblem, SuggestPlace, Confirm
screens/                   Home, NeedsFinder, Results, ShelterPortal,
                           VolunteerPortal, AdminPanel
```

## What's not done yet

- **Supabase setup is required** for shared listings, reports and accounts. Filters,
  hidden places and language are saved on the phone. Volunteer offers, shelter staff
  changes and the audit log remain local and reset on restart.
- **Volunteer offers are not in the database yet**, so shelters only see offers made in
  the same app session.
- **No password reset** screen yet (Supabase can send reset emails when it's added).
- **French text** still to be written.
- **No 2SLGBTQIA+-specific shelter** is listed because none was found in London; the app
  supports them (`serves.queer: 'specific'`) as soon as one is added.
