# Phase 2B — Full CRUD API Build: "SkillForge" (Online Course Platform)

> **Format:** spec only. No solution code anywhere in this file. Hints are collapsed — last resort.
> **Goal:** rebuild *everything* you learned in phase 1 (schema design) + phase 2 (queries),
> but this time inside a **real Express + Mongoose module structure** — model, zod schema,
> service, controller, route — with working HTTP endpoints.
> **Why a new domain:** if you reuse the e-commerce models you'll copy your old answers.
> Design this one cold.

**Branch:** `feature/mongoose-crud` (fork from `feature/mongoose` so you keep the base setup).
**Database:** `backend-mastery-skillforge` — a *separate* DB. Do not touch the phase-2 seed data.

---

## Rules of engagement

1. **Controller never touches a Mongoose model.** Controllers = parse req, call service, send response.
   All `Model.find/create/update` lives in the service. Zero exceptions.
2. **Every read query is `.lean()`** unless you need a document method — and when you skip `.lean()`,
   write a one-line comment saying *why*.
3. **Every read has a projection.** No endpoint returns whole documents "because it's easier".
4. **No unbounded `find()`.** Every list endpoint is paginated with a hard max page size.
5. **Every index you create must have a comment** stating the exact query it serves and why the
   key order is that way (ESR).
6. All errors go through `AppError` + `catchAsync` + `globalErrorHandler`. No `try/catch` in controllers.
7. All request input validated with **zod** via `validateRequest` before it reaches the controller.
8. One consistent response envelope for the whole API. Decide it once, on paper, before endpoint #1.
9. Write each answer **cold**. If stuck 10 min: write the query in plain English as a comment first,
   then attempt syntax. Only then open a hint.

---

## Step 0 — Infrastructure you must wire yourself

The base repo has stubs. Before any feature work:

- [ ] `src/config/mongoose.ts` — real connection with proper event handlers + graceful shutdown
- [ ] `src/middlewares/validateRequest.ts` — currently a stub. Implement it (zod, validates `body`/`params`/`query`)
- [ ] `src/middlewares/globalErrorHandler.ts` — must specifically translate: Mongoose `ValidationError`,
      `CastError`, and duplicate-key **error code 11000** into clean 4xx responses
- [ ] `src/app.ts` — mount a versioned router at `/api/v1`, wire the error handler **last**
- [ ] A single `src/routes/index.ts` that composes every module router
- [ ] `src/seed/` — a seeder for this DB (faker). ~50 students, 8 instructors, 40 courses,
      300 enrollments, 500 reviews. **You cannot practise queries without realistic data volume.**

---

## The Domain

An online course marketplace (Udemy-like). Requirements are written as **business rules, not schemas** —
turning them into schemas is the exercise.

### 1. Users
There are **students** and **instructors**. They share: name, email (unique), hashed password, phone,
avatar, `isActive`, `lastLoginAt`, soft-delete support.
Students additionally have: a wishlist of courses, a headline/bio, learning-goal tags.
Instructors additionally have: bio (required, min length), expertise tags, payout details
(bank account, IFSC, holder name — **never returned by default in any API response**),
verification status (`pending` / `verified` / `rejected`), and denormalized
`totalStudents`, `avgRating`, `courseCount`.

> **Design decision you must make and defend in a comment:** one `User` collection with a `role`
> field, two separate collections, or **Mongoose discriminators** on a base User model?
> Write 3–4 lines justifying the choice — including what breaks if you're wrong.

### 2. Category
Hierarchical, max 3 levels (`Development → Backend → Node.js`). Name, unique slug, icon, `isActive`,
`displayOrder`. Self-referencing parent.

### 3. Course
- Title, unique slug (auto-generated), subtitle, description, language
- `level`: `beginner` | `intermediate` | `advanced` | `all`
- Instructor (ref), category (ref), tags (array)
- `status`: `draft` | `published` | `archived`
- Pricing: `price`, optional `discountPrice`, `currency`
- **Curriculum: embedded.** A course has *sections*; each section has *lessons*.
  A lesson has: title, `type` (`video` | `article` | `quiz`), duration in seconds,
  `isFreePreview`, `order`, resource URL. Sections have title + `order`.
- Denormalized stats: `enrollmentCount`, `avgRating`, `reviewCount`, `totalDurationSeconds`, `lessonCount`
- `requirements` (array of strings), `whatYouWillLearn` (array of strings)
- `publishedAt`, timestamps, soft delete

> **Design decisions to defend in comments:** why embed the curriculum instead of referencing it?
> What is the growth ceiling on that array? What happens at 500 lessons? Where would you switch?

### 4. Enrollment
Join between student and course. **A student can enrol in a course only once — enforce it in the DB,
not in application code.** Holds: price actually paid, coupon used (ref, optional), enrolled date,
`status` (`active` | `completed` | `refunded`), `completedAt`, `certificateId`,
`lastAccessedAt`, and a **progress array** — one entry per lesson the student has interacted with:
`{ lessonId, sectionId, isCompleted, completedAt, watchedSeconds }`, plus a
`progressPercent` on the enrollment itself.

### 5. Review
One review per student per course — **DB-enforced**. Only an enrolled student may review.
Rating 1–5, title, comment, `helpfulVotes` count + array of voter ids, `isEdited`, timestamps.

### 6. Coupon
Uppercase unique code, `discountType` (`percent` | `flat`), value, `maxDiscountAmount`,
`minPurchaseAmount`, `validFrom`, `validUntil`, `maxUses`, `usedCount`, `perUserLimit`,
`applicableCourses` (empty array = applies to all), `isActive`.

### 7. Transaction
Immutable record of money movement for an enrollment: student, course, enrollment, amount,
discount, final amount, `type` (`purchase` | `refund`), gateway reference, `status`, timestamps.

---

## The Endpoints

Each endpoint names the **technique it exists to teach**. That's the whole point — if you solve an
endpoint with a different technique, you skipped the lesson. Build in this order.

### A. Students — `/api/v1/students`

| # | Method & path | Technique you MUST use |
|---|---|---|
| A1 | `POST /` | `Model.create()`, `pre('save')` password hash, `select: false` on password, catch **11000** → 409 |
| A2 | `GET /:id` | `findById().select().lean()` + a **virtual populate** (`enrollmentCount`) — note what happens to virtuals under `.lean()` |
| A3 | `GET /` | Pagination + `$regex` search on name/email + sort whitelist + `Promise.all([find, countDocuments])` |
| A4 | `PATCH /:id` | `findByIdAndUpdate` with `{ new: true, runValidators: true }` — and prove to yourself which validators *don't* run |
| A5 | `PATCH /:id/wishlist/:courseId` | `$addToSet` (idempotent add) |
| A6 | `DELETE /:id/wishlist/:courseId` | `$pull` |
| A7 | `GET /:id/wishlist` | `populate` with `select` + `match` (only published courses) |
| A8 | `DELETE /:id` | **Soft delete** + a `pre(/^find/)` query middleware that hides deleted docs globally |
| A9 | `POST /:id/restore` | Undo soft delete — requires bypassing your own middleware. Figure out how. |

### B. Instructors — `/api/v1/instructors`

| # | Method & path | Technique |
|---|---|---|
| B1 | `POST /` | Create + nested object validation (payout details) |
| B2 | `PATCH /:id/payout` | Update nested fields using **dot notation** — and understand why you must not send the whole nested object |
| B3 | `GET /:id` | Projection that explicitly **excludes** payout details; `+field` syntax to re-include on an admin route |
| B4 | `GET /:id/courses` | `find()` with filter + sort + pagination, no populate (denormalize what you need) |
| B5 | `GET /:id/dashboard` | Aggregation: `$match` → `$lookup` enrollments → `$group` total revenue, total students, avg rating → `$facet` for monthly revenue trend |
| B6 | `PATCH /:id/verify` | Conditional atomic update: only succeed if current status is `pending` (put the condition in the **filter**, not in JS) |

### C. Categories — `/api/v1/categories`

| # | Method & path | Technique |
|---|---|---|
| C1 | `POST /` | Create + enforce max depth 3 by walking parents |
| C2 | `GET /tree` | **`$graphLookup`** — return the full nested tree in ONE query |
| C3 | `GET /:slug/courses` | `$graphLookup` descendants → `$in` on the id list → paginated courses |
| C4 | `PATCH /:id` | Update + cascade the slug change consideration (write a comment on what breaks) |
| C5 | `DELETE /:id` | Guarded delete: refuse if children exist or courses reference it (`countDocuments` / `exists`) |

### D. Courses — `/api/v1/courses`  ← **the heaviest module**

| # | Method & path | Technique |
|---|---|---|
| D1 | `POST /` | Create with embedded sections/lessons, slugify + collision handling |
| D2 | `GET /` | **The boss endpoint.** One aggregation with `$facet` returning: page of results + total count + facet counts (per level, per category, per price bucket). Filters: `q` (text), `category`, `level`, `minPrice`/`maxPrice`, `minRating`, `tags` (`$in` vs `$all` — support both), `language`. Sort: newest / price asc / price desc / rating / popularity |
| D3 | `GET /cursor` | Same list but **cursor (keyset) pagination** instead of skip/limit. Then write a comment explaining why skip is bad at page 5000 |
| D4 | `GET /:slug` | `findOne` + multiple `populate` paths with `select` + a **virtual** (`isDiscounted`, `finalPrice`) |
| D5 | `PATCH /:id` | Ownership check + `findOneAndUpdate({ _id, instructor })` — auth check inside the **filter** |
| D6 | `PATCH /:id/publish` | Atomic state transition: only `draft` → `published`, must have ≥1 section and ≥1 lesson. Guard in the query where possible |
| D7 | `POST /:id/sections` | `$push` with `$each` + `$sort` (keep sections ordered by `order`) |
| D8 | `POST /:id/sections/:sectionId/lessons` | `$push` into a **nested** array — positional operator `$` |
| D9 | `PATCH /:id/sections/:sid/lessons/:lid` | **`arrayFilters`** with two identifiers (`$[sec].lessons.$[les].title`) |
| D10 | `DELETE /:id/sections/:sectionId` | `$pull` on nested array + recompute denormalized `lessonCount` / `totalDurationSeconds` |
| D11 | `PATCH /:id/reorder-lessons` | `bulkWrite` — many updates, one round trip |
| D12 | `PATCH /:id/pricing` | **Update with an aggregation pipeline** — set `discountPrice` computed from `price` with `$multiply`/`$cond` in a single server-side op |
| D13 | `POST /bulk` | `insertMany({ ordered: false })` — report which succeeded and which failed |
| D14 | `GET /stats/by-category` | `$group` + `$sortByCount` |
| D15 | `GET /stats/price-buckets` | `$bucket` (+ `$bucketAuto`, compare the two in a comment) |
| D16 | `GET /trending` | `$lookup` recent enrollments → `$group` → `$sort` → `$limit`, last 30 days only |
| D17 | `DELETE /:id` | Soft delete + decide & document the cascade policy for enrollments and reviews |

### E. Enrollments — `/api/v1/enrollments`

| # | Method & path | Technique |
|---|---|---|
| E1 | `POST /` | **Multi-document transaction:** create enrollment + create transaction + `$inc` course `enrollmentCount` + `$inc` coupon `usedCount` + `$inc` instructor `totalStudents`. All or nothing. Handle duplicate enrollment (11000) inside the transaction |
| E2 | `GET /me` | `find` + `populate` with `select` and `match`, `.lean()`, paginated |
| E3 | `PATCH /:id/progress` | Mark a lesson watched. The lesson may or may not already be in the progress array — solve **upsert-into-array** (`$addToSet` then `arrayFilters`, or the `$[]`/`$set` combo). Also `$max` on `watchedSeconds` and `$currentDate` on `lastAccessedAt` |
| E4 | `GET /:id/progress-report` | Aggregation: `$unwind` progress → `$lookup` course → `$project` computed % per section, next incomplete lesson |
| E5 | `PATCH /:id/complete` | Conditional update — only when `progressPercent === 100`; generate certificate id |
| E6 | `POST /:id/refund` | **Transaction, reversed:** status → refunded, `$inc` counters back down, insert refund transaction. Refuse if enrolled > 30 days ago (put the date condition in the filter) |
| E7 | `GET /stats/revenue` | `$group` by `$dateToString` month + `$sum`, last 12 months, zero-filled |

### F. Reviews — `/api/v1/courses/:courseId/reviews`

| # | Method & path | Technique |
|---|---|---|
| F1 | `POST /` | Must be enrolled (`exists()`), one per student (unique compound index + 11000 handling), then **recompute course `avgRating`/`reviewCount` with an aggregation** and write it back |
| F2 | `GET /` | Paginated + sort (newest / most helpful / rating) + `$facet` returning the **rating distribution** (how many 5★, 4★…) alongside the page |
| F3 | `PATCH /:id` | Update + set `isEdited` + recompute course rating |
| F4 | `DELETE /:id` | Hard delete + recompute rating. Do it in `post('findOneAndDelete')` middleware, then write a comment on why middleware-based denormalization is risky |
| F5 | `PATCH /:id/helpful` | `$addToSet` voter + `$inc` counter in one update — and make it idempotent (voting twice must not double-count; solve it with the filter) |

### G. Coupons — `/api/v1/coupons`

| # | Method & path | Technique |
|---|---|---|
| G1 | `POST /` | `findOneAndUpdate({ code }, {...}, { upsert: true, new: true, setDefaultsOnInsert: true })` |
| G2 | `POST /validate` | `findOne` with a date window (`$lte`/`$gte`), `$expr` comparing two fields (`usedCount < maxUses`), and course applicability (`$or`: empty array **or** `$in`) — all in ONE query, zero JS conditionals |
| G3 | `GET /` | Filter active/expired/upcoming via computed `$addFields` + `$switch` |
| G4 | `DELETE /:id` | Soft delete via `isActive: false`; add a **TTL index** on `validUntil` as an experiment and document why TTL is/isn't right here |

---

## Mongoose coverage checklist

Tick these off as you hit them. If any stay unticked at the end, you have a gap — build an extra
endpoint for it.

**Create**
- [ ] `create()` · [ ] `new Model()` + `.save()` · [ ] `insertMany` (`ordered:false`)
- [ ] `bulkWrite` · [ ] upsert via `findOneAndUpdate` · [ ] `setDefaultsOnInsert`
- [ ] duplicate key **11000** handling · [ ] `pre('save')` hook · [ ] `pre('validate')` hook

**Read**
- [ ] `find` · [ ] `findOne` · [ ] `findById` · [ ] `exists` · [ ] `countDocuments` vs `estimatedDocumentCount`
- [ ] `distinct` · [ ] `select` include/exclude/`+field` · [ ] `.lean()` · [ ] `sort` / `skip` / `limit`
- [ ] cursor pagination · [ ] `populate` (nested, `select`, `match`, multiple paths) · [ ] virtual populate
- [ ] query middleware `pre(/^find/)` · [ ] `.explain()` on the boss endpoint

**Operators**
- [ ] `$eq $ne $gt $gte $lt $lte $in $nin` · [ ] `$and $or $nor $not` · [ ] `$exists $type`
- [ ] `$regex` (+ know when it can't use an index) · [ ] `$text` search · [ ] `$expr`
- [ ] `$all` · [ ] `$elemMatch` · [ ] `$size`

**Update**
- [ ] `updateOne` / `updateMany` · [ ] `findByIdAndUpdate` / `findOneAndUpdate` (`new`, `runValidators`)
- [ ] `$set $unset $inc $min $max $mul $currentDate $rename`
- [ ] `$push` (`$each $sort $slice $position`) · [ ] `$addToSet` · [ ] `$pull` / `$pullAll` / `$pop`
- [ ] positional `$` · [ ] `$[]` · [ ] `arrayFilters` `$[id]` · [ ] update with **aggregation pipeline**

**Delete**
- [ ] `deleteOne` / `deleteMany` · [ ] `findOneAndDelete` · [ ] soft delete pattern · [ ] cascade strategy

**Aggregation**
- [ ] `$match $project $group $sort $limit $skip` · [ ] `$unwind` (+ `preserveNullAndEmptyArrays`)
- [ ] `$lookup` (simple + pipeline form with `let`/`$expr`) · [ ] `$addFields` / `$set`
- [ ] `$facet` · [ ] `$bucket` / `$bucketAuto` · [ ] `$sortByCount` · [ ] `$count`
- [ ] `$cond` / `$switch` / `$ifNull` · [ ] `$dateToString` / date operators
- [ ] array expressions (`$map $filter $reduce $size $slice`) · [ ] `$graphLookup` · [ ] `$merge` or `$out` (stretch)

**Schema & infra**
- [ ] custom validators · [ ] enums · [ ] `default` fns · [ ] getters/setters · [ ] virtuals
- [ ] instance method · [ ] static method · [ ] query helper (`.byActive()`)
- [ ] compound index · [ ] unique compound index · [ ] partial index · [ ] text index · [ ] TTL index
- [ ] `session` / transactions · [ ] `timestamps` · [ ] `toJSON` transform (strip `__v`, `password`)
- [ ] discriminators (if you chose that route)

---

## Definition of done

You are done when **all** of these are true:

1. Every endpoint above works, verified from a `requests.http` file (or Postman collection) committed
   in the branch — with a happy path **and** at least one failure case each.
2. `npx tsc --noEmit` is clean. No `any` escapes to silence the strict flags.
3. You ran `.explain('executionStats')` on D2, A3 and E2, and recorded in `NOTES.md`:
   `totalKeysExamined`, `totalDocsExamined`, `nReturned`, and whether a `SORT` stage appears.
   Then you fixed whatever was bad and recorded the before/after.
4. Every index in the codebase has a justification comment.
5. `NOTES.md` also contains: your 3 design decisions (user modelling, embedded curriculum,
   cascade policy) with the trade-offs, and a **"things I got wrong the first time"** list.
6. A branch `README.md` written for a recruiter: what the API does, how to run it, the
   architecture decisions, and one paragraph on the hardest query and how you solved it.

---

## Traps deliberately planted in this spec

Do not read this section until you've finished a module — it's a self-check, not a guide.

<details><summary>Reveal traps</summary>

1. `runValidators: true` does **not** run `pre('save')` hooks, custom validators on other paths, or
   `required` on unset fields the same way. A5/A4 will bite you.
2. `.lean()` kills virtuals, getters and document methods. D4 and A2 will surprise you.
3. `$addToSet` on an array of objects compares the **whole object** — E3's progress array will
   silently duplicate entries if you assume otherwise.
4. `populate` is N+1-shaped under the hood (a second query with `$in`). At D2 scale, it is the wrong tool.
5. Transactions need a **replica set**. Standalone `mongod` will throw. Solve it before E1.
6. `skip` + `sort` on an unindexed field is a full in-memory sort — 32MB limit. D3 exists for this.
7. `$regex` without a `^` anchor cannot use an index. D2's search will look fine on 40 docs and die on 400k.
8. Recomputing `avgRating` on every review write (F1) is a write-amplification bug at scale. Note the
   alternative you'd use in production.
9. A unique index does not prevent duplicates that already exist, and it fails to build if they do.
10. Soft delete + unique index on `email` = a deleted user blocks re-registration forever. Partial index.

</details>

---

## Stretch goals (only after everything above is green)

- [ ] Add JWT auth (`requireSignIn`) + role guard, so ownership checks are real
- [ ] Rate-limit the search endpoint
- [ ] `$search` with Atlas Search *or* a proper `$text` index with weights on D2
- [ ] Materialize D14/D16 stats into a collection with `$merge` on a schedule
- [ ] Write integration tests for E1's transaction (including a forced rollback)

---

## How to use me during this

- Ask **"review module D"** and I'll critique your code against this spec (no rewriting it for you).
- Ask **"hint for D9"** and you get a nudge, not the answer.
- Ask **"grill me on my Course schema"** and I'll attack the design like an interviewer.
- When you're finished: **"phase 3"** and we start the system-design grilling.
