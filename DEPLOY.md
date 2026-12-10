# Deploy notes

The app is a stock Next.js 15 project. No environment variables, no database, no keys.

## Path A - GitHub import (the normal one)

1. Create an empty private repo `lost-and-found-detective` under `bala-builds`.
2. `git remote add origin https://github.com/bala-builds/lost-and-found-detective.git`
   `git push -u origin main` (needs a token with Contents: read and write on that repo).
3. On vercel.com (team `contactinvgen-9322`): Add New -> Project -> import the repo ->
   framework Next.js is detected -> Deploy. Every later push to `main` redeploys the same URL.

## Path B - CLI, no repo

```bash
npx vercel login          # approve in the browser
npx vercel link           # create the project on the same team
npx vercel deploy --prod
```

This gives a stable production URL that later `vercel deploy --prod` runs reuse. It does not
back the code up anywhere, so path A is still needed afterwards.

## After either path

Run the demo once against the live URL: home -> I found something -> sample "Wallet at the
library" -> Log it found -> 70% match -> Prove it is mine -> answer the three questions ->
claim code -> Arrange the handover -> Finder: confirm this handover -> enter the code.

## Project facts worth knowing

- Build: `npm run build`, start: `npm start`. Node 22.
- Storage is browser IndexedDB, so a fresh browser starts from the seeded board.
- Sample photos live in `public/samples`; seeded cases are in `lib/store/seed.ts`.
