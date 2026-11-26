# LinguaFlow architecture

```mermaid
flowchart TD
  Student --> Web[React Web]
  Student --> Mobile[React Native / Expo]
  Web --> API[Django REST API]
  Mobile --> API
  API --> DB[(PostgreSQL)]
  API --> Tutor[Python AI Tutor service]
  Tutor --> Provider[OpenAI-compatible API]
  API --> Storage[S3 / media storage]
  API --> Admin[Django Admin]
  API --> Docker[Docker Compose]
  Docker --> K8s[Kubernetes manifests]
  K8s --> AWS[AWS deployment target]
```

## Data model
- User: Django auth user.
- Lesson: CEFR level, title, learning notes, exercises.
- VocabularyWord: word, translation, example, level.
- Exercise: multiple-choice question, options, correct answer and explanation.
- ExerciseAttempt: submitted answer and correctness.
- UserProgress: completion and best score by learner and lesson.

## API
| Method | Path | Purpose | Authentication |
|---|---|---|---|
| GET | `/api/health/` | Health check | Public |
| POST | `/api/auth/register/` | Create user and token | Public |
| POST | `/api/auth/login/` | Obtain token | Public |
| GET | `/api/lessons/` | Published lessons | Public |
| GET | `/api/vocabulary/` | Vocabulary | Public |
| GET | `/api/exercises/` | Exercise list | Public |
| POST | `/api/exercises/{id}/submit/` | Submit answer | Token |
| GET | `/api/progress/` | Learner progress | Token |
| POST | `/api/tutor/chat/` | Ask tutor | Token |

## Security
Use strong secrets, HTTPS, restricted `ALLOWED_HOSTS` and CORS, least-privilege IAM, private database subnets and secret management. Demo credentials are for local development only.

- LearningResource: attached lesson file; stored locally by default or in private S3 when `USE_S3=1` and AWS settings are configured.

## Roles and teacher content management
- Learner: reads published lessons/vocabulary, submits exercises, views own progress and uses tutor.
- Teacher: `Teachers` auth group; can create/edit/publish/delete lessons, exercises and vocabulary through protected `/api/teacher/` endpoints.
- Admin: Django `is_staff` / superuser; also allowed to use Teacher Studio.
- AI Tutor receives recent conversation history and published lesson notes/vocabulary for the selected CEFR level as context. This is retrieval/context injection, not model fine-tuning.
