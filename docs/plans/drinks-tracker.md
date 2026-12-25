# Pulltab: plan (approved)

An open source app for your phone's home screen. Tap a favourite or take a photo, and the drink is logged with its price, caffeine, sugar and ingredients.

It covers packaged drinks sold in India, including imported ones, with prices in ₹.

## 1. Who can use it

- **Sign-in from day one,** with Google. Adding accounts later means reworking all the data, while adding them now is a small job.
- **Invite-only at first.** You and anyone you add can use the hosted app. Opening it to everyone later is one setting.
- **Private to each person:** logs, prices, favourites, ratings and photos.
- **Shared by everyone:** the drinks list. A drink you add is yours alone until you approve it for the shared list.
- **Photo limit per person per day,** so opening it up can't run up a bill.
- Anyone can also run their own copy from the repo.

## 2. Logging a drink

- **Favourites** are the home screen. One tap logs your usual size, and an Undo button shows for a few seconds.
- **Long press** a favourite to change size, amount drunk (half a can), price, time or note before logging.
- **Your own price** can be set as the usual price for a drink, or just for that one entry.
- **Search** covers everything else, with recent drinks first.
- **Photo** is one button next to search (section 5).
- **Today's totals** stay on screen: caffeine, sugar, money spent and number of drinks.
- Any entry can be edited, deleted or added for a past time.
- Favourites and search work offline and sync later.

## 3. What it knows about each drink

- **Identity:** brand, name, flavour, category. Every Monster flavour is its own drink.
- **Indian and imported versions are separate:** Ultra White 350 ml (Indian, 105 mg) and Ultra White 500 ml (imported, 160 mg in the mock-up; confirm by market) each have their own caffeine, barcode and price.
- **Nutrition:** caffeine, sugar, calories and sodium, plus taurine and other extras from the label.
- **Ingredients:** the full list, with sweeteners, acids, colours and preservatives tagged so they can be counted.
- **Numbers are always filled in.** A drink can't be saved with caffeine or sugar blank. If a label doesn't print the caffeine, as can happen with canned coffee, I use the brand's figure and mark it as an estimate.
- **Old entries stay as they were.** A price change today doesn't rewrite last month.
- **Easy to extend.** Alcohol would be a new category plus one field for strength.

## 4. Starter drinks and prices

- **Favourites to start:** Monster Ultra White 350 ml, Diet Coke 330 ml (₹50), Coke, Coke Zero, Monster Original, Monster Pipeline Punch, Paper Boat Cranberry Lime 600 ml bottle.
- **Also in the list:** imported Monster flavours, Red Bull, Thums Up, Pepsi, Sprite and similar sodas, common packaged juices, canned coffees. No brewed coffee or tea.
- **Made in India:** Monster Original, Ultra White and Pipeline Punch. Use ₹125 as the provisional price for the 350 ml cans. Check Pipeline Punch against the Indian can before publishing its label values.
- **Imported Monster 500 ml:** ₹360 to ₹370 MRP on Blinkit, often sold at ₹299 to ₹359. That covers Pipeline Punch, Mango Loco, Peachy Keen, Fiesta Mango and Strawberry Dreams.
- **Paper Boat sparkling water:** Cranberry Lime 600 ml (₹60) is the default. Include Green Apple 250 ml (₹20); confirm availability before adding a small Cranberry Lime. Keep 300 ml prebiotic soda cans separate.
- **Random new drinks** are added by photo, which is quicker than me guessing them in advance.
- Numbers come from Indian labels and shop listings first, then Open Food Facts, which often leaves caffeine out.

## 5. Photo recognition

- **Barcode first.** If one is visible, your phone reads it: instant, free and exact.
- **Otherwise a vision model** gets the photo and your drinks list, and picks the drink and size.
- **You confirm with one tap.** It shows the best match and up to two alternatives.
- **New drink:** it drafts an entry from the front of the can, then asks for a shot of the label to read the numbers.
- **It learns.** Once you confirm a drink, a barcode in that photo is saved to it.

### Choosing a model

- Compare low-cost vision models and local image matching on about 20 public product photos, including cans in everyday settings. Keep test images out of the repository.
- Score flavour and size separately. Ask for confirmation when the volume is not visible. Prefer the fastest accurate option and make the model configurable.

## 6. Stats

- **Count any drink over any period:** "Diet Coke, last 90 days: 41 cans, ₹2,050". It also works for a brand (all Monsters), a flavour or a category.
- **Day, week, month, year or custom dates** for caffeine, sugar, spend and count.
- **Patterns:** time of day, most-drunk list, cost per month, days between drinks.
- **Monthly recap:** litres, rupees, top drink, sugar avoided by picking diet.
- **Year wrapped:** the same data as a set of shareable cards every December.
- **Flavour log:** rate each drink, and see which Monster flavours you've tried and which are left.
- CSV and JSON export of everything.

### How you'll know your caffeine limit

- **Daily reference: 400 mg** from all sources, spread throughout the day, for healthy non-pregnant adults. This is not a personal limit or a goal.
- **In one go: 200 mg.** One imported Monster (160 mg) is under it. Two back to back are not.
- **For sleep:** in one 2024 study, 100 mg taken 4 hours before bed made no clear difference, but 400 mg disturbed sleep even 12 hours ahead.
- **In your system now:** a curve that fades through the day, with an estimate at your bedtime. It assumes half is gone after 5 hours. People range from about 2 to 8, so you can change it.
- The 400 mg line shows on the chart, and you can lower it if you feel jittery sooner. No pop-ups or warnings.

## 7. Design

- **The cans are the interface.** Home is a lit fridge shelf with your favourites standing on it as real cans. Tap one and it moves to today's row.
- **Stats use cans too.** A month is a wall of what you drank, so "how many Monsters" is visible before you read a number.
- **Everything else stays quiet.** The colour comes from the cans. The background is a cold fridge white with dark blue-black text, and dark mode is the fridge with the light off.
- **Real product photos** of each drink, cut out from their backgrounds, linked from shop listings, with the shops named on the privacy and credits page. `bun run photos` saves a copy of each for the hosted app, which uses it first and the link second. The image files are not copied into this repo.
- **Plain coloured cans as the fallback,** when neither the saved copy nor the link loads.
- **No browser-default pickers.** Dates, filters and amounts use the app's own controls.
- **Design system first:** colours, type, spacing, motion and every component on one page in the app. Screens use only those parts.
- **You approve a clickable mock-up** of home, add and stats before I build any of them.

## 8. How it's built

- **App and server:** SvelteKit with TypeScript, as one project. Svelte suits this well: small downloads and good built-in animation.
- **Runs on Bun.** It is faster to start and install, though you won't notice a difference at this size. The real gain is one tool that runs, tests and has SQLite built in.
- **Data:** a SQLite file on the server is the main copy, with a copy on your phone for offline use. If two edits clash, the latest one wins.
- **Sign-in:** Better Auth, an open source library, so there is no paid service.
- **Barcodes:** Android Chrome's built-in reader, with a small bundled one for other phones.
- **Hosting:** one container with nightly database backups. Keys and personal data stay out of the repo. MIT licence.

## 9. Build order

1. **Design:** design system and clickable mock-up, for your approval.
2. **Logging:** sign-in, drinks list, favourites, search, edit, undo, offline, installable on Android. You can use it daily from here.
3. **Photo:** barcode, model comparison on public photos, confirm and new-drink flows.
4. **Stats:** counts by drink and period, charts, caffeine curve, flavour log, export.
5. **Recaps:** monthly recap and year wrapped.

Each step ends with automated tests on totals and sync, and a run in a phone-sized browser. You then try it on your Android before the next one starts.

### Later

- **Quick log from the home screen.** Holding the app icon for a shortcut to a favourite is easy. A true Android widget needs a small native app around this one.
- **Several cans in one photo.**

### Dropped

Brewed coffee and tea, plain water, alcohol, NFC, fridge stock, "can I have another?" and limit nudges.

## Sources

- [Monster 350 ml label, BigBasket](https://bigbasket.com/pd/1206989/monster-drink-energy-3x350-ml) and [Monster Ultra 350 ml MRP, Zepto](https://www.zepto.com/pn/monster-energy-ultra-zero-sugar/pvid/df5d4075-e3b8-4a58-82b6-842182d77b54)
- [Imported Monster prices, Blinkit](https://blinkit.com/prn/monster-energy-drink/prid/403174/)
- [Paper Boat range, BigBasket](https://www.bigbasket.com/pb/paper-boat/soda-cocktail-mix/)
- [Caffeine guidance, EFSA](https://www.efsa.europa.eu/en/topics/topic/caffeine) and [2024 sleep study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11985402/)
- [Open Food Facts](https://world.openfoodfacts.org)
