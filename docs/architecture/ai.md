# AI (planned)

Not implemented. Features: [roadmap P1](../roadmap/p1-ai.md).

```
React → Tauri IPC → Rust
  ├─ notify (watcher per open vault)
  ├─ sqlx (SQLite per vault)
  ├─ LanceDB (.vault/embeddings.lance)
  └─ reqwest → Ollama at localhost:11434
       ├─ nomic-embed-text (~270MB)
       ├─ phi-3-mini (~2.3GB) or mistral-7b (~4.1GB)
       └─ whisper-base (~145MB)
```

- Check `settings.ai_backend` before any call: `local` uses Ollama, `cloud` uses the user's API key, `off` hides AI UI. The setting does not exist yet.
- Never hardcode a model name; read it from settings.
- Detect VRAM on first launch and recommend models.
- Mobile replaces Ollama with direct HTTPS to the configured cloud API.
