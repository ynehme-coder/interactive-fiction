# API contract

Written on 17th December by Kevin. To be confirmed by Yara.
Changes to this file go through a pull request, before any code that breaks it.

## Conventions
- Base path `/api`. JSON in, JSON out. Field names are camelCase.
- IDs are integers. Dates are ISO-8601 strings.
- Anything from `req.params` or `req.query` arrives as a string; the server converts it.
- Successful responses return the object directly (no wrapper), except paginated lists.
- DELETE returns 204 with no body.

## Models

### Story
| field | type | notes |
|---|---|---|
| id | Int | |
| title | String | required, 1-100 chars |
| summary | String | default "", max 500 |
| published | Boolean | default false |
| startSceneId | Int? | optional; must be a scene of this same story |
| createdAt, updatedAt | DateTime | |

### Scene
| field | type | notes |
|---|---|---|
| id | Int | |
| storyId | Int | |
| title | String | required, 1-100 chars |
| body | String | required, 1-5000 chars |
| isEnding | Boolean | default false |
| createdAt, updatedAt | DateTime | |

### Choice
| field | type | notes |
|---|---|---|
| id | Int | |
| fromSceneId | Int | the scene the choice leaves |
| toSceneId | Int | the scene it leads to; must be in the same story as fromScene (Rule 1) |
| text | String | required, 1-200 chars |

### Playthrough
| field | type | notes |
|---|---|---|
| id | Int | |
| storyId | Int | |
| currentSceneId | Int | the server owns this value |
| createdAt, updatedAt | DateTime | |

## Relation names (Prisma)
StoryScenes (Scene.story), StoryStart (Story.startScene), ChoiceFrom, ChoiceTo,
PlaythroughStory, PlaythroughScene

## onDelete
| Relation | onDelete | Effect | Why |
|---|---|---|---|
| Scene.story | Cascade | Deleting a story deletes its scenes | A scene is meaningless without its story |
| Story.startScene | SetNull | Deleting the start scene leaves the story with no start | The story must survive; publishing is refused until a new start is set |
| Choice.fromScene | Cascade | Deleting a scene deletes its outgoing choices | A choice can't exist without its source |
| Choice.toScene | Cascade | Deleting a scene deletes choices that led to it | No dangling choices; publish validation catches resulting dead ends |
| Playthrough.story | Cascade | Deleting a story deletes its playthroughs | Saves belong to the story |
| Playthrough.currentScene | Cascade | Deleting a scene deletes playthroughs sitting on it | A save on a deleted scene can't continue |

## Endpoints
| Endpoint | Input | Success | Errors |
|---|---|---|---|
| GET /api/stories | `?q` `?published=true/false` `?page` (default 1) `?perPage` (default 10, capped at 50) | 200 `{ data: [...], page, perPage, total, totalPages }` | |
| POST /api/stories | `{ title, summary? }` | 201 story | 400 |
| GET /api/stories/:id | | 200 story + `scenes: [{ id, title, isEnding }]` | 400 bad id, 404 |
| PATCH /api/stories/:id | any of `{ title, summary, startSceneId }` | 200 story | 400 (incl. start scene from another story), 404 |
| DELETE /api/stories/:id | | 204 | 404 |
| POST /api/stories/:id/publish | | 200 story | 404, 409 with details |
| GET /api/stories/:id/scenes | | 200 `[scene]` | 404 |
| POST /api/stories/:id/scenes | `{ title, body, isEnding? }` | 201 scene | 400, 404 |
| GET /api/scenes/:id | | 200 scene + `choices: [{ id, text, toSceneId }]` | 404 |
| PATCH /api/scenes/:id | any of `{ title, body, isEnding }` | 200 scene | 400, 404 |
| DELETE /api/scenes/:id | | 204 | 404 |
| POST /api/scenes/:id/choices | `{ text, toSceneId }` | 201 choice | 400 (invalid, or target in another story), 404 scene |
| PATCH /api/choices/:id | any of `{ text, toSceneId }` | 200 choice | 400, 404 |
| DELETE /api/choices/:id | | 204 | 404 |
| POST /api/plays | `{ storyId }` | 201 play | 400 bad id, 404 story, 409 story has no start scene |
| GET /api/plays/:id | | 200 `{ id, storyId, currentScene: { id, title, body, isEnding, choices: [{ id, text }] } }` | 404 |
| POST /api/plays/:id/choices | `{ choiceId }` | 200 same shape as GET play | 400 choiceId not an integer, 404 play or choice, 409 illegal move |

The player never receives `toSceneId`; it only needs the choice id and text.

## Errors
Every error response has this shape:
```json
{ "error": "human readable message", "details": { } }
```
`details` is optional. Validation errors use `{ "field": "message" }`:
```json
{ "error": "validation failed", "details": { "title": "is required" } }
```
A refused publication (409) always has these keys:
```json
{
  "error": "this story cannot be published",
  "details": {
    "noStartScene": false,
    "unreachable": [{ "id": 9, "title": "The attic" }],
    "deadEnds": [{ "id": 4, "title": "The cellar" }]
  }
}
```
If there is no start scene, `noStartScene` is true and `unreachable` is empty.

## Status codes
| Code | Used when |
|---|---|
| 200 | Successful read, update, publish, or move |
| 201 | Created |
| 204 | Deleted (no body) |
| 400 | The request is invalid by itself: bad id, missing or too-long field, choice target in another story |
| 404 | The record, or the route, doesn't exist |
| 409 | The request is well-formed but conflicts with the current state: illegal move, refused publication, unique constraint, story without a start scene |
| 500 | Unexpected server error; generic message, never internal details |

Why an illegal move is 409 and not 400: the request is perfectly formed and the choice exists. What's wrong is that it conflicts with where this playthrough currently is.

## Decisions to confirm
- Only published stories can be played. Authors playtest by publishing, which
  Rule 3 only allows for a story that holds together.
- Editing a published story is allowed; it is not re-validated automatically.
- A `choiceId` that doesn't exist is 404; one that exists but doesn't leave the current scene is 409.
- `perPage` above 50 is silently capped at 50.