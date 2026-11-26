# Course coverage — LinguaFlow

| Course | Implemented area | Evidence for demonstration |
|---|---|---|
| Розробка вебдодатків з використанням Python | Django REST API, auth, lessons, vocabulary, quiz checking, progress, admin | API endpoints, Django Admin, PostgreSQL data |
| Командний проєкт з веброзробки | React SPA integrated with backend API | Browser demo, README, GitHub history, CI workflow |
| Створення AI додатків з Python | AI Tutor endpoint with CEFR level context and external model integration | Tutor request/response; `mode=ai` when API key is configured |
| Розробка мобільних додатків на React Native | Expo mobile client uses the same backend API | Expo app screens and API connection |
| Контейнеризація та оркестрація додатків: Docker, Kubernetes | Backend, frontend and database Docker services; Kubernetes Deployments, StatefulSet, Services, PVC, ConfigMap and Secret | `docker compose ps`, `kubectl get all -n linguaflow` |
| Створення хмарних рішень з AWS | Terraform starter for ECR, private S3, security group and RDS PostgreSQL; app hosting deployment guide | Terraform plan/apply and actual AWS console resources, once provisioned |
| Fintech | Not included in this platform | Separate project, as agreed |

## Important assessment note

This mapping identifies where each course is represented in the codebase. It does not claim that AWS resources, a public cloud deployment, Kubernetes cluster, or a live AI provider have already been provisioned. These require the student's own accounts, credentials, local tools and deployment steps. A demo fallback is provided for the tutor so the application can still be demonstrated without an external AI key.

Teacher role: users in the Django `Teachers` group or with `is_staff=True` can access Teacher Studio to create/edit/publish lessons and add exercises and vocabulary.
