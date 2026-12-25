# Pulltab

Log packaged drinks in one tap. Compare caffeine, sugar and spending by brand, flavour or pack size. Built for Android first with SvelteKit, TypeScript and Bun.

- Tap a favourite to log it. Hold it to change the amount, price or time, or drag it to reorder.
- Take a photo to find a drink. Barcodes are read on the phone; otherwise a vision model of your choice picks the flavour.
- See active caffeine through the day, coloured by your bedtime and daily limit.
- Compare drinks, brands and spending over any period, rate flavours, and export everything.
- Get a recap of every month and year as pictures you can share.
- Works offline, installs on your phone, and syncs between devices.

## Run it

You need [Bun](https://bun.sh) and a [Google sign-in client](https://console.cloud.google.com/auth/clients) with the redirect address `<ORIGIN>/api/auth/callback/google`.

```sh
bun install --frozen-lockfile
cp .env.example .env   # then fill it in
bun run dev
```

You can look around with sample data without signing in, but the server still needs its settings to start. Only the addresses in `INVITED` can sign in, unless you set `OPEN_SIGN_UP=true`. Offline use and installing need HTTPS or `localhost`.

For production, `bun run build` then `bun run start`. Data lives in one SQLite file at `DATABASE`. Or use the container: `docker compose up --build`.

Photo search is off until you set `VISION_URL` and `VISION_MODEL`. Any vision model behind an OpenAI-compatible address works.

`bun run check` and `bun test` verify changes. The tests run the real sign-in against a pretend Google. The [plan](docs/plans/drinks-tracker.md) explains the choices behind it.

Product photos in `static/packs` come from [Blinkit](https://blinkit.com) and [Flipkart](https://www.flipkart.com). They belong to their respective owners and are not covered by the MIT licence. Each file is named after its drink's id.
