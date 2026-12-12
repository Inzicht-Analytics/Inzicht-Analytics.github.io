# Inzicht Analytics site

The public site for Inzicht Analytics, served by GitHub Pages from the `main` branch at https://inzicht-analytics.github.io/.

It is a static site: `index.html`, the compiled stylesheet `assets/site.css`, images in `assets/img/`, and the interactive prototypes in `prototypes/`. GitHub Pages serves these files as they are, with no build on deploy.

## Changing the page

The styles are Tailwind CSS, compiled ahead of time into `assets/site.css`. If you only change text, just edit `index.html`. If you add or change Tailwind classes, rebuild the CSS and commit it:

```sh
npm install
npm run build    # or: npm run watch, while editing
```

Design tokens (colours, type scale, spacing) live in `tailwind.config.js`.

## Booking form

The scope-call form opens the visitor's email app with their answers filled in, addressed to the email in `CONTACT_EMAIL` near the bottom of `index.html`. Nothing is stored or sent by the site itself.
