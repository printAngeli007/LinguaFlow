# LinguaFlow local AI timeout fix

The Ollama request is synchronous. On slower local hardware, Qwen3 may take longer than Gunicorn's default 30-second worker timeout. This patch raises Gunicorn and Nginx API proxy timeouts to 600 seconds.

## Apply on Windows
1. Stop the running containers with `docker compose down` (do NOT use `-v`).
2. Extract this patch over the existing `Super_project` folder so these files replace the matching files inside `LinguaFlow`:
   - `docker-compose.yml`
   - `backend/Dockerfile`
   - `frontend/nginx.conf`
3. Rebuild and restart: `docker compose up -d --build backend frontend`.
4. Check logs: `docker compose logs --tail 100 backend`.
5. Keep the Ollama `serve` window running and retry AI Tutor.

This does not delete or recreate the PostgreSQL volume. Do not run `docker compose down -v`.
