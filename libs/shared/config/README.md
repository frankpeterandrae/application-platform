# Shared Config

Shared configuration utilities for internationalization
and application feature toggles.

## Development

```bash
npx nx test config
npx nx lint config
npx nx typecheck config
```

## Public API

Import from `@application-platform/config`.

| Export                    | Purpose                                           |
| ------------------------- | ------------------------------------------------- |
| `createTranslocoConfig()` | Create the shared Transloco configuration         |
| `FeatureToggleService`    | Query enabled application features                |
| `FeatureToggles`          | Feature toggle configuration model                |
| `FEATURE_TOGGLES`         | Angular injection token for feature configuration |

## Internationalization

The default Transloco configuration supports English and German.

- Default language: German.
- Automatic rendering updates on language changes.
- Production mode configured by the consuming application.

## Feature Toggles

Applications provide their feature configuration through
the `FEATURE_TOGGLES` injection token.

```typescript
{
    provide: FEATURE_TOGGLES,
    useValue: {
        'starmap.renderer3d': true
    }
}
```

Use `FeatureToggleService.isEnabled()` to query a feature.

Features that are not explicitly configured are disabled by default.
