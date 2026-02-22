## Room Binding & Location Tagging

The Q-Hop guest experience now relies on device-level bindings and location tags that are persisted in the backend database. This file summarises the flows that were implemented and the APIs that power them.

### 1. Binding a Device to a Room
- **Trigger**: Guest scans the in-room QR code (`?guest=<token>`).
- **Frontend flow**:
  - The token is posted to `/api/room/bind` along with a generated `deviceId`.
  - Successful responses are cached in `localStorage` (`roomBinding`) so the binding survives reloads.
  - The guest welcome banner and checkout logic reuse the bound guest details.
- **Backend behaviour** (`POST /api/room/bind`):
  - The QR token is decoded and mapped to an active guest record (`db.js` → `getGuestFromToken`).
  - `room_bindings` stores the association between `deviceId`, guest and room.
  - Subsequent calls to `/api/room/bindings/:deviceId` return the same metadata and refresh `last_seen`.

### 2. Retrieving an Existing Binding
- On every app start the frontend requests `/api/room/bindings/:deviceId`.
- If the binding exists it is rehydrated into state and local storage.
- If not found (HTTP 404), the client clears any persisted reference and prompts the user to scan again.

### 3. Location Tagging for Pool / Beach / Public Areas
- **Trigger**: Guest scans a public area QR (`?location=<token>`).
- **Frontend flow**:
  - The token is posted to `/api/location/tag` with the same `deviceId`.
  - The latest location is persisted (`localStorage` key `locationBinding`) and displayed on the Home and Checkout screens.
  - If no location QR is scanned, the UI falls back to the bound room.
- **Backend behaviour**:
  - The QR token is decoded and validated against the seeded `locations` table.
  - `device_locations` keeps only the latest location per device (upsert semantics).
  - `/api/location/device/:deviceId` returns the most recent location so a reload still shows the current spot.

### 4. Order Enforcement
- `POST /api/orders` now requires room bindings for `paymentMethod === "room"`.
- The handler:
  - Looks up the binding with `deviceId`.
  - Rejects room-charge attempts from unbound devices with a 403.
  - Falls back to card-only (`customerType: "walk_in"`) when no binding exists.
  - Appends the latest tagged location to the order so fulfilment staff know where to deliver.

### 5. Frontend UX Highlights
- **Home screen**: Dedicated cards show binding status and the last scanned delivery location, with an option to clear the location.
- **Checkout**:
  - Room charge radio option is disabled when the device is not bound.
  - Delivery location summary section uses either the tagged location or the room number.
  - Orders include the location token so the backend can resolve consistent delivery metadata.

### 6. Data Persistence
- All new persistence lives in `db.js`, powered by `better-sqlite3`. Tables created:
  - `room_bindings` (device ↔ room).
  - `device_locations` (device ↔ latest location).
  - `guests` & `locations` seeds to back sample flows.

### 7. API Summary
| Method & Path | Purpose |
| --- | --- |
| `POST /api/room/bind` | Bind a device to a room using a guest QR token. |
| `GET /api/room/bindings/:deviceId` | Fetch the active binding for a device. |
| `POST /api/room/unbind` | Manually revoke a binding. |
| `GET /api/admin/room-bindings` | Admin list of active room bindings (demo/visibility). |
| `POST /api/location/tag` | Save latest location QR scan for a device. |
| `GET /api/location/device/:deviceId` | Retrieve latest tagged location. |
| `POST /api/orders` | Create order; enforces binding for room charges and attaches location metadata. |

Refer to `server.js` and `public/App.jsx` for exact implementation details. This document should live alongside other documentation in the `docs/` directory to keep documentation grouped as requested.

### 8. Showcase Route
- UI walkthrough page: `/admin/room-binding`
- File: `public/room-binding-showcase.html`
- Purpose: runs bind/get/unbind calls, opens guest UI with `?guest=<token>`, and shows live backend rows from `room_bindings`.
