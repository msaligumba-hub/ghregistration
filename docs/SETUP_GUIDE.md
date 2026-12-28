# Church 201 File System: Setup Guide

This takes about 15 minutes. You need a Google account. A Gmail account made just for the church is best, for example `yourchurch.office@gmail.com`, so the records don't depend on one person's personal account.

There are 3 files:

| File | What it is |
|---|---|
| `Code.gs` | The engine. It saves records, handles logins, makes PDFs and backups. |
| `Form.html` | The membership form that members fill in. |
| `App.html` | The 201 app that staff log in to. |

---

## Step 1: Create the Google Sheet

1. Go to **sheets.google.com** and create a **Blank spreadsheet**.
2. Name it `Church 201 Records`.

All member data is saved here. **Never share this Sheet with anyone.** It holds the disciplinary records.

## Step 2: Add the code

1. In the Sheet, click **Extensions › Apps Script**. A new tab opens.
2. You'll see a file called `Code.gs` with a few lines in it. Delete those lines, then paste in everything from **Code.gs**.
3. Click the **+** beside "Files" › **HTML**. Name it `Form` (not `Form.html`, it adds that itself). Delete what's inside and paste in everything from **Form.html**.
4. Click **+** › **HTML** again. Name it `App` and paste in everything from **App.html**.
5. Click the **Save** icon (💾).
6. Click the **⚙ Project Settings** gear on the left and set **Time zone** to `(GMT+08:00) Manila`.

## Step 3: Run the setup

1. Go back to the Google Sheet tab and **reload the page**.
2. A new menu called **Church 201** appears at the top. It can take about 10 seconds.
3. Click **Church 201 › 1. Set up the system**.
4. Google asks for permission. Click **Continue**, choose your account, then **Advanced › Go to (project name) (unsafe) › Allow**.
   *Google shows "unsafe" for any script that isn't published on its store. Here it's your own script.*
5. Click **Church 201 › 1. Set up the system** again. It now creates the tabs (Members, Discipline, Users, ActivityLog, Settings) and a Drive folder called **Church 201 Files**.

## Step 4: Create your login

1. Click **Church 201 › 2. Create or reset a login**.
2. Enter a username (e.g. `pastorjun`), your full name, and a password of at least 8 characters.
3. The first login is always an **Admin**.

## Step 5: Put the app online

1. Go to the Apps Script tab and click **Deploy › New deployment**.
2. Click the gear beside "Select type" and choose **Web app**.
3. Set:
   - **Description:** `Church 201 v1`
   - **Execute as:** **Me**
   - **Who has access:** **Anyone**
4. Click **Deploy**, then **Authorize access** if asked (same steps as before).
5. Copy the **Web app URL**. It ends in `/exec`.

You now have two links:

- **201 app (for you and staff):** the Web app URL
- **Membership form (for members):** the same URL with `?page=form` added to the end

For Greater Heights, share the church's own addresses instead: the 201 app is <https://ghregistration.marksph.art> and the membership form is <https://ghregistration.marksph.art/registration>.

You can see both any time under **Church 201 › Show app links** in the Sheet, or in the app under **Settings**.

> **Why "Anyone"?** So members can open the form without signing in to Google. The 201 app is still protected by your username and password. Every record view, change and export is checked against the logins, and staff logins never see disciplinary records.

## Step 6: Turn on weekly backup (recommended)

In the Sheet: **Church 201 › 3. Turn on weekly automatic backup**. Every Monday at around 2 AM, a copy of all records is saved to Drive › Church 201 Files › Backups.

## Step 6b: Turn on birthday and anniversary greetings

In the Sheet: **Church 201 › 4. Turn on daily birthday & anniversary greetings**. You can also do it in the app under **Settings › Birthday & anniversary greetings**.

- Every morning between 7 and 8 AM, you get an email with that day's birthday and wedding anniversary greetings, ready to copy and paste into the Messenger group.
- On Mondays the email also lists everyone celebrating in the week ahead.
- On days with no celebrations (other than Monday), no email is sent.
- The app's Dashboard shows **Today's greetings** with a **Send to group chat** button. Tapping it copies the message and opens your Messenger group. Then tap the message box, **Paste**, and **Send**. The card then shows "Sent ✓" with who opened it and when, so two people don't post the same greeting.

**Set the group chat link once:** on a computer, open the group chat at **messenger.com**. Copy the address from the browser bar (it looks like `https://www.messenger.com/t/1234567890`) and paste it in **Settings › Birthday & anniversary greetings › Messenger group chat link**. On a phone with the Messenger app, the link usually opens the app straight to the group.
- In Settings you can change the email address, the message wording, and whether "Bro./Sis." appears before names.

Who is included:
- **Birthdays:** everyone except records that are *Pending review*, *Deceased* or *Transferred*.
- **Wedding anniversaries:** only members whose civil status is *Married* and who have a wedding date on file. If both spouses are in the system, the couple is greeted once.
- **Feb 29 birthdays and anniversaries:** greeted on Feb 28 in non-leap years.

> Facebook does not allow bots or apps to post into Messenger group chats, so the final paste is done by a person.

## Step 7: Before you share the form

1. Open the 201 app, go to **Settings**, and change **Church name** from "Our Church" to your church's name.
2. Edit the **Ministries** list to match your church.
3. Open the form link yourself and send a test entry. Then check that it shows on the Dashboard under **New forms to review**.
4. Share the form link through Messenger, Viber or SMS, or make a QR code for the bulletin (any free QR generator works).

---

## Daily use

- **New forms**: these appear on the Dashboard as "Waiting for review". Open one, check the details, then change the status (e.g. to *Member* or *Visitor*).
- **Adding someone yourself**: click **Add member**. Tick "signed a paper consent form" if they signed one.
- **Disciplinary records**: open a member and use **+ Add case** (Admins only).
- **201 PDF**: open a member and click **Export 201 PDF**. Admins choose whether to include disciplinary records.
- **Backup**: go to **Export & backup** and click **Make a full backup now**.

## Adding more people later

In the app, go to **Settings › Logins › + Add a login**.

- **Admin**: sees everything, including disciplinary records.
- **Staff**: can add and edit member records. Cannot see disciplinary records.

If someone forgets their password, an Admin can set a new one in Settings. You can also use the Sheet menu: **Church 201 › 2. Create or reset a login**.

## When you change the code later

If you already set up the earlier version, paste the new `Code.gs` and `App.html` over the old ones (Form.html is unchanged). Save, reload the Sheet, and run **Church 201 › 4** once. Google will ask for permission again, which is normal. Then publish a new version as described below.


After you paste in new code, go to **Deploy › Manage deployments**. Click the ✏️ pencil, set **Version** to **New version**, then click **Deploy**. Your links stay the same.

## Restoring from a backup

Each backup includes a full Google Sheet copy in Drive › Church 201 Files › Backups. To restore:

1. Open the backup copy.
2. Copy the rows you need back into the main Sheet's tabs.

If the whole Sheet is lost, use the backup copy as the new main Sheet. Then repeat Steps 2 to 5 on it.

## Data privacy (RA 10173)

- The form asks for consent before anything is saved, and records the date of consent.
- Keep the Google Sheet and the Drive folder **unshared**.
- Use a strong password for the church Google account and turn on 2-Step Verification.
- Downloaded backups and PDFs contain personal information. Store them safely and delete old copies you no longer need.
- If a member asks to see, correct or delete their record, you can do it from their profile.
