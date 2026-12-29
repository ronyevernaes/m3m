# Telegram bridge (planned, premium)

Not implemented. Shares the [sync](sync.md) infrastructure and encryption.

```
Telegram app (text, voice, image)
  → Bot API (@m3mBot) → webhook
  → Cloudflare Worker: chat_id → user_id → vault_id (R2), encrypt,
    queue telegram/{user_id}/{vault_id}/{ulid}
  → desktop drains on next sync connection: decrypt, write to vault inbox/
  → watcher → index → AI pipeline
```

## Onboarding

1. Settings → Connect Telegram.
2. Choose the destination vault (default: active).
3. The app generates a one-time code; the user sends it to `@m3mBot`.
4. The Worker stores the `chat_id ↔ user_id ↔ vault_id` mapping and confirms.

## Incoming payloads

| Type | Processing |
|---|---|
| Text | `inbox/YYYY-MM-DD-HH-MM.md` with `source: telegram` |
| Voice | queued as `.ogg`, transcribed by local Whisper on the desktop |
| Image | saved to vault assets, sent to the smart paste pipeline |
| Document | saved to vault assets, linked from an inbox note |

Payloads queue in R2 while the desktop is offline, for up to 30 days.
