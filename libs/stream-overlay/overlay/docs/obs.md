# OBS Configuration

Each overlay widget is provided as an independent browser source
with a transparent background.

## Development

Start the UI and its backend dependency from the workspace root.

```bash
npx nx serve stream-overlay-ui
```

## Browser Sources

Add a separate Browser source in OBS Studio for each widget.

| Widget        | Browser Source URL                            | Recommended Size |
| ------------- | --------------------------------------------- | ---------------- |
| Stream Header | `http://localhost:4220/overlay/header`        | 640 × 128        |
| Current Paint | `http://localhost:4220/overlay/current-paint` | 480 × 144        |
| Webcam Frame  | `http://localhost:4220/overlay/webcam-frame`  | 320 × 240        |
| Scene Frame   | `http://localhost:4220/overlay/scene-frame`   | 1920 × 1080      |

These URLs assume that OBS Studio and the application run
on the same machine.

For a hosted UI, replace the origin and configure the web server
to serve the Angular entry point for direct widget URLs.

## Configuration

- Adjust widget dimensions to accommodate longer text.
- Match the webcam frame to the cropped webcam aspect ratio.
- Match the scene frame to the OBS base canvas.
- Place the webcam frame above the webcam source.
- Group the webcam and its frame for synchronized positioning
  and scaling.

All widgets provide transparent backgrounds without additional
OBS-specific CSS.

Replace legacy `/overlay` browser sources with individual widget URLs.

## Connectivity

Live widgets connect to `ws://localhost:3000/ws`.

- Stream Header receives the current stream title and subtitle.
- Current Paint receives paint selections from the dashboard
  and Stream Deck.
- Webcam Frame and Scene Frame are static.

Each loaded live widget maintains its own WebSocket connection.

## Performance

OBS keeps hidden browser sources loaded unless
**Shutdown source when not visible** is enabled.

Monitor CPU usage, memory consumption and rendering lag
when adding or modifying browser sources.

## Verification

- Verify transparent backgrounds and correct dimensions.
- Check for scrollbars and clipped text.
- Move, scale and toggle each source independently.
- Verify webcam frame alignment.
- Update the stream title and subtitle in the dashboard.
- Select and clear paints using the dashboard and Stream Deck.
- Refresh live widgets and verify backend state synchronization.
- Compare resource usage using identical scene and stream settings.
