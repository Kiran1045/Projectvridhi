# Vridhi Infra Website

A professional construction company website for **www.vridhiinfra.com**.

## Quick Start

Open the website locally:

```bash
# Option 1: Open index.html directly in your browser

# Option 2: Run a local server (recommended)
npx serve .
# Then visit http://localhost:3000
```

## Admin Panel

Manage projects and site content at:

**http://localhost:3000/admin.html**

| Field | Default |
|-------|---------|
| Password | `vridhi2026` |

Change the password in `js/data-store.js` before going live.

### What you can do in Admin

- **Projects** — Add, edit, delete project photos and details
- **Upload photos** — Upload from computer (max 2 MB) or use image URL
- **Site Settings** — Update phone, email, address, hero text, and stats
- **Export JSON** — Download `projects.json` for backup or deployment

> Admin changes are saved in your browser (localStorage). Use **Export JSON** to back up projects.

## Adding Project Photos

Edit `data/projects.json` to add your real project photos:

```json
{
  "id": 7,
  "title": "Your Project Name",
  "category": "Residential",
  "location": "City Name",
  "year": "2025",
  "description": "Brief description of the project.",
  "image": "images/projects/your-photo.jpg"
}
```

### Steps to add a photo:

1. Copy your project photo into `images/projects/`
2. Add a new entry in `data/projects.json`
3. Set `"image"` to the path: `"images/projects/your-photo.jpg"`
4. Refresh the website

### Categories

Use one of: `Residential`, `Commercial`, `Industrial`, `Institutional`

## Deploying to www.vridhiinfra.com

To make the site live at your domain:

1. **Buy the domain** from GoDaddy, Namecheap, or Google Domains
2. **Choose hosting** — free options:
   - [Netlify](https://netlify.com) — drag & drop the folder
   - [GitHub Pages](https://pages.github.com) — push to a repo
   - [Vercel](https://vercel.com) — connect your repo
3. **Point DNS** — set your domain's A/CNAME records to the hosting provider
4. **Upload files** — deploy the entire `vridhiinfra-website` folder

## Project Structure

```
vridhiinfra-website/
├── index.html          # Main page
├── css/styles.css      # All styling
├── js/main.js          # Interactions & project gallery
├── data/projects.json  # Project photos & details
├── images/projects/    # Your project photos go here
└── README.md
```

## Customization

- **Company details**: Edit contact info in `index.html` (Contact section & Footer)
- **Colors**: Change CSS variables in `css/styles.css` (`:root` section)
- **Hero image**: Update the background URL in `css/styles.css` (`.hero__bg`)
