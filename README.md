# Pulltab

Log packaged drinks in one tap. Compare caffeine, sugar and spending by brand, flavour or pack size. Built for Android first with SvelteKit, TypeScript and Bun.

This is a **clickable design preview** with illustrative entries, prices and nutrition values. Reloading resets it. There are no accounts, uploads, storage or sync yet.

## Try it locally

With Bun installed, run `bun install --frozen-lockfile` and `bun run dev`, then open the local URL printed by Vite.

- Tap a favourite to log it, or hold to adjust the serving and price. **Add drink** offers the same controls without a long press.
- Pick a log entry to edit or delete it. Use **Stats** to compare brands, flavours and pack sizes over a date range.
- See estimated active caffeine over the last 24 hours on **Today**. The half-life is adjustable, and the figure is an estimate, not medical advice.
- Open **Design system** at the bottom of the page for the shared components. The camera button shows an example confirmation flow, not live recognition.

Run `bun run check`, `bun test` and `bun run build` to verify changes. For a phone preview, copy the generated `build/index.html` file to your device and open it in Chrome. See the [implementation plan](docs/plans/drinks-tracker.md) for later stages.

Product photos in `static/packs` come from [Blinkit](https://blinkit.com) and [Flipkart](https://www.flipkart.com). They belong to their respective owners and are not covered by the MIT licence. After adding a drink to `src/lib/photos.ts`, run `bun run photos` to save its photo.
