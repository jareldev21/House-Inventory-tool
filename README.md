# Home Hub – Personal household inventory

Home Hub is a personal inventory and grocery tracker built with HTML, CSS, JavaScript, Firebase Authentication and Cloud Firestore. Sign in with the same Firebase account to retrieve your own saved data after refreshing, closing the browser or signing in on another device.

## Features

- Create, rename, rearrange and delete inventory categories.
- Add, edit, move and remove items; record optional quantities and stock status.
- Search by name, select categories and filter by stock status.
- Import low-stock or unavailable items to your own grocery list.
- Add grocery items manually, record purchases and prices, and add selected items to inventory.
- Reload the Inventory or Grocery page to retrieve the latest saved data.

## Project structure

- `public/HTML/`: login, home, inventory and grocery pages.
- `public/CSS/`: shared theme and page-specific styles.
- `public/JS/firebase.js`: Firebase initialization and persistent cache.
- `public/JS/login.js`, `home.js`: authentication and homepage.
- `public/JS/inventory.js`: inventory UI, loading and saving.
- `public/JS/inventory-model.js`: validation, normalization, filtering and ordering.
- `public/JS/grocery.js`: grocery UI and persistence.
- `public/Files/`: bundled branding and image assets.
- `firestore.rules`: account-level access control.
- `tests/`: local model, browser, static and Firestore emulator checks.

## How data is stored

Both lists use the existing Firestore document `users/{uid}`, where `uid` comes from Firebase Authentication.

- `categories`: array of categories containing inventory items.
- `groceryItems`: array of grocery entries.

The app reads only your own document. A category contains an ID, name, optional icon and items. Items retain their existing IDs and additional fields; older item names are normalized in memory without modifying Firestore on load. Optional quantity text, manually chosen stock status and older numeric quantities are preserved. Grocery purchases linked to a personal inventory item can update its recorded quantity.

Writes merge the changed fields rather than replacing the whole document. Transactions check that the saved list hasn't changed since it was loaded, preventing another tab or device from silently overwriting newer data. If a conflict occurs, reload and retry. Saving requires a connection; a cached copy may display while loading.

The obsolete shared-inventory feature is removed. Old connection preferences are ignored, not erased. No existing database document is migrated, deleted or overwritten by this code change. If you previously edited a shared inventory, see [Firebase setup](FIREBASE_SETUP.md) before publishing the updated access rules.

## Run locally

From the repository directory:

```sh
node tests/serve.cjs
```

Open http://127.0.0.1:4173. The normal app connects to the configured real Firebase project; use a test account for manual editing.

## Tests

```sh
node --test tests/inventory-model.test.mjs
node tests/static-check.cjs
node tests/inventory-browser.cjs
```

The browser test requires Playwright and Microsoft Edge. To use a different Chromium executable, set the environment variable `CHROMIUM_PATH` to its path. Firebase modules are mocked and external requests are blocked during the browser test. Static and mock tests do not verify production authentication or Firestore permissions.

See [Firebase setup](FIREBASE_SETUP.md) for the emulator test and deployment steps. The existing Firebase configuration and hosting target are unchanged.
