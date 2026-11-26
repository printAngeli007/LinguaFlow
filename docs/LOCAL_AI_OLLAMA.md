# LinguaFlow local AI Tutor (Ollama)

The AI Tutor calls the Ollama server running on the Windows host. It uses the locally downloaded `qwen3:4b` model and does not require an OpenAI API key or paid per-request API calls.

## Windows / Ollama

Keep Ollama running with `OLLAMA_HOST=0.0.0.0:11434`. Check from Windows CMD:

```cmd
curl.exe http://localhost:11434/api/tags
```

The response should list `qwen3:4b`.

## Project `.env`

Append (do not replace the file) these settings to the existing `.env` beside `docker-compose.yml`:

```env
OLLAMA_ENABLED=1
OLLAMA_BASE_URL=http://host.docker.internal:11434
OLLAMA_MODEL=qwen3:4b
OLLAMA_NUM_CTX=4096
OLLAMA_TIMEOUT=300
```

`host.docker.internal` is how Docker Desktop containers reach a service on the Windows host.

## Apply and restart

From the project root, run:

```cmd
docker compose up -d --build backend frontend
docker compose logs --tail 80 backend
```

The PostgreSQL data volume is not deleted by these commands. Do not run `docker compose down -v`.

## Verify in the app

1. Open `http://localhost:8080` and sign in.
2. Open AI Tutor and ask: `Explain Present Simple in Ukrainian with three examples.`
3. The assistant message should show `Local AI · qwen3:4b`, not `demo response`.
4. Try: `Correct this sentence: She go to school every day.`

The backend includes up to six published lessons and 25 vocabulary items for the selected CEFR level in the tutor's context. New teacher-published content will be included in subsequent AI requests.

## Troubleshooting

- `ollama_unavailable`: check `curl.exe http://localhost:11434/api/tags`, keep the `ollama serve` window open, and confirm the server is listening on `0.0.0.0:11434`.
- `ollama_error`: make sure `.env` contains exactly `OLLAMA_MODEL=qwen3:4b` and `qwen3:4b` appears in `/api/tags`.
- Slow first answer: the first request loads the model. With a 2 GB GPU, some model work may run in system RAM/CPU. Close unnecessary apps if memory is tight.
- If memory pressure is too high, change only `OLLAMA_MODEL=qwen3:1.7b` after pulling that model.

## Network safety

Ollama's local API does not require authentication. Binding it to `0.0.0.0` allows Docker Desktop to reach it, but can also make it reachable from other devices on the same network depending on Windows Firewall. Do not expose port `11434` to the public internet, do not configure router port-forwarding for it, and keep firewall access limited to trusted local/private access.
