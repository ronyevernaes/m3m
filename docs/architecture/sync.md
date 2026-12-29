# Sync (planned)

Not implemented. Features: [roadmap P2](../roadmap/p2-sync-capture.md).

- **Bring your own storage (free):** vault change → Automerge diff → libsodium encrypt → write to S3, Dropbox or iCloud → other devices poll, decrypt and apply.
- **Managed (premium):** same scheme with a Cloudflare Worker WebSocket relay instead of polling. R2 stores encrypted snapshots for new devices. The server never sees plaintext.
- **Encryption:** Argon2id(passphrase) → 32-byte key → `crypto_secretbox_easy`. The key never leaves the device. No passphrase recovery; a recovery key is exported at setup.
- **Per vault:** each vault has its own method, passphrase and config in `.vault/settings.json`, or no sync.
