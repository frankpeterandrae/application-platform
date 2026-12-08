# NFC Paint Selection

## Overview

The Stream Overlay application supports selecting paints by scanning NFC tags attached to paint containers.

NFC-based paint selection uses the same paint selection mechanism as the dashboard and the Stream Deck integration. No separate OBS integration is required.

### Supported hardware

- ACS ACR1552U NFC reader
- NTAG213 NFC tags (13.56 MHz)
- A PC/SC-compatible operating system
- Windows as the tested operating environment

The integration uses the `nfc-pcsc` Node.js package to communicate with the reader through the operating system's PC/SC interface.

Only the factory-assigned UID of each NFC tag is used. No data is written to the physical tag.

## Installation

1. Connect the ACS ACR1552U to the computer.
2. Ensure that the appropriate PC/SC drivers are installed.
3. Install the workspace dependencies using `npm ci`.
4. Attach the NFC tags to the paint containers.

The NFC tags may be attached to the side or bottom of a paint container, depending on the available space and reading reliability.

Multiple NFC tags can be associated with the same paint.

## Configuration

NFC integration is optional and disabled by default unless explicitly enabled through environment variables.

For local development, the configuration can be placed in:

`apps/stream-overlay-server/.env.local`

```dotenv
NFC_ENABLED=true
NFC_READER_NAME=PICC
```

| Variable          | Default | Description                                             |
| ----------------- | ------- | ------------------------------------------------------- |
| `NFC_ENABLED`     | `false` | Enables the NFC integration.                            |
| `NFC_READER_NAME` | `PICC`  | Case-insensitive substring used to identify the reader. |

The ACS ACR1552U exposes multiple reader interfaces. The contactless PICC interface is used for NFC tag detection. SAM interfaces are ignored.

Only one matching reader is active at a time.

Restart the Stream Overlay Server after changing the configuration.

### Disabling NFC

```dotenv
NFC_ENABLED=false
```

Disabling the NFC integration does not remove existing tag associations. Manual paint selection and Stream Deck integration remain available.

## Hardware diagnostics

The repository provides a standalone NFC probe for testing the reader independently of the Stream Overlay Server.

Run the following command from the workspace root:

```bash
npx tsx tools/nfc-probe.ts
```

The probe displays detected readers, scanned tag UIDs, tag removal events, reader disconnections and errors.

Example output:

```text
Waiting for NFC card...
Reader ACS ACR1552 1S CL Reader PICC 0 detected.
Card detected: 0431D66DD72A81 (TAG_ISO_14443_3)
```

The exact reader name and card type depend on the connected hardware and tag.

Close the probe before starting normal operation if it interferes with access to the reader.

## Starting the server

```bash
npx nx serve stream-overlay-server
```

The server prepares the paint database before starting.

The NFC reader is initialized automatically when NFC integration is enabled.

A missing reader or an NFC initialization error does not prevent normal paint selection through the dashboard or Stream Deck.

## Reader status

The dashboard footer displays the current NFC reader status.

| Status       | Description                                                        |
| ------------ | ------------------------------------------------------------------ |
| Disabled     | NFC integration is disabled.                                       |
| Disconnected | NFC integration is enabled, but no matching reader is connected.   |
| Connected    | A matching NFC reader is available.                                |
| Error        | An NFC-related error occurred.                                     |
| Unavailable  | The dashboard cannot determine the current server-side NFC status. |

The status is synchronized through the existing WebSocket connection.

## Normal operation

Hold a previously associated NFC tag near the reader.

The server resolves the tag UID to a paint and selects that paint through the existing PaintSelectionService. The selected paint is propagated to the overlay through the `paint.changed` WebSocket event.

A tag that remains near the reader does not continuously trigger paint selections. Remove the tag and scan it again to select the same paint again.

Unknown tags are ignored during normal operation. They do not change the selected paint, create an association or display a warning in the dashboard.

Manual paint selection and Stream Deck integration remain available.

## Managing NFC associations

Open the Paint Editor in the dashboard.

Paints with at least one NFC association are marked with an NFC icon. The NFC filter can be combined with the existing catalog filters.

Available filter options are:

- All paints
- Paints with NFC associations
- Paints without NFC associations

When association data is unavailable, the application does not classify paints as having no NFC associations.

### Learning mode

Open the editing dialog of an existing paint.

The NFC learning mode is requested automatically when the dialog is opened and a backend connection is available.

The dialog displays the assigned NFC tags and the server-confirmed learning state.

New, unsaved paints cannot receive NFC associations. Save the paint first and reopen its editing dialog.

While learning mode is active, automatic NFC-based paint selection in the overlay is suppressed. Manual paint selection and Stream Deck integration remain available.

### Assigning a new tag

1. Open the editing dialog of the desired paint.
2. Verify that learning mode is active.
3. Hold the NFC tag near the reader.
4. The tag is assigned automatically if no association exists.

The assigned UID appears in the NFC tag list.

Multiple tags can be assigned to the same paint without closing the editing dialog.

### Scanning an already assigned tag

If the scanned tag is already associated with the paint currently being edited, the association remains unchanged.

An informational notification confirms that the tag is already assigned.

### Reassigning a tag

If the scanned tag belongs to another paint, a confirmation dialog displays the previous and new paint.

Confirm the operation to change the association, or cancel it to preserve the existing association.

The server verifies the expected previous paint association to prevent silently overwriting a concurrent change.

### Removing an association

Select the remove action next to an assigned NFC tag and confirm the operation.

Removing an association does not delete the paint or modify the physical NFC tag.

The server rejects the removal if the tag has been reassigned to another paint since the confirmation dialog was opened.

### Persistence

NFC associations are saved immediately after successful creation, reassignment or removal.

They are independent of the paint editing form.

Cancelling the paint editing dialog discards unsaved paint form changes, but does not revert previously completed NFC association operations.

## Learning mode lifecycle

Learning mode is temporary and is not stored in the database, browser storage or application configuration.

It is ended when:

- The paint editing dialog is closed.
- The paint is successfully saved or deleted.
- The editing operation is cancelled.
- The user leaves the Paint Editor.
- The owning WebSocket connection is disconnected.
- The server is restarted.

Closing a nested NFC confirmation dialog does not end the learning mode while the paint editing dialog remains open.

Only the WebSocket client owning the active learning session may modify or stop it. Other clients, including OBS browser sources, cannot take ownership of an existing session.

Concurrent learning requests are rejected.

## Data storage

NFC associations are stored in the SQLite database.

For local development, the database is located at:

`data/stream-overlay.db`

The `paint_nfc_tag` table associates a normalized NFC UID with an existing paint ID.

The database guarantees that:

- Each NFC UID is unique.
- Each association references an existing paint.
- Multiple NFC tags can reference the same paint.
- Deleting a paint removes its associated NFC tags.

Supported UIDs are normalized to uppercase hexadecimal strings.

## Database migration

The NFC database schema is introduced by migration:

`libs/stream-overlay/paint-data-access/src/lib/schema/006_paint_nfc_tag.sql`

To run the database migrations explicitly:

```bash
npx nx run stream-overlay-server:migrate-db
```

## Export and import

NFC associations are included in the existing paint snapshot mechanism.

The association snapshot is stored in:

`libs/stream-overlay/paint-data-access/data/paint_nfc_tag.json`

Changes can be exported manually through the Paint Editor.

Pending changes are also exported during a graceful application shutdown.

An existing database is not automatically overwritten by the snapshot on every server start.

To explicitly import the paint snapshot:

```bash
npx nx run stream-overlay-server:import-db
```

Importing a snapshot can replace existing database associations. Export or otherwise preserve changes before intentionally importing an older snapshot.

## REST API

The NFC integration provides the following endpoints.

| Method | Endpoint                    | Description                                  |
| ------ | --------------------------- | -------------------------------------------- |
| GET    | `/api/nfc/status`           | Retrieves the current NFC reader status.     |
| GET    | `/api/nfc/tags`             | Retrieves all NFC associations.              |
| GET    | `/api/nfc/tags?paintId=...` | Retrieves associations for a specific paint. |
| GET    | `/api/nfc/tags/:uid`        | Retrieves an association by UID.             |
| POST   | `/api/nfc/tags`             | Creates an association.                      |
| PUT    | `/api/nfc/tags/:uid`        | Updates an association.                      |
| DELETE | `/api/nfc/tags/:uid`        | Removes an association.                      |

### Create association

```json
{
	"uid": "0431D66DD72A81",
	"paintId": "citadel:21-03"
}
```

### Update association

```json
{
	"paintId": "citadel:21-04",
	"expectedPaintId": "citadel:21-03"
}
```

The optional `expectedPaintId` protects against concurrent association changes.

### Delete association

```http
DELETE /api/nfc/tags/0431D66DD72A81?expectedPaintId=citadel%3A21-03
```

The optional `expectedPaintId` prevents deleting an association that has since been assigned to a different paint.

### Error handling

| HTTP status | Description                                      |
| ----------- | ------------------------------------------------ |
| 400         | Invalid UID or request payload.                  |
| 404         | Paint or NFC association not found.              |
| 409         | Duplicate UID or conflicting association change. |

## WebSocket protocol

The NFC integration uses the existing `/ws` WebSocket endpoint.

Messages follow the common event and data structure.

### Reader and association events

| Event                | Direction        | Description                                   |
| -------------------- | ---------------- | --------------------------------------------- |
| `nfc.status.get`     | Client to server | Requests the current NFC reader status.       |
| `nfc.status.changed` | Server to client | Reports the NFC reader status.                |
| `nfc.tag.detected`   | Server to client | Reports a detected NFC UID.                   |
| `nfc.tags.changed`   | Server to client | Indicates that NFC associations have changed. |

### Learning events

| Event                       | Direction        | Description                                                       |
| --------------------------- | ---------------- | ----------------------------------------------------------------- |
| `nfc.learning.start`        | Client to server | Starts learning for a paint or changes the owned learning target. |
| `nfc.learning.stop`         | Client to server | Stops the owned learning session.                                 |
| `nfc.learning.get`          | Client to server | Requests the current learning state.                              |
| `nfc.learning.changed`      | Server to client | Reports the server-confirmed learning state.                      |
| `nfc.learning.error`        | Server to client | Reports a rejected learning operation.                            |
| `nfc.learning.tag.detected` | Server to client | Reports a tag detected during learning to the owning client.      |

Learning detections include the target paint ID and learning revision to prevent processing outdated detection events.

## Architecture

The integration is separated into the following responsibilities.

### Server

- `NfcConfig`: NFC configuration.
- `NfcReader`: Reader abstraction.
- `NfcPcscReader`: Native PC/SC integration.
- `NfcService`: Reader status, UID normalization and detection events.
- `NfcLearningService`: Temporary learning session and ownership.
- `NfcPaintSelectionService`: Resolves NFC tags and selects paints.
- `NfcGateway`: WebSocket communication.
- `NfcController`: REST API for NFC associations.
- `PaintNfcTagRepository`: Persistent NFC associations.
- `PaintNfcTagChangesService`: Association change notifications.

### Angular Data Access

- `NfcService`: Reactive reader status and detection events.
- `NfcLearningService`: Server-confirmed learning state.
- `NfcTagApiService`: NFC REST API access.
- `NfcTagService`: Reactive association management and synchronization.

### Dashboard

- `NfcStatusIndicatorService`: Maps NFC status to the shared status indicator.
- `PaintEditorComponent`: Paint catalog and filters.
- `PaintEditorDialogComponent`: Paint creation and editing.
- `NfcTagEditorComponent`: NFC learning and association management.
- `PaintSelectionComponent`: Manual paint selection with NFC association indicators.

## Testing

The NFC integration includes unit and integration tests using mocked readers, repositories, WebSocket connections and HTTP requests.

Run the relevant test suites:

```bash
npx nx test stream-overlay-server --watch=false
npx nx test stream-overlay-data-access --watch=false
npx nx test stream-overlay-dashboard --watch=false
npx nx test shared-ui-theme --watch=false
```

Run the complete affected-project validation before merging changes:

```bash
npx nx affected -t test lint typecheck build --base=main --head=HEAD
```

## Known limitations

- Only one matching NFC reader is active at a time.
- The physical tag UID is used for identification, not authentication.
- NFC tag writing is not supported.
- Unsaved paints cannot receive NFC associations.
- Automatic WebSocket reconnection and state resynchronization are tracked separately in issue #86.
- Half-open WebSocket connections may delay the server-side release of an abandoned learning session until the connection loss is detected.
- Learning mode is not automatically restored after a connection loss.

## Related issues

- #81 – NFC paint selection
- #82 – Decouple automatic database import from server startup
- #83 – Shared status indicator
- #84 – Central notification system
- #86 – Automatic WebSocket reconnection and state synchronization
