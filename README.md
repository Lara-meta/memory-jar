# Memory Jar

Memory Jar is a small, fun project for saving the little moments you might otherwise forget. Maybe it’s a joke from a friend, a tiny win, or a song you heard on the way home.

Write a note, fold it into a lucky star, heart, scroll, or paper slip, and drop it into the jar. Whenever you feel like revisiting a memory, tap the jar and let it surprise you.

![Memory Jar in daylight mode](preview.png)

![Memory Jar after dark](evening-preview.png)

## Try it out

Open `index.html` in Chrome or serve this directory from a static web server. No build or installation is needed.

Press **Esc** to put a memory back. **Empty Jar** shows the full collection, newest first. Permanent deletion requires confirmation.

Day mode starts at 7 AM and evening mode at 7 PM using your device’s local clock. The toggle overrides the schedule until the next switch or page reload.

Memories use browser localStorage. Use the same browser profile and address to revisit them. Local file storage behavior varies by browser, so a stable web origin is recommended for regular use. Clearing site data removes the collection. Use My jars → Download local notes before clearing your browser. This JSON file contains your local memories in plain text. Store it privately.

Caveat and DM Sans are bundled under the included SIL Open Font Licenses.

## Optional cloud setup

1. In a dedicated Supabase project, run [jars.sql](database/jars.sql) once if you have no Memory Jar tables yet. Then run [invites.sql](database/invites.sql) in SQL Editor **before disabling email confirmation**. Existing installations only need invites.sql. This keeps notes and jars but retires all previous email grants. Invite friends again with codes.
2. Enable email and password signup in Supabase Authentication. For signup without SMTP, disable Confirm email only after installing the new permissions. This implicitly confirms email addresses without checking ownership. Do not trust email as proof of identity. See [Supabase settings](https://supabase.com/docs/guides/auth/general-configuration). Set a 12-character minimum password in Auth settings. Existing passwordless users should set a password while signed in under My jars → Account. Email recovery is unavailable without a configured mail service.
3. In Vercel set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (sb_publishable_ prefix) and redeploy from the repository root. Never use a secret or service role key. The /api/config function serves public settings only.
4. Open My jars → Create account or Sign in. Sign in with the same credentials on other devices. Guest mode stays local. Select Copy local notes to copy browser notes into the private jar, or import a previously downloaded JSON backup.
5. Create a shared jar, then create an invitation code. Send the site address and code privately to one friend. They sign in and choose My jars → Join a shared jar. Each code works once within 24 hours. Creating another invalidates the previous unused code. Members can read and add notes. Owners can cancel invitations, remove access by member ID and clear the jar for everyone. Revocation cannot erase copies a member already made.
6. Active jars refresh on focus and every 20 seconds while idle. Cloud writes require a connection. Verify your cloud notes on another device before clearing local storage.

The Supabase JS client is bundled with its license.
