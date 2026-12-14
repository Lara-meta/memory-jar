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

1. In a dedicated Supabase project run [database/jars.sql](database/jars.sql) once in SQL Editor. Keep email verification enabled. The database enforces access using Supabase Auth identities.
2. Enable email sign-up and add the code variable `{{ .Token }}` to both the Confirm signup and Magic Link templates following [Supabase email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless). Set up [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) for delivery to people outside the project team.
3. In Vercel project settings set SUPABASE_URL to the project URL and SUPABASE_PUBLISHABLE_KEY to the browser publishable key beginning with sb_publishable_. Never use a secret or service role key. Redeploy from the repository root with the Other preset. The Vercel function at /api/config returns only public client configuration.
4. On the production URL open My jars and sign in. Choose Private jar and Copy local notes to include notes stored at this URL. To transfer from a local file or another site, download local notes there first and choose Import a Memory Jar backup in your private jar. Duplicate timestamp and text pairs are skipped.
5. Sign in with the same email on another device to recover cloud notes. The private jar opens by default. For sharing, create an empty shared jar and grant access to a friend's exact email. Send the site URL separately. Friends sign in with that address and select the jar. No invitation email is sent. Owners can revoke access and permanently clear all notes. Revocation cannot erase previously viewed copies.
6. Test on two devices before clearing any browser data. Active jars refresh on focus and every 20 seconds while idle. Refresh the jar list in My jars to see new invitations. Cloud writes require a connection. Clearing a cloud jar deletes the notes for everyone. Signing out returns to local notes, which remain accessible on that browser.

The Supabase JS client is bundled with its license. No private keys are stored in the repository.
