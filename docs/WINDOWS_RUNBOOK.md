# Windows runbook — LinguaFlow

## 1. Open the project
1. Extract `LinguaFlow_FullStack_MVP.zip`.
2. Open the extracted `LinguaFlow` folder in VS Code (the folder that contains `docker-compose.yml`).
3. Open Terminal → New Terminal.
4. Confirm the folder:
```powershell
pwd
dir
```
You should see `docker-compose.yml`, `.env.example`, `backend`, `frontend`, `mobile`, `infra`.

## 2. Create environment file
```powershell
Copy-Item .env.example .env
```
For the local demo, the values in `.env` are enough to start. Before public deployment, replace all sample secrets.

## 3. Start the full web app
Make sure Docker Desktop says Engine running, then run from the project root:
```powershell
docker compose up --build
```
First build downloads dependency packages and images, so it can take some time.

Open:
- Web application: http://localhost:8080
- API health: http://localhost:8000/api/health/
- Django Admin: http://localhost:8000/admin/

Demo learner:
- Username: `demo`
- Password: `LearnEnglish123!`

Create an admin user in a second terminal:
```powershell
docker compose exec backend python manage.py createsuperuser
```

Stop the stack with `Ctrl+C`, then:
```powershell
docker compose down
```
Do not use `docker compose down -v` unless you intentionally want to delete the PostgreSQL data volume.

## 4. What to demonstrate
1. Dashboard loads course lessons and vocabulary.
2. Sign in using the demo account.
3. Open a lesson and submit a quiz answer.
4. Open Progress and show the saved score.
5. Open AI Tutor and ask a grammar question. Without an API key, the mode is `demo`; with `OPENAI_API_KEY`, it attempts a real model request.
6. In Django Admin, create a lesson and upload a Learning Resource.

## 5. Mobile app
Node.js 22.13+ is required for the selected Expo SDK 58 toolchain.
```powershell
cd mobile
npm install
npx expo start
```
For Android emulator, `10.0.2.2` routes to the host computer. For a real phone, change `API_BASE_URL` in `mobile/App.js` to your computer's LAN IPv4 address and keep both devices on the same Wi-Fi network.

## 6. GitHub
Create an empty repository named `linguaflow-platform` on GitHub (do not add a README or license from the website because those already exist here). In the project root:
```powershell
git init
git add .
git commit -m "Initial LinguaFlow platform"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/linguaflow-platform.git
git push -u origin main
```
After the first push, open the repository's Actions tab and check the CI workflow.

## 7. Deployment limits to remember
- Docker Compose runs the local web MVP with PostgreSQL.
- Kubernetes images must be built and pushed to a registry; replace the sample image paths in the manifests first.
- AWS Terraform provisions its declared AWS resources only. The application still needs ECS/Fargate or App Runner deployment and IAM/network configuration.
- AWS charges may apply. Review the plan and budget before `terraform apply`.


## Teacher Studio and AI Tutor

After rebuilding the backend, sign in to the web app as `teacher` / `TeachEnglish123!`. The Teacher Studio menu appears for members of the Django `Teachers` group or staff users. Use it to create a lesson, add at least one exercise and vocabulary item, then verify the published lesson in the learner catalog.

For model-generated tutor replies, add a valid provider API key to `.env` on the `OPENAI_API_KEY` line and check model/base URL settings. Rebuild only the backend with `docker compose up -d --build backend`. Never paste the key into source code or GitHub. Without a key, demo mode remains available.
