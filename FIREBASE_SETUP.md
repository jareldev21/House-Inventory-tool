# Firebase setup – Personal inventory

The application uses Firebase project `jareljaz-house`. It stores inventory categories and grocery entries in `users/{uid}`, using the Firebase Authentication UID of the signed-in account. Google and email/password sign-in are retained.

## Authentication

In Firebase Console, select the existing project and check **Authentication → Sign-in method**. Enable the providers you use. In **Authentication → Settings → Authorized domains**, verify the hosting domain. The configured auth domain is `jareljaz-house.web.app`. Use the same account and sign-in method as before to recover your existing personal data.

## Data preservation before deployment

The application already reads and writes personal documents. This cleanup does not change that path or delete any documents. Legacy `activeInventoryId` fields are ignored and left untouched.

If you ever used the previous shared inventory feature, review and export any categories you still need from the old `inventories/{id}` documents through authorized Firebase administration before publishing the new rules. These documents may contain changes not present in your personal inventory. They are not automatically merged into your account, and the updated rules will block client access to them. Preserve a backup and reconcile those records manually, without replacing personal categories blindly.

## Firestore access rules

`firebase.json` references `firestore.rules`. The rules allow authenticated users to read and write only their own `users/{uid}` document. Unauthenticated access, another account's document, collection listing and all other paths (including legacy inventory documents) are denied. No data is deleted by changing the rules.

Review these rules against the live project first. If another app uses this Firestore instance, preserve its necessary rules without adding an overlapping broad allow rule.

## Test and deploy

Install the Firebase CLI and Java supported by the Firestore Emulator, then run a local-only test:

```powershell
firebase.cmd emulators:exec --only firestore --project demo-homehub "node tests/firestore-rules.cjs"
```

The test checks account isolation and denial of legacy inventory access, including previously existing documents. Browser mocks do not enforce real rules.

After checking the rules and backing up any important legacy data, deploy explicitly to the intended project:

```powershell
firebase.cmd deploy --only firestore:rules --project jareljaz-house
firebase.cmd deploy --only hosting --project jareljaz-house
```

Then verify login, add/edit/remove, reload, logout/login, and private data access with a test account. The live project is not modified simply by committing code on GitHub.
