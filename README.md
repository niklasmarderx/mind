# mind

**Local semantic memory for your AI ecosystem.** `mind` indexes your markdown notes with [Ollama](https://ollama.com) embeddings, stores them in SQLite, and exposes semantic search via CLI, REST API, and MCP — so your AI tools get smarter the more you research.

Part of the [glow](https://github.com/niklasmarderx/glow) ecosystem · powered by [Ollama](https://ollama.com) · uses [nomic-embed-text](https://ollama.com/library/nomic-embed-text)

```
mind index                    # embed all notes → SQLite
mind search "async rust"      # semantic search (not keyword!)
mind serve                    # REST API + MCP server + file watcher
mind status                   # show index stats
```

## Why

Claude forgets everything after a session. `mind` doesn't. Every note you save via `glow research` is indexed and searchable — so the next time you research a related topic, `mind` knows what you already know.

## Install

```sh
git clone https://github.com/niklasmarderx/mind
cd mind
npm install
npm run build
npm link        # makes `mind` available globally
```

**Requires:** [Ollama](https://ollama.com) running locally (`ollama serve`). `mind` auto-pulls `nomic-embed-text` on first run.

## Commands

### `mind index`
Scans your notes directory, embeds each note, and stores vectors in SQLite. Skips unchanged files. Removes deleted files from the index.

```sh
mind index
mind index --dir ~/my-notes
```

### `mind search <query>`
Semantic search using cosine similarity. Finds conceptually related notes even if they don't share keywords.

```sh
mind search "async runtime"         # finds Rust async notes
mind search "component interop"     # finds WebAssembly notes
mind search "query" --limit 10
```

### `mind serve`
Starts the REST API (default port 7000) and watches the notes directory for changes.

```sh
mind serve
mind serve --port 8000 --dir ~/notes

# MCP mode (for Claude Code / rune integration):
mind serve --mcp
```

### `mind status`
Shows how many notes are indexed and when they were last updated.

## REST API

| Endpoint | Method | Body | Description |
|---|---|---|---|
| `/status` | GET | — | Index stats |
| `/search` | POST | `{query, limit?}` | Semantic search |
| `/index` | POST | — | Trigger reindex |
| `/notes` | GET | — | List all indexed notes |

## MCP Integration

Add to your MCP config (Claude Code, rune, etc.):

```json
{
  "mcpServers": {
    "mind": {
      "command": "mind",
      "args": ["serve", "--mcp"]
    }
  }
}
```

**MCP tools exposed:**
- `search_notes(query, limit)` — semantic search
- `get_note(path)` — full note content
- `list_notes()` — all indexed notes

## glow Integration

`mind` integrates seamlessly with [glow](https://github.com/niklasmarderx/glow):

```sh
glow mind search "rust async"
glow mind index
glow mind serve
glow mind status
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `MIND_DB_PATH` | `~/.local/share/mind/mind.db` | SQLite database path |
| `MIND_OLLAMA_URL` | `http://localhost:11434` | Ollama API URL |
| `MIND_EMBED_MODEL` | `nomic-embed-text` | Embedding model |
| `MIND_PORT` | `7000` | REST API port |
| `GLOW_NOTES_DIR` | `~/notes/research` | Notes directory |

## License

MIT
