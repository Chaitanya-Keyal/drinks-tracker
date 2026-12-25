# Pulltab

Log packaged drinks in one tap. Compare caffeine, sugar and spending by brand, flavour or pack size. Built for Android first with SvelteKit, TypeScript and Bun.

- Tap a favourite to log it. Hold it to change the amount, price or time, or drag it to reorder.
- See active caffeine through the day, coloured by your bedtime and daily limit.
- Compare drinks, brands and spending over any period, and export everything.
- Works offline, installs on your phone, and syncs between devices.

## Run it

You need [Bun](https://bun.sh) and a [Google sign-in client](https://console.cloud.google.com/auth/clients) with the redirect address `<ORIGIN>/api/auth/callback/google`.

```sh
bun install --frozen-lockfile
cp .env.example .env   # then fill it in
bun run dev
```

You can look around with sample data without signing in, but the server still needs its settings to start. Only the addresses in `INVITED` can sign in, unless you set `OPEN_SIGN_UP=true`. Offline use and installing need HTTPS or `localhost`.

For production, `bun run build` then `bun run start`. Data lives in one SQLite file at `DATABASE`.

`bun run check` and `bun test` verify changes. The tests run the real sign-in against a pretend Google. See the [plan](docs/plans/drinks-tracker.md) for what's next.

Product photos in `static/packs` come from [Blinkit](https://blinkit.com) and [Flipkart](https://www.flipkart.com). They belong to their respective owners and are not covered by the MIT licence. Each file is named after its drink's id.
