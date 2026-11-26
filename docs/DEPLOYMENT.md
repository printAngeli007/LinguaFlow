# Deployment and evidence

## Docker Compose
From repository root:
```bash
docker compose up --build
```
Open web `http://localhost:8080`, API health `http://localhost:8000/api/health/`, admin `http://localhost:8000/admin/`.
Demo login: `demo` / `LearnEnglish123!`.

## Kubernetes
1. Build and push backend and frontend images to a registry.
2. Replace `ghcr.io/your-org/...` in Kubernetes manifests.
3. Replace example secrets; create production secrets outside Git.
4. Enable Kubernetes in Docker Desktop or use a cluster.
5. Apply namespace, config, database, backend, frontend YAML in order.
6. Verify with:
```bash
kubectl get all -n linguaflow
kubectl logs deployment/backend -n linguaflow
```
For local Docker Desktop, access frontend through the configured NodePort if supported by the cluster setup.

## AWS
Read `infra/aws/README.md`. Review pricing, region, networking and permissions before provisioning. Terraform does not automatically deploy ECS/Fargate or App Runner.

## Suggested screenshots
- GitHub repo and commit history.
- React dashboard in browser.
- Lesson and checked exercise.
- AI Tutor response; `ai` mode requires a configured AI API key.
- Docker Compose containers.
- Kubernetes `kubectl get all -n linguaflow`.
- Actual AWS resources after successful deployment.
