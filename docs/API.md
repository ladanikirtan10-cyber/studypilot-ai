# Backend contract

What the frontend expects from FastAPI when `VITE_USE_MOCKS=false`. Paths are relative to `VITE_API_BASE_URL`. JSON uses camelCase, so give Pydantic models `alias_generator=to_camel`.

Response shapes are the interfaces in [`src/types/index.ts`](../src/types/index.ts). The behavior to match is in the demo version of each service in `src/services`.

## Authentication

- Sign-in returns `{ user, accessToken }` and sets an **HttpOnly, Secure, SameSite** refresh cookie.
- The access token is a short-lived JWT. The client keeps it in memory only and sends `Authorization: Bearer <token>`.
- On a 401 the client calls `POST /auth/refresh` once, then retries. If that fails, it goes to sign-in.
- Requests use `credentials: 'include'`. CORS must name the frontend origin and allow credentials. A wildcard will not work.
- Protect `/auth/refresh` and `/auth/logout` against CSRF, for example by checking `Origin`.

## Errors

- `{ "detail": "Message for the student" }` is shown as is.
- FastAPI's standard 422 body is mapped to form fields by the last item of `loc`.

## Endpoints

| Method and path | Body | Returns |
| --- | --- | --- |
| `POST /auth/login` | `email, password` | `AuthSession` |
| `POST /auth/register` | `name, email, password` | `AuthSession` |
| `POST /auth/demo` | | `AuthSession` |
| `POST /auth/refresh` | | `{ accessToken }` |
| `POST /auth/logout` | | 204 |
| `GET, PATCH, DELETE /auth/me` | `Partial<User>` for PATCH | `User`, or 204 for DELETE |
| `POST /auth/password` | `current, next` | 204 |
| `GET /documents` | | `StudyDocument[]` |
| `GET, DELETE /documents/{id}` | | `StudyDocument`, or 204 |
| `POST /documents` | multipart `file, subject` | `StudyDocument` with status `uploaded` |
| `GET, POST /chat/conversations` | `documentIds` for POST | `Conversation[]`, or `Conversation` |
| `PATCH, DELETE /chat/conversations/{id}` | `title` or `documentIds` | 204 |
| `POST /chat/conversations/{id}/messages` | `text, regenerate` | **stream** of `ChatEvent` |
| `PUT /chat/conversations/{id}/messages/{messageId}/feedback` | `value: "up", "down" or null` | 204 |
| `GET /notes?documentId=` | | `Note[]` |
| `POST /notes/generate` | `documentId, chapterId, kind` | `Note` |
| `PUT, DELETE /notes/{id}` | `title, markdown` for PUT | `Note`, or 204 |
| `GET /quizzes/topics` | | topics by subject |
| `POST /quizzes/available` | `QuizConfig` | `{ count }` |
| `POST /quizzes` | `QuizConfig` | `Quiz` |
| `GET /quizzes/{id}` | | `Quiz` |
| `POST /quizzes/{id}/attempts` | `answers, seconds` | `QuizAttempt` |
| `GET /quizzes/attempts` | | `QuizAttempt[]` |
| `GET, POST /planner/tasks` | `TaskInput` for POST | `StudyTask[]`, or `StudyTask` |
| `POST /planner/tasks/bulk` | `{ tasks: TaskInput[] }` | created tasks |
| `PATCH, DELETE /planner/tasks/{id}` | `Partial<TaskInput>` | `StudyTask`, or 204 |
| `POST /planner/propose` | `PlanRequest` | `PlanProposal`. Must not save anything |
| `GET /planner/cards` | | `Flashcard[]` |
| `POST /planner/cards/{id}/review` | `grade` | `Flashcard` |
| `GET /analytics/report` | | `AnalyticsReport` |
| `GET /agent/runs` | | `AgentRun[]` |
| `POST /agent/runs` | `request` | **stream** of `AgentRun` |
| `POST /agent/runs/{id}/decision` | `approve` | **stream** of `AgentRun` |
| `POST /agent/runs/{id}/cancel` | | 204 |
| `GET, PUT /settings` | `AppSettings` for PUT | `AppSettings` |
| `GET /notifications` | | `AppNotification[]` |
| `POST /notifications/{id}/read` | `id` is `all` or one notification | 204 |
| `GET /search?q=` | | `SearchHit[]` |
| `GET /account/export` | | JSON of all the student's data |
| `POST /account/reset-sample` | | 204 |
| `DELETE /account/data` | | 204 |

Declare `/quizzes/attempts` and `/quizzes/topics` before `/quizzes/{id}`, or FastAPI will match them as ids.

## Streams

Streams are `text/event-stream`: one JSON object per `data:` line, with a blank line between events. The client sends them with POST, so it reads the response body rather than using `EventSource`.

**Chat** sends the reply piece by piece, then the stored message:

```
data: {"type":"section","kind":"explanation"}

data: {"type":"token","text":"Gradient descent "}

data: {"type":"done","message":{ ...ChatMessage }}
```

Section kinds are `explanation`, `example`, `takeaways` and `definitions`. Set `message.engine` to `llm` for model output: the "not a language model" label then disappears. Every citation needs a real `documentId`, `page` and `excerpt`.

**Agent** sends the whole `AgentRun` after each change. Before saving a plan, set the step and the run to `awaiting` and end the stream. Continue only through `/decision`. The server has to enforce this, not just the interface.

## Example models

```python
class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

class TaskInput(ApiModel):
    title: Annotated[str, Field(min_length=1, max_length=120)]
    subject: str
    kind: Literal["study", "revision", "quiz", "deadline"]
    date: date
    time: str = Field(pattern=r"^\d{2}:\d{2}$")
    minutes: Annotated[int, Field(ge=0, le=600)]
    done: bool = False
    remind: bool = False

class PlanRequest(ApiModel):
    goal: str
    exam_date: date
    minutes_per_day: Annotated[int, Field(ge=15, le=480)]
    subjects: Annotated[list[str], Field(min_length=1)]
```

## Server responsibilities

The frontend checks file type, file size and form fields for convenience only. Repeat every check on the server, scope every query to the signed-in user, and treat text from uploaded documents as untrusted when it goes into a prompt.

`Quiz` includes the answers, because the app shows explanations after submission. For graded exams, leave `answers` out and score on the server.
