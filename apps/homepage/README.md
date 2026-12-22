# Homepage

Personal website with an integrated paint catalogue.

Production: https://frankpeterandrae.de

## Development

```bash
npx nx serve homepage
npx nx build homepage
npx nx test homepage
```

Available at http://127.0.0.1:4200.

## Architecture

- [Homepage Features](../../libs/homepage/homepage-feature) – website content and pages.
- [Colour Rack](../../libs/homepage/colour-rack) – paint catalogue and search.

## Configuration

### Legal Notice

Copy [`impressum.example.json`](impressum.example.json) to `impressum.json`
and replace all placeholders with valid information.

The `additionalInformation` field is optional.

For local development, the file is loaded by the development server and is
excluded from Git and build assets.

The legal notice is available at http://127.0.0.1:4200/impressum.

## Deployment

```bash
npx nx run homepage:build-production
```

The deployment package is generated in `dist/production/`, including the
required web server configuration and SEO assets. The build copies
`robots.txt` and the Google verification file from `public/`. The deployment
scripts generate `.htaccess` and `sitemap.xml` directly in `dist/production/`.

Deployment is handled automatically by GitHub Actions via FTPS.

Before the first deployment, upload the production `impressum.json` separately
to `/html/impressum.json`. The file must be publicly accessible at
https://frankpeterandrae.de/impressum.json.

The file is excluded from automated deployment and can be updated without
rebuilding the application.

The deployment workflow validates the legal notice configuration and verifies
the deployed release version.
