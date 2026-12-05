# Echo Development site: how to put it online (free)

You'll use **GitHub** to hold the files and **Vercel** to run the website. Both are free. It takes about 15 minutes.

## What's in this folder

- `index.html`: the website itself
- `api/`: the small server bits (downloads, reviews, admin login, uploads, Discord webhook)
- `package.json`: tells Vercel what it needs to install

Don't rename or move anything.

---

## Step 1: Put the files on GitHub

1. Go to **github.com** and make a free account (skip this if you already have one).
2. Click the **+** in the top right, then **New repository**.
3. Name it something like `echo-site`. You can set it to **Private**. Click **Create repository**.
4. On the next page, click the link that says **"uploading an existing file"**.
5. Unzip `echo-site.zip` on your computer. Open the folder, select **everything inside it** (`index.html`, `package.json`, `README.md` and the `api` folder) and drag it all into the GitHub page.
6. Scroll down and click **Commit changes**.

Check that you can see the `api` folder on GitHub with the `.js` files inside it.

## Step 2: Put it on Vercel

1. Go to **vercel.com** and click **Sign Up**. Choose **Continue with GitHub** and pick the free **Hobby** plan.
2. Click **Add New… → Project**.
3. Find your `echo-site` repo in the list and click **Import**.
   (If it isn't listed, click **Adjust GitHub App Permissions** and let Vercel see that repo.)
4. Leave every setting as it is and click **Deploy**.
5. After about a minute you'll get a link like `echo-site.vercel.app`. The site won't load plugins yet. That's normal until steps 3 and 4 are done.

## Step 3: Add storage (for plugins, downloads and reviews)

In your project on Vercel, open the **Storage** tab.

**File storage (your .jar files and banners):**
1. Click **Create Database**, then choose **Blob**, then **Continue**.
2. Name it `echo-files` and click **Create**. Make sure it's **connected** to your `echo-site` project (tick all environments).

**Database (downloads, reviews and plugin info):**
1. Click **Create Database** again. Under Marketplace, choose **Upstash** and then **Redis** (Upstash for Redis).
2. Pick the **Free** plan and any region near you, then click **Create**.
3. Connect it to your `echo-site` project.

Vercel adds the secret keys for both of these automatically, so you don't copy anything.

## Step 4: Set your admin password and Discord webhook

1. In your project, go to **Settings → Environment Variables**.
2. Add these two, with **All Environments** ticked:

| Key | Value |
|---|---|
| `ADMIN_PASSWORD` | a strong password only you know (this is how you log in to upload) |
| `DISCORD_WEBHOOK` | your Discord webhook link (see below). Reviews, new plugins and new versions get posted here |
| `NEW_PLUGIN_WEBHOOK` | optional: a second webhook if you want new plugins and updates in a different channel, like a public #releases |

**To get a Discord webhook:** in your Discord server, open the channel's settings (⚙️) and go to **Integrations → Webhooks → New Webhook**. Click **Copy Webhook URL**.

Never share the webhook link or your admin password with anyone.

## Step 5: Redeploy so the changes kick in

1. Go to the **Deployments** tab.
2. Click the **⋯** on the top deployment, then **Redeploy**, and confirm.

## Step 6: Use it

1. Open your site (`echo-site.vercel.app`).
2. Scroll to the bottom and click **Admin**. Type your `ADMIN_PASSWORD`.
3. The blue **+ Upload** button appears at the top. Upload your plugin `.jar` (up to 100 MB), add a description and a banner if you want, and press **Publish**.
4. To post a new version later, open the plugin and click **Post update / new file**.

Every review that someone posts now shows up in your Discord channel. Reviews from people who downloaded the plugin get a **✓ Verified download** badge.

---

## Sharing a plugin in Discord

On a plugin page, click **Copy link for Discord**. The link looks like `your-site.vercel.app/p/echoadvent-ab12`. When you paste it in Discord, it shows a preview card with the plugin's main photo.

## Optional: use your own domain

In your Vercel project, go to **Settings → Domains** and type your domain (for example `echodev.xyz`). Vercel shows you which DNS records to add at the place you bought the domain.

## Changing the site later

Edit the file on GitHub (click it, then the pencil icon) and click **Commit changes**. Vercel puts the new version online by itself within about a minute.

## If something isn't working

- **"Couldn't load the plugins"**: the Redis database isn't connected. Redo Step 3, then Step 5.
- **"ADMIN_PASSWORD isn't set"** or **"Wrong password"**: check Step 4, then redeploy (Step 5).
- **Upload fails**: the Blob storage isn't connected. Redo Step 3, then Step 5.
- **No Discord messages**: check that the `DISCORD_WEBHOOK` value is the full link, then redeploy.
