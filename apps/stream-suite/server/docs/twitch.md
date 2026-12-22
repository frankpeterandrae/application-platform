# Twitch Integration

The server integrates Twitch Helix API features using application
and user access tokens.

## Application Setup

1. Register a confidential application in the
   [Twitch Developer Console](https://dev.twitch.tv/console/apps).
2. Open http://localhost:4220/dashboard/config.
3. Enter the Twitch Client ID and Client Secret.
4. Save the configuration and restart the server.

## Account Authorization

Register the following OAuth redirect URL in the Twitch Developer Console:

```text
http://localhost:3000/api/twitch/config/callback
```

Open the dashboard using `localhost`, select the required permissions
and connect the Twitch account.

Available permissions cover reading and sending chat messages,
as well as follow, subscription and bits alerts.

Reconnecting replaces the existing authorization. Select all permissions
that are still required.

## Configuration Storage

On Windows, configuration and tokens are stored in:

```text
%LOCALAPPDATA%/StreamOverlay/
├── twitch-config.json
└── twitch-tokens.json
```

These files are stored outside the repository and database snapshots.

The configuration file contains the application credentials,
configuration key and optional redirect URI.

For separately hosted dashboards, use the stored `configKey`
when authorization is requested.

For remote OAuth access, use HTTPS and configure `redirectUri`
with the registered public callback URL. The dashboard and callback
must use the same hostname and protocol.

## Environment Variables

Existing deployments may use:

- `TWITCH_CLIENT_ID`
- `TWITCH_CLIENT_SECRET`
- `TWITCH_CONFIG_KEY`
- `TWITCH_TOKEN_FILE`
- `TWITCH_REFRESH_TOKEN`

Stored application credentials and configuration keys take precedence.

Token files must be writable and located in a protected,
persistent directory outside the repository. Use one server instance
per user authorization.

## Backend Integration

Import `TwitchModule` and use `TwitchHelixClient` for Helix API requests.
Select the appropriate application or user token.

The client refreshes rejected access tokens and retries HTTP 401 responses
once. Rate limit handling remains the responsibility of the calling feature.
