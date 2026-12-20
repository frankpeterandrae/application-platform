# PHP API

PHP backend for user authentication and shopping list management
using a MySQL database.

## Status

Not currently used in production.

## Development

```bash
npx nx build php-api
```

The build assembles the PHP files and version metadata in
`dist/apps/php-api/`.

## Configuration

- PHP with MySQLi and OpenSSL support.
- MySQL database.
- Database configuration and the `ENCRYPTION_KEY` environment variable.

The existing configuration and credential handling require review
before production use.
