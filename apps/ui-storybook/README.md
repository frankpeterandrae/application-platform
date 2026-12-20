# Storybook

Central environment for isolated Angular component development,
interactive documentation, interaction testing and accessibility checks.

Production: https://frankpeterandrae.de/storybook/

## Development

```bash
npx nx run ui-storybook:storybook
npx nx run ui-storybook:build-storybook
npx nx run ui-storybook:test-storybook
```

Available at http://localhost:6006.

Browser-based tests require Chromium:

```bash
npx playwright install chromium
```

## Deployment

```bash
npx nx run ui-storybook:build-production
```

The deployment package is generated in `dist/production-storybook/`
and deployed automatically through GitHub Actions.

## Documentation

- [Story Conventions](docs/story-conventions.md)
- [Storybook Nx Plugin](../../tools/nx-plugins/storybook/README.md)
