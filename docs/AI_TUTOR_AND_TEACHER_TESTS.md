# AI Tutor and Teacher Studio — test plan

## What "AI Tutor training" means in this MVP

The project does not fine-tune model weights. It configures the tutor with a structured teaching prompt and dynamically supplies the active CEFR level, recent chat history, published lesson notes and same-level vocabulary from PostgreSQL. Teacher edits therefore change the learning context used in subsequent tutor requests.

For generated open-ended answers, configure a valid provider API key in `.env`. Without it, the app uses a limited deterministic demo fallback.

## AI Tutor manual checks

1. Select A1 and ask: `Explain the verb to be in Ukrainian.` Expected: beginner-level explanation, examples and one short practice prompt.
2. Ask: `Correct this sentence: She go to school every day.` Expected: correction to `She goes to school every day`, explanation of third-person singular, then a practice question.
3. Ask: `Let's practise ordering coffee.` Expected: a short role-play and one question to continue the conversation.
4. Ask about a lesson added in Teacher Studio. Expected: model uses the published lesson notes when relevant.
5. Switch to B2 and ask for an explanation. Expected: more advanced language and examples than A1.

## Teacher Studio checks

1. Sign in as `teacher` / `TeachEnglish123!`.
2. Confirm `Teacher Studio` appears in the navigation.
3. Create a lesson with title, CEFR level, description and lesson notes.
4. Add at least one exercise. Separate options with `|`, for example `go | goes | going`; the correct answer must match one option.
5. Add a vocabulary word and translation.
6. Confirm the published lesson and word appear in the learner catalog.
7. Sign out and sign in as `demo`; confirm Teacher Studio is not visible and `/api/teacher/lessons/` is forbidden to a learner.

## Suggested evidence for assessment

- Screenshot of Teacher Studio with a newly created lesson.
- Screenshot of that lesson in the learner catalog with an exercise.
- Screenshot of AI Tutor's response showing the `ai response` mode (requires a valid API key) or `demo response` when running offline.
- Backend test output demonstrating teacher-only access checks.
