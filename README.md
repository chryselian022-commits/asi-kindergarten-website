# Arjan Stars International Kindergarten (ASI) Website

A responsive bilingual (English/Arabic) website with five sections/pages, an interactive Google Map embed, and a password-protected media dashboard.

## Included

- Home, Our Location, International Classes, National Classes, and Summer Camp pages
- English/Arabic language switch with LTR/RTL layout
- Responsive layout for phones, tablets, and desktop
- ASI contact details, Facebook page, and Google Maps links
- Photo/video uploads for homepage feature areas, class galleries, and Summer Camp
- Admin sign-in, upload, filter, and delete controls
- Persistent file-backed server sessions, password hashing, login rate limiting, file type and size limits, and security headers

## Requirements

- Node.js 20 or newer
- npm

## Run locally

1. Extract the project ZIP.
2. Open a terminal in the project folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env`.
5. Change `ADMIN_PASSWORD` and `SESSION_SECRET` in `.env`. Use a long, unique password and a random secret of at least 32 characters.
6. Start the website:

   ```bash
   npm start
   ```

7. Open:
   - Public website: http://localhost:3000
   - Admin dashboard: http://localhost:3000/admin

The dashboard uses the username and password set in `.env`.

## Add your official ASI logo

The supplied conversation logo was not available as a mounted project asset during code generation, so the project includes a temporary text-based logo at `public/assets/asi-logo.svg`.

Replace that file with the official logo, or update the `<img>` references in `public/index.html` and `public/admin.html` to the official logo filename. Keep a web-friendly PNG, SVG, or WebP version.

## Upload photos and videos

Sign in to `/admin`, choose the section, add an optional caption, select one or more files, and upload. Media appears automatically in the selected gallery on the public website.

Supported formats: JPG, PNG, WEBP, GIF, MP4, WEBM, MOV. Limit: 100 MB per file, 12 files per upload.

## Before publishing online

This project is a runnable starter deployment, not a hosting account or registered domain. Before public launch:

1. Choose a hosting provider that supports Node.js 20+ and persistent storage.
2. Set `NODE_ENV=production`.
3. Set a strong `SESSION_SECRET` (32+ random characters), `ADMIN_USERNAME`, and a strong `ADMIN_PASSWORD` in the host's environment settings. Do not upload `.env` to a public repository.
4. Set `PUBLIC_ORIGIN` to your HTTPS website origin.
5. Enable HTTPS at the hosting provider / reverse proxy.
6. Ensure `data/` and `public/uploads/` are on persistent storage and included in regular backups.
7. Test the admin login, uploads, deletion, language switch, mobile layout, and map from a phone before sharing the website.
8. Replace the placeholder logo with the official ASI logo and upload real kindergarten photos/videos.

### Generate a strong session secret

You can generate a random secret locally with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Important production notes

- The included JSON media catalogue is suitable for a small initial site. For a larger production deployment or multiple server instances, move media metadata to a managed database and files to object storage.
- Use persistent-disk hosting. Temporary/ephemeral server filesystems can erase uploads on redeploy.
- The app has one administrator account configured through environment variables. Do not share those credentials.
- No visitor-facing contact form or online enrollment/payment workflow is included because no such requirements or registration process were provided.
- Google Fonts are loaded from Google Fonts when an internet connection is available; system fallback fonts are defined.
- The map embed is approximate to the supplied street description; the exact supplied Google Maps link is also provided as the directions link.

## Project structure

```text
asi-kindergarten-website/
├── server.js
├── package.json
├── .env.example
├── README.md
├── data/
│   └── .gitkeep
└── public/
    ├── index.html
    ├── styles.css
    ├── app.js
    ├── admin.html
    ├── admin.css
    ├── admin.js
    ├── assets/
    │   └── asi-logo.svg
    └── uploads/
        └── .gitkeep
```
