# Greater Heights Church: 201 Files and Membership Registration

The web app the church uses for member 201 files:

- **Membership form**: members fill it in from a link, no account needed
- **201 app**: a staff login for member records, disciplinary notes (Admin only), 201 PDF export, backups, and the activity log
- **Greetings**: birthday and wedding anniversary messages, emailed daily, with a **Send to group chat** button for Messenger

## Links

- **Staff 201 app:** <https://ghregistration.marksph.art>
- **Membership form (share with members):** <https://ghregistration.marksph.art/registration>

The pages are hosted on GitHub Pages at the church's own address. The data and server code run on **Google Apps Script**. All member data is kept in the **Church 201 Records** Google Sheet and the **Church 201 Files** folder in Google Drive, **never in this repository**.

## What's in here

| Path | What it is |
|---|---|
| `src/Code.gs` | Server code: saving records, logins, PDFs, backups, greetings |
| `src/App.html` | The staff 201 app |
| `src/Form.html` | The public membership form |
| `src/appsscript.json` | Apps Script settings (Manila time zone, web app access) |
| `.github/workflows/deploy.yml` | Sends `src/` to Apps Script whenever it changes on `main` |
| `.github/workflows/site.yml` | Builds the website from `src/` and publishes it to ghregistration.marksph.art |
| `site/config.json` | The Apps Script web app address the website talks to, and the domain |
| `site/api.js` | Connects the website pages to Apps Script |
| `tools/build_site.py` | Turns `src/App.html` and `src/Form.html` into the website pages |
| `docs/SETUP_GUIDE.md` | The full guide for setting up from scratch |

## How GitHub and the Google Sheet connect

```
                    ┌─► deploy.yml ─► Apps Script (attached to the Sheet) = the data and server
edit src/ on GitHub ┤                         ▲
                    └─► site.yml ───► ghregistration.marksph.art = the pages people see
                                              (they talk to Apps Script in the background)
```

When you change anything in `src/` on the `main` branch, both actions run. The server code goes to the Apps Script project in the **Church 201 Records** sheet, and the pages are rebuilt on ghregistration.marksph.art. Member data in the Sheet is not touched.

The old long `script.google.com/.../exec` links still work too.

> If you ever make a **new** Apps Script deployment (instead of updating the existing one), put its `/exec` address in `site/config.json`.

## One-time setup for automatic updates

Until these secrets are added, the action does nothing.

> **Before you start:** the first run **replaces** the code in Apps Script with the code in this repo. If you changed anything directly in the Apps Script editor, copy those changes into the files in `src/` first. From then on, make changes here on GitHub only.

1. **Turn on the Apps Script API.** Go to <https://script.google.com/home/usersettings>, signed in with the church Google account, and switch **Google Apps Script API** to **On**.

2. **Get the Script ID.** Open the **Church 201 Records** sheet, then **Extensions › Apps Script › ⚙ Project Settings**. Copy the **Script ID**.

3. **Get the Deployment ID.** In Apps Script, go to **Deploy › Manage deployments**. Select the web app deployment you're using now and copy its **Deployment ID** (a long code starting with `AKfy`). Using this one keeps your current links working.

4. **Get your clasp login.** You need a computer with [Node.js](https://nodejs.org) installed. Open Command Prompt and run:
   ```
   npx @google/clasp@2.4.2 login
   ```
   A browser opens. Sign in with the **church Google account** and click **Allow**. This creates a file called `.clasprc.json` in your user folder (`C:\Users\<your name>\.clasprc.json` on Windows). Open it in Notepad and copy everything. **Treat it like a password.** Never paste it anywhere except the secret in step 5.

5. **Add three secrets to GitHub.** In this repo, go to **Settings › Secrets and variables › Actions › New repository secret**:

   | Name | Value |
   |---|---|
   | `CLASPRC_JSON` | everything from `.clasprc.json` |
   | `SCRIPT_ID` | the Script ID from step 2 |
   | `DEPLOYMENT_ID` | the Deployment ID from step 3 |

6. **Run it once.** Go to **Actions › Deploy to Google Apps Script › Run workflow**. When it shows a green check, open the 201 app and confirm everything works.

If a run fails, open it in the **Actions** tab to see the error. The most common causes are:
- Step 1 was skipped, so the Apps Script API is off.
- Step 4 was done with a different Google account than the one that owns the Sheet.

## Making changes

1. Edit a file in `src/` on GitHub (click the file, then the ✏️ pencil) and **Commit changes** to `main`.
2. Within about a minute the live app is updated. You can watch it in the **Actions** tab.
3. Refresh the app to see the change.

## Privacy

- Never commit member data (exports, CSVs, PDFs, backups) to this repo. The `.gitignore` blocks the common file types, but check before you commit.
- This repo is **public**. The code has no passwords or member data, so that's acceptable, but making it **private** is safer: **Settings › General › Danger Zone › Change visibility**. The automatic updates work either way.
- Logins and the `.clasprc.json` file belong in GitHub **Secrets** only, never in a file.
