# Field Fetch Autofill

Small Chrome extension that fetches a value from your configured endpoint and fills a target field on the active page.

## Setup

1. Open `chrome://extensions`.
2. Enable Developer Mode.
3. Click **Load unpacked** and select this folder.

## Configure

Open the extension popup and set:
- `Cache URL`
- `Key prefix`
- `Source selector` (example: `#sourceField`)
- `Target selector` (example: `#targetField`)

Click **Save Config**.

## Use

- Fill the source field on your page.
- Click **Fetch and Fill** in popup.
- Optional shortcut: `Ctrl+Space` (`Command+Space` on macOS).

All config is stored locally in `chrome.storage.local`.
