# Inzicht Analytics site

The public site for Inzicht Analytics, served by GitHub Pages from the `main` branch at https://inzicht-analytics.github.io/.

It is a static site: `index.html`, the compiled stylesheet `assets/site.css` and images in `assets/img/`. GitHub Pages serves these files as they are, with no build on deploy.

## Changing the page

The styles are Tailwind CSS, compiled ahead of time into `assets/site.css`. If you only change text, just edit `index.html`. If you add or change Tailwind classes, rebuild the CSS and commit it:

```sh
npm install
npm run build    # or: npm run watch, while editing
```

Design tokens (colours, type scale, spacing) live in `tailwind.config.js`.

## Booking form

The scope-call form posts to the n8n workflow "Inzicht: enquiry capture" at `ENQUIRY_URL` near the bottom of `index.html`. The workflow stores the enquiry in the n8n table "Inzicht enquiries", emails Belinda and drafts a reply. If the form cannot be sent, it opens the visitor's email app with their answers filled in, addressed to `CONTACT_EMAIL`. The hidden `website` field is a trap for bots.
