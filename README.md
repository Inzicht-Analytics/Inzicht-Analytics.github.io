# Inzicht Analytics site

The public site for Inzicht Analytics, served by GitHub Pages from the `main` branch at https://inzicht-analytics.github.io/.

It is a static site: `index.html`, the compiled stylesheet `assets/site.css` and images in `assets/img/`. GitHub Pages serves these files as they are, with no build on deploy.

| Path | What it is |
| --- | --- |
| `index.html` | The whole page: text, figures, booking form, scripted chat and scripts |
| `src/site.css`, `tailwind.config.js` | The style source and the design tokens |
| `assets/site.css` | The compiled styles. Generated and committed; do not edit by hand |
| `assets/img/`, `assets/Belinda_Kennedy_CV.pdf` | Images and the CV the page links to |
| `.claude/skills/run-inzicht-analytics-site/` | A headless-browser driver for checking the page, and how to use it |

## Preview

Open `index.html` in a browser. There is nothing to install unless you change styles.

**The booking form is live even in a local preview:** sending it creates a real enquiry.

## Changing the page

The styles are Tailwind CSS, compiled ahead of time into `assets/site.css`. If you only change text, just edit `index.html`. If you add or change Tailwind classes, rebuild the CSS and commit it:

```sh
npm install
npm run build    # or: npm run watch, while editing
```

Design tokens (colours, type scale, spacing) live in `tailwind.config.js`.

## Booking form

The scope-call form posts to the n8n workflow "Inzicht: enquiry capture" at `ENQUIRY_URL` near the bottom of `index.html`. The workflow stores the enquiry in the n8n table "Inzicht enquiries", emails Belinda and drafts a reply. If the form cannot be sent, it opens the visitor's email app with their answers filled in, addressed to `CONTACT_EMAIL`. It gives up on a send after 10 seconds. The hidden `website` field is a trap for bots.

## "Ask about my background" chat

The chat is scripted, not AI. Its answers are in `FACTS` and the questions they match are in `PATTERNS`, both near the bottom of `index.html`. When experience, availability or project details change on the page, update `FACTS` too.
