# Frontend-Backend API Contract

This document serves as the shared contract for frontend-backend integration. We are reviewing and validating this module by module.

---

## 1. Health & Readiness Endpoints

These endpoints are used to check the system's status, infrastructure readiness, and feature availability. 

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/health/` | GET | Main infrastructure health check (Core + LLM status). | None | `{"overall_status": "healthy", "features_available": true, "database": {"status": "healthy"}, "qdrant": {"status": "healthy"}, "system": {"status": "healthy"}, "llm_provider": {"status": "healthy"}}` | **Yes (Admin)** | `features_available` is a boolean indicating LLM connectivity. |
| `/api/v1/health/live` | GET | Liveness probe (is the app running?). | None | **Admin:** `{"status": "alive", "details": "System is live"}`<br>**User/Guest:** `{"status": "alive"}` | No (Optional, changes response if Admin) | Extremely fast, does not query the DB. |
| `/api/v1/health/ready` | GET | Readiness probe for orchestrators. Checks DB and Qdrant. | None | **Admin:** `{"status": "ready", "overall_status": "...", ...}`<br>**User/Guest:** `{"status": "ready"}` | No (Optional, changes response if Admin) | Returns `503 Service Unavailable` if core services (DB/Qdrant) are down. LLM unavailability does *not* block readiness. |
| `/api/v1/health/startup` | GET | Startup probe for orchestrators. | None | `{"status": "ready"}` or full details if Admin. | No (Optional) | Returns `503 Service Unavailable` if core services are down. |
| `/api/v1/health/features` | GET | Feature-level readiness. Checks if optional services (LLM) are available. | None | `{"status": "features_available", "features_available": true, ...}` | **Yes (Admin)** | **⚠️ Edge Case:** The comment in code says "Frontend should use this to show 'Chat unavailable'", but the endpoint currently requires `Admin` auth (`Depends(get_current_admin)`). A normal user frontend will get 403. |
| `/api/v1/health/qdrant` | GET | Infrastructure-only Qdrant details (latency, status). | None | `{"status": "healthy", "latency_ms": 15.2, "collection": "documents"}` | **Yes (Admin)** | |
| `/api/v1/health/consistency` | GET | Data consistency check between PostgreSQL & Qdrant. | None (Optional Query: `?doc_id=123`) | `{"is_aligned": true, "warnings": [], "details": {...}}` | **Yes (Admin)** | Detects data drift (e.g., vectors missing in Qdrant for active documents). |
| `/api/v1/chat/readiness` | GET | Business-logic chat availability. Checks if at least one document is indexed. | None | **Admin:** `{"chat_ready": true, "message": "Chat ready"}`<br>**User/Guest:** `{"chat_ready": true}` | No (Optional, changes response if Admin) | True *only* if at least 1 document has `status=APPROVED` and `embedding_status=COMPLETED`. Used to disable Chat UI if no data exists. |

---

## 2. Chat & Chatbot Endpoints

These endpoints manage the interaction with the AI assistant (RAG Pipeline).

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/chat/` | POST | Main chat endpoint. Retrieves context from knowledge base and generates AI answer. | `{"query": "string (2-500 chars)", "top_k": 5 (optional)}` | `{"answer": "...", "sources_count": 3, "query": "...", "success": true}` | **Pending (Will require User)** | Currently has `Depends(get_current_user)` commented out as `TODO`. Rate-limited (10 requests/minute per IP). Returns 503 if LLM is disabled. Input is validated for safety. |
| `/api/v1/chat/stats` | GET | Get chat service statistics for dashboard monitoring. | None | `{"knowledge_base": {"points_count": 150, "vectors_count": 150, "status": "green"}, "rate_limiter": {...}, "service_status": "operational"}` | **Yes (Admin)** | Useful for checking Qdrant collection size and rate limit usage. |

---

## 3. Documents Management Endpoints

These endpoints handle the ingestion, review, and approval of documents for the knowledge base.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/documents/upload` | POST | Upload a new document (.pdf, .txt) for processing. | `multipart/form-data` with `file` | `{"id": 1, "status": "pending", "file_type": "pdf", ...}` | **Yes (Admin)** | Extracts text synchronously during request. Rejects duplicates based on file hash. Rate-limited. |
| `/api/v1/documents/pending` | GET | Get all PENDING documents ready for manual review. | None | `[{"id": 1, "status": "pending", "content_markdown": "..."}]` | **Yes (Admin)** | Used to populate the review queue in Admin dashboard. |
| `/api/v1/documents/{doc_id}` | GET | Get detailed info about a specific document. | None | `{"id": 1, "status": "approved", "embedding_status": "completed", "embedding_error": null, ...}` | **Yes (Admin)** | Evaluates if embedding is disabled in settings to show "unavailable" instead of actual status if appropriate. |
| `/api/v1/documents/{doc_id}/edit` | PUT | Edit the markdown content of a document after OCR extraction. | `{"content_markdown": "Corrected text..."}` | `{"id": 1, "status": "pending", ...}` | **Yes (Admin)** | ⚠️ Only works if document status is exactly `PENDING`. |
| `/api/v1/documents/{doc_id}/approve` | POST | Approve a document for publication. Triggers chunking and vector embedding. | None | `{"id": 1, "status": "approved", "chunks_count": 15, "embedding_status": "completed", "message": "..."}` | **Yes (Admin)** | Changes status `PENDING` → `PROCESSING` → `APPROVED`. Can take 10-30s. Rate-limited. |
| `/api/v1/documents/{doc_id}/retry-embedding` | POST | Retry the embedding process for a failed document. | None | `{"id": 1, "status": "approved", "embedding_status": "completed", ...}` | **Yes (Admin)** | Document must be `APPROVED` and embedding status must be `FAILED`. Rate-limited. |
| `/api/v1/documents/{doc_id}` | DELETE | Soft delete a document. | None | `{"id": 1, "message": "Document deleted successfully"}` | **Yes (Admin)** | Marks `is_active=False` and removes chunks from Qdrant. Rate-limited. |
| `/api/v1/documents/stats` | GET | Get overall document statistics for dashboard. | None | `{"total": 100, "pending": 5, "approved": 95, "completed": 95, "embedding_failed": 0, ...}` | **Yes (Admin)** | |
| `/api/v1/documents/` | GET | List all documents with optional filtering. | None (Query: `?skip=0&limit=50&status_filter=approved`) | `[{"id": 1, "status": "approved", ...}]` | **Yes (Admin)** | |

---

## 4. Authentication Endpoints

These endpoints handle login sessions, tokens, and current user password changes.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/auth/login` | POST | Authenticate user and return JWT access/refresh tokens. | `multipart/form-data` (OAuth2 spec) with `username` (email) and `password`. | `{"access_token": "...", "refresh_token": "...", "token_type": "bearer", "must_change_password": true}` | **No** | Rejects inactive users (`is_active=False`). Returns 401 on failure. Rate-limited. |
| `/api/v1/auth/refresh` | POST | Obtain a new access token using a valid refresh token. | None (Query: `?refresh_token=...`) | `{"access_token": "...", "refresh_token": "...", "token_type": "bearer", "must_change_password": false}` | **No** | Validates the token type is "refresh" and checks if user is still active in DB. |
| `/api/v1/auth/change-password` | POST | Allow the currently logged-in user to change their password. | `{"current_password": "...", "new_password": "..."}` | `{"message": "Password changed successfully"}` | **Yes (Any User)** | Resets `must_change_password` to `False` upon success. |

---

## 5. Users Management & Role-Based Access Control

These endpoints allow Admins to manage system users, roles, and access statuses.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/users/` | POST | Create a new user account. | `{"email": "...", "full_name": "...", "password": "...", "role": "admin"}` | `{"id": 1, "email": "...", "role": "admin", "is_active": true, ...}` | **Yes (Admin)** | Automatically sets `must_change_password=True` for the new user. Rejects duplicate emails. |
| `/api/v1/users/` | GET | List all users (Paginated). | None (Query: `?is_active=true&page=1&limit=20`) | `{"items": [...], "total": 1, "page": 1, "pages": 1, ...}` | **Yes (Admin)** | Filters by `is_active` by default unless explicitly provided as `None` or `false`. |
| `/api/v1/users/{user_id}` | GET | Get detailed info about a specific user. | None | `{"id": 1, "email": "...", "role": "admin", ...}` | **Yes (Admin)** | |
| `/api/v1/users/{user_id}` | PUT | Update user details (Name, Role). | `{"full_name": "...", "role": "doctor"}` | `{"id": 1, "full_name": "...", "role": "doctor", ...}` | **Yes (Admin)** | Only updates provided fields. Does *not* update passwords. |
| `/api/v1/users/{user_id}` | DELETE | Soft delete (deactivate) a user. | None | `{"id": 1, "is_active": false, ...}` | **Yes (Admin)** | **⚠️ Edge Cases:** Admin cannot deactivate themselves. Cannot deactivate a DOCTOR if they have active assignments. |
| `/api/v1/users/{user_id}/restore` | POST | Reactivate a previously deactivated user. | None | `{"id": 1, "is_active": true, ...}` | **Yes (Admin)** | |
| `/api/v1/users/{user_id}/reset-password` | POST | Force reset a user's password (by Admin). | `{"new_password": "..."}` | `{"message": "Password reset successfully..."}` | **Yes (Admin)** | Automatically forces `must_change_password=True` so user must change it upon next login. |

---

## 6. Academic Years Endpoints

These endpoints manage the academic calendar years (e.g., 2026/2027), active status, and cloning structure.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/academic-years/` | POST | Create a new academic year. | `{"name": "2026/2027"}` | `{"id": 1, "name": "2026/2027", "is_active": false, "is_archived": false}` | **Yes (Admin)** | Rejects duplicates. Newly created years are inactive and unarchived by default. |
| `/api/v1/academic-years/` | GET | List academic years. | None (Query: `?include_archived=false`) | `[{"id": 1, "name": "2026/2027", ...}]` | **Yes (Any User)** | By default, excludes archived years. Pass `include_archived=true` to see all. |
| `/api/v1/academic-years/active` | GET | Get the single currently active academic year. | None | `{"id": 1, "name": "2025/2026", "is_active": true, ...}` | **Yes (Any User)** | Returns 404 if no academic year is active. |
| `/api/v1/academic-years/{year_id}` | GET | Get a specific academic year by ID. | None | `{"id": 1, "name": "2026/2027", ...}` | **Yes (Any User)** | |
| `/api/v1/academic-years/{year_id}` | PUT | Rename an academic year. | `{"name": "2026/2027 - Updated"}` | `{"id": 1, "name": "2026/2027 - Updated", ...}` | **Yes (Admin)** | **⚠️ Edge Case:** Cannot modify an *archived* academic year. |
| `/api/v1/academic-years/{year_id}/activate` | POST | Set an academic year as the globally active one. | None | `{"id": 1, "is_active": true, ...}` | **Yes (Admin)** | **⚠️ Critical:** Automatically deactivates all other academic years. Cannot activate an archived year. |
| `/api/v1/academic-years/{year_id}/archive` | POST | Archive an old academic year. | None | `{"id": 1, "is_archived": true, ...}` | **Yes (Admin)** | Cannot archive the currently active year. |
| `/api/v1/academic-years/{year_id}/unarchive` | POST | Unarchive a previously archived year. | None | `{"id": 1, "is_archived": false, ...}` | **Yes (Admin)** | |
| `/api/v1/academic-years/{year_id}/clone` | POST | Clone an existing academic year & its structure. | `{"new_name": "2027/2028"}` | `{"id": 2, "name": "2027/2028", ...}` | **Yes (Admin)** | Copies all active *Courses* from the source year to the new year. The new year is created as inactive. |

---

## 7. Programs Endpoints

These endpoints manage academic programs (e.g., General, CS, IT, AI).

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/programs/` | POST | Create a new academic program. | `{"name": "Computer Science"}` | `{"id": 1, "name": "Computer Science", "is_active": true}` | **Yes (Admin)** | Rejects if a program with the same name already exists. |
| `/api/v1/programs/` | GET | List programs. | None (Query: `?is_active=true`) | `[{"id": 1, "name": "Computer Science", ...}]` | **Yes (Any User)** | Filters by `is_active=True` by default. Admins can pass `null` or `false` to see disabled programs. |
| `/api/v1/programs/{program_id}` | GET | Get a specific program by ID. | None | `{"id": 1, "name": "Computer Science", ...}` | **Yes (Any User)** | Returns 404 if not found. |
| `/api/v1/programs/{program_id}` | PUT | Update an existing program's name or status. | `{"name": "Information Technology"}` | `{"id": 1, "name": "Information Technology", ...}` | **Yes (Admin)** | Partial updates allowed. |
| `/api/v1/programs/{program_id}` | DELETE | Soft delete (deactivate) a program. | None | `{"id": 1, "is_active": false, ...}` | **Yes (Admin)** | **⚠️ Edge Case:** Cannot be disabled if it has active children (e.g., active Courses linked to this program). |
| `/api/v1/programs/{program_id}/restore` | POST | Reactivate a disabled program. | None | `{"id": 1, "is_active": true, ...}` | **Yes (Admin)** | |

---

## 8. Levels Endpoints

These endpoints manage academic levels (e.g., Level 1, Level 2) and their ordering.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/levels/` | POST | Create a new academic level. | `{"name": "Level 1", "order": 1}` | `{"id": 1, "name": "Level 1", "order": 1, "is_active": true}` | **Yes (Admin)** | Rejects duplicates for both `name` and `order`. |
| `/api/v1/levels/` | GET | List levels. | None (Query: `?is_active=true`) | `[{"id": 1, "name": "Level 1", "order": 1, ...}]` | **Yes (Any User)** | Ordered by `order` ascending. Filters by `is_active=True` by default. |
| `/api/v1/levels/{level_id}` | GET | Get a specific level by ID. | None | `{"id": 1, "name": "Level 1", ...}` | **Yes (Any User)** | Returns 404 if not found. |
| `/api/v1/levels/{level_id}` | PUT | Update an existing level's details. | `{"name": "First Year", "order": 1}` | `{"id": 1, "name": "First Year", "order": 1, ...}` | **Yes (Admin)** | Rejects update if new `name` or `order` conflicts with another level. |
| `/api/v1/levels/{level_id}` | DELETE | Soft delete (deactivate) a level. | None | `{"id": 1, "is_active": false, ...}` | **Yes (Admin)** | **⚠️ Edge Case:** Cannot be disabled if it has active children (e.g., active Courses linked to this level). |
| `/api/v1/levels/{level_id}/restore` | POST | Reactivate a disabled level. | None | `{"id": 1, "is_active": true, ...}` | **Yes (Admin)** | |

---

## 9. Semesters Endpoints

These endpoints manage academic semesters (e.g., Fall, Spring, Summer) and their ordering.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/semesters/` | POST | Create a new semester. | `{"name": "Fall", "order": 1}` | `{"id": 1, "name": "Fall", "order": 1, "is_active": true}` | **Yes (Admin)** | Rejects duplicates for both `name` and `order`. |
| `/api/v1/semesters/` | GET | List semesters. | None (Query: `?is_active=true`) | `[{"id": 1, "name": "Fall", "order": 1, ...}]` | **Yes (Any User)** | Ordered by `order` ascending. Filters by `is_active=True` by default. |
| `/api/v1/semesters/{semester_id}` | GET | Get a specific semester by ID. | None | `{"id": 1, "name": "Fall", ...}` | **Yes (Any User)** | Returns 404 if not found. |
| `/api/v1/semesters/{semester_id}` | PUT | Update an existing semester's details. | `{"name": "Autumn", "order": 1}` | `{"id": 1, "name": "Autumn", "order": 1, ...}` | **Yes (Admin)** | Rejects update if new `name` or `order` conflicts with another semester. |
| `/api/v1/semesters/{semester_id}` | DELETE | Soft delete (deactivate) a semester. | None | `{"id": 1, "is_active": false, ...}` | **Yes (Admin)** | **⚠️ Edge Case:** Cannot be disabled if it has active children (e.g., active Courses linked to this semester). |
| `/api/v1/semesters/{semester_id}/restore` | POST | Reactivate a disabled semester. | None | `{"id": 1, "is_active": true, ...}` | **Yes (Admin)** | |

---

## 10. Courses Endpoints

These endpoints manage the core academic entities: Courses. Each course is tied to a specific Academic Year, Program, Level, and Semester.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/courses/` | POST | Create a new course. | `{"name": "Data Structures", "code": "CS201", "academic_year_id": 1, "program_id": 1, "level_id": 2, "semester_id": 1}` | `{"id": 1, "name": "Data Structures", "code": "CS201", "is_active": true, ...}` | **Yes (Admin)** | **⚠️ Validation:** The Academic Year must *not* be archived. The Program, Level, and Semester must be *active*. Rejects exact duplicate structure. |
| `/api/v1/courses/` | GET | List courses (Paginated & Filterable). | None (Query: `?year_id=1&program_id=1&level_id=2&semester_id=1&is_active=true&page=1`) | `{"items": [...], "total": 1, ...}` | **Yes (Any User)** | Very flexible filtering parameters. By default, returns only `is_active=True`. |
| `/api/v1/courses/{course_id}` | GET | Get specific course details. | None | `{"id": 1, "name": "Data Structures", ...}` | **Yes (Any User)** | Returns 404 if not found. |
| `/api/v1/courses/{course_id}` | PUT | Update an existing course. | `{"name": "Advanced Data Structures", "code": "CS201A"}` | `{"id": 1, "name": "Advanced Data Structures", ...}` | **Yes (Admin)** | **⚠️ Edge Case:** Cannot modify a course if its associated Academic Year is *archived*. New references are validated against being active/unarchived. |
| `/api/v1/courses/{course_id}` | DELETE | Soft delete (deactivate) a course. | None | `{"id": 1, "is_active": false, ...}` | **Yes (Admin)** | Cannot disable if the course's Academic Year is *archived*. |
| `/api/v1/courses/{course_id}/restore` | POST | Reactivate a disabled course. | None | `{"id": 1, "is_active": true, ...}` | **Yes (Admin)** | **⚠️ Validation:** Cannot restore if the Academic Year is archived, or if the parent Program, Level, or Semester are currently inactive. |

---

## 11. Course Assignments Endpoints

These endpoints manage the assignment of Doctors (Users) to specific Courses. A course can have a doctor assigned, and these records track the relationship.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/course-assignments/` | POST | Assign a single doctor to a single course. | `{"doctor_id": 10, "course_id": 5}` | `{"id": 1, "doctor_id": 10, "course_id": 5, "is_active": true}` | **Yes (Admin)** | Rejects if the exact assignment already exists. |
| `/api/v1/course-assignments/bulk` | POST | Bulk assign doctors to courses. | `{"assignments": [{"doctor_id": 10, "course_id": 5}, ...]}` | `{"created": 2, "assignments": [...]}` | **Yes (Admin)** | Useful for setting up a semester quickly. |
| `/api/v1/course-assignments/reassign` | POST | Reassign a course to a new doctor. | `{"course_id": 5, "new_doctor_id": 12}` | `{"id": 2, "doctor_id": 12, "course_id": 5, "is_active": true}` | **Yes (Admin)** | Deactivates the previous active assignment and creates a new one for the new doctor. |
| `/api/v1/course-assignments/` | GET | List course assignments (Paginated & Filterable). | None (Query: `?course_id=5&doctor_id=10&academic_year_id=1&is_active=true`) | `{"items": [...], "total": 1, ...}` | **Yes (Admin)** | Filters by `is_active=True` by default. |
| `/api/v1/course-assignments/{assignment_id}` | GET | Get details of a specific assignment. | None | `{"id": 1, "doctor_id": 10, ...}` | **Yes (Admin)** | Returns 404 if not found. |
| `/api/v1/course-assignments/{assignment_id}` | DELETE | Soft delete (deactivate) an assignment. | None | `{"id": 1, "is_active": false, ...}` | **Yes (Admin)** | **⚠️ Edge Case:** Cannot deactivate the assignment if the Course's Academic Year is *archived*. |
| `/api/v1/course-assignments/{assignment_id}/reactivate` | POST | Reactivate a disabled assignment. | None | `{"id": 1, "is_active": true, ...}` | **Yes (Admin)** | |

---

## 12. Doctor Dashboard Endpoints

These endpoints provide Doctors with access to their assigned courses, required templates, and uploaded academic files. All endpoints strictly validate that the calling Doctor actually *owns* the assignment.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/my/courses/` | GET | List all courses assigned to the current doctor. | None (Query: `?is_active=true`) | `[{"id": 1, "course_id": 5, ...}]` | **Yes (Doctor)** | Ordered by assignment date descending. |
| `/api/v1/my/courses/{assignment_id}` | GET | Get details of a specific assignment owned by the doctor. | None | `{"id": 1, "course_id": 5, ...}` | **Yes (Doctor)** | Returns 404 if the assignment doesn't exist *or* belongs to another doctor. |
| `/api/v1/my/courses/{assignment_id}/checklist` | GET | View the completion checklist of required academic files. | None | `{"course_specs": true, "course_report": false, ...}` | **Yes (Doctor)** | Helps the frontend show progress bars or missing requirements. |
| `/api/v1/my/courses/{assignment_id}/files` | GET | List all active academic files uploaded for this course. | None | `[{"id": 1, "file_type": "course_specs", ...}]` | **Yes (Doctor)** | Ordered by upload date descending. |
| `/api/v1/my/courses/{assignment_id}/templates` | GET | List empty templates available for download for this course. | None | `[{"id": 1, "template_type": "course_specs", ...}]` | **Yes (Doctor)** | Only shows templates matching the course's Academic Year, or global templates. |
| `/api/v1/my/courses/{assignment_id}/templates/{tid}/download` | GET | Download a specific empty template file. | None | Binary file download | **Yes (Doctor)** | Returns 403 if the template belongs to a different academic year. |
| `/api/v1/my/courses/{assignment_id}/files/{file_id}/download` | GET | Download an academic file previously uploaded by the doctor. | None | Binary file download | **Yes (Doctor)** | Returns 403 if the file belongs to a different assignment. |
| `/api/v1/my/courses/{assignment_id}/files/{file_type}/versions` | GET | View the version history for a specific file type (e.g., `course_specs`). | None | `[{"version": 2, ...}, {"version": 1, ...}]` | **Yes (Doctor)** | Allows doctors to see old versions of files they've overwritten. |

---

## 13. Templates Endpoints

These endpoints are used by **Admins** to manage and upload blank template files (e.g., Word documents) that doctors download and fill out. A template can be tied to a specific Academic Year or be Global (null year).

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/templates/` | POST | Upload a new template file. | `multipart/form-data` (file, name, description, academic_year_id) | `{"id": 1, "name": "Course Specs 2026", ...}` | **Yes (Admin)** | Fails if the academic year is *archived* or if a template with the same name + year already exists. |
| `/api/v1/templates/` | GET | List template metadata (Paginated & Filterable). | None (Query: `?academic_year_id=1&is_active=true`) | `{"items": [...], "total": 2}` | **Yes (Admin)** | If `academic_year_id` is passed, it returns templates for that year *plus* all global templates (where `academic_year_id` is null). |
| `/api/v1/templates/{template_id}` | GET | Get template metadata. | None | `{"id": 1, "name": "Course Specs 2026", ...}` | **Yes (Admin)** | |
| `/api/v1/templates/{template_id}/download` | GET | Download the actual template file. | None | Binary file download | **Yes (Admin)** | Returns 404 if the template is disabled or the file is missing from disk. |
| `/api/v1/templates/{template_id}` | PUT | Update template metadata. | `{"name": "New Name", "description": "..."}` | `{"id": 1, "name": "New Name", ...}` | **Yes (Admin)** | **⚠️ Edge Case:** Cannot update a *disabled* template. Cannot modify if the academic year is archived. **Note:** This does not replace the file, only metadata. |
| `/api/v1/templates/{template_id}` | DELETE | Soft delete (deactivate) a template. | None | `{"id": 1, "is_active": false, ...}` | **Yes (Admin)** | Prevents doctors from seeing or downloading it. Fails if year is archived. |
| `/api/v1/templates/{template_id}/restore` | POST | Reactivate a disabled template. | None | `{"id": 1, "is_active": true, ...}` | **Yes (Admin)** | Checks for naming conflicts before restoring. |

---

## 14. Academic Files Endpoints

These endpoints handle the actual uploading of filled templates (Academic Files) by Doctors. They include built-in versioning and strict Rate Limiting to prevent abuse.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/academic-files/upload` | POST | Upload a new academic file. | `multipart/form-data` (file, assignment_id, file_type) | `{"id": 1, "status": "PENDING", ...}` | **Yes (Doctor)** | **⚠️ Rate Limited:** Enforces per-minute and per-hour upload limits. File starts in `PENDING` status. |
| `/api/v1/academic-files/{id}/replace` | PUT | Replace a previously uploaded file with a new version. | `multipart/form-data` (file) | `{"id": 2, "version": 2, "status": "PENDING"}` | **Yes (Doctor)** | **⚠️ Security:** The doctor replacing the file *must* be the original uploader. Soft-deletes the old version and increments the version number. |
| `/api/v1/academic-files/my-files` | GET | List files uploaded by the current doctor. | None (Query: `?is_active=true&status=PENDING`) | `{"items": [...], "total": 5}` | **Yes (Doctor)** | Ordered by upload date descending. |
| `/api/v1/academic-files/` | GET | List *all* academic files globally. | None (Query: `?status=PENDING`) | `{"items": [...], "total": 50}` | **Yes (Admin)** | Useful for Admins monitoring system-wide uploads. |
| `/api/v1/academic-files/{id}` | GET | Get specific file metadata. | None | `{"id": 1, ...}` | **Yes (QS / Admin)** | Restricted to Quality Supervisors or Admins. |
| `/api/v1/academic-files/{id}/download` | GET | Download the specific file. | None | Binary file download | **Yes (QS / Admin)** | Restricted to Quality Supervisors or Admins. |
| `/api/v1/academic-files/{id}/versions` | GET | Get history of versions for this file type. | None | `[{"version": 2}, {"version": 1}]` | **Yes (QS / Admin)** | |
| `/api/v1/academic-files/{id}` | DELETE | Soft delete (deactivate) a file. | None | `{"id": 1, "is_active": false}` | **Yes (Admin)** | |
| `/api/v1/academic-files/{id}/restore` | POST | Reactivate a disabled file. | None | `{"id": 1, "status": "PENDING", ...}` | **Yes (Admin)** | **⚠️ Critical Validation:** Restoring a file *resets its status to PENDING*. Fails if the parent Course, Year, or Level are archived/disabled. Fails if another active file of the same type already exists. |

---

## 15. Quality Review Endpoints

These endpoints are used primarily by the **Quality Supervisor (QS)** role to review, approve, or reject the academic files uploaded by Doctors.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/reviews/` | GET | List uploaded files that require review. | None (Query: `?status=pending&year_id=1&program_id=2`) | `{"items": [...], "total": 10}` | **Yes (QS)** | Can filter by status (`pending`, `approved`, `rejected`), year, program, or doctor. |
| `/api/v1/reviews/pending/count` | GET | Get the total number of pending reviews. | None | `{"count": 15}` | **Yes (QS)** | Useful for dashboard notification badges. |
| `/api/v1/reviews/missing-files` | GET | List all active assignments that are missing required files. | None (Query: `?year_id=1&course_id=5...`) | `{"items": [{"doctor_name": "...", "course_name": "...", "missing_types": ["course_specs"]}], "total": 3}` | **Yes (QS / Admin)** | Crucial for tracking compliance. Identifies assignments where the doctor hasn't uploaded everything. |
| `/api/v1/reviews/{id}/approve` | POST | Approve a pending academic file. | None | `{"id": 1, "status": "APPROVED", ...}` | **Yes (QS)** | |
| `/api/v1/reviews/{id}/reject` | POST | Reject a pending academic file. | `{"feedback": "Missing signatures on page 3."}` | `{"id": 1, "status": "REJECTED", "feedback": "...", ...}` | **Yes (QS)** | Feedback is required so the doctor knows what to fix. |

---

## 16. Dashboard Stats Endpoints

These endpoints provide analytical data and summaries tailored to the specific role of the user requesting them.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/stats/admin/overview` | GET | High-level system statistics. | None (Query: `?year_id=1`) | `{"total_doctors": 50, "active_courses": 120, ...}` | **Yes (Admin)** | Optional `year_id` filters stats for that specific academic year. |
| `/api/v1/stats/admin/structure-summary` | GET | Counts of structural entities. | None (Query: `?year_id=1`) | `{"programs": 5, "levels": 4, "semesters": 2}` | **Yes (Admin)** | |
| `/api/v1/stats/doctor/overview` | GET | Doctor's personal summary. | None | `{"total_assigned_courses": 4, "files_approved": 10, ...}` | **Yes (Doctor)** | Automatically scoped to the calling doctor. |
| `/api/v1/stats/doctor/courses-progress` | GET | Completion percentage for all assigned courses. | None | `[{"course_name": "CS101", "progress_percentage": 80}, ...]` | **Yes (Doctor)** | |
| `/api/v1/stats/doctor/course/{course_id}` | GET | Detailed file breakdown for a specific course. | None | `{"uploaded": [...], "missing": [...]}` | **Yes (Doctor)** | Allows doctor to click a course and see exactly what is missing. |
| `/api/v1/stats/quality/overview` | GET | Global file status summary. | None (Query: `?year_id=1`) | `{"total_pending": 15, "total_approved": 200, ...}` | **Yes (QS / Admin)** | |
| `/api/v1/stats/quality/course-progress` | GET | Completion rates grouped by course. | None | `{"items": [{"course": "CS101", "progress": 100}], ...}` | **Yes (QS / Admin)** | |
| `/api/v1/stats/quality/doctor-progress` | GET | Completion rates grouped by doctor. | None | `{"items": [{"doctor": "Dr. Smith", "progress": 50}], ...}` | **Yes (QS / Admin)** | |
| `/api/v1/stats/quality/program-progress` | GET | Completion rates grouped by program. | None | `[{"program": "CS", "progress": 90}]` | **Yes (QS / Admin)** | |
| `/api/v1/stats/quality/missing-files` | GET | Detailed list of missing files for all active assignments. | None | `{"items": [...], "total": ...}` | **Yes (QS / Admin)** | Paginated and filterable by year, program, level, semester, doctor. |

---

## 17. Reports Export Endpoints

These endpoints allow Quality Supervisors and Admins to generate downloadable reports (e.g., Excel or PDF) for compliance tracking, meetings, and auditing.

| Endpoint Path | HTTP Method | Purpose | Required Request Body | Response Example | Auth Required | Notes / Edge Cases |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/v1/reports/completion` | GET | Download a report of course completion status. | None (Query: `?year_id=1&program_id=2&format=EXCEL`) | Binary file download | **Yes (QS / Admin)** | `format` parameter supports `EXCEL` and `PDF`. |
| `/api/v1/reports/missing-files` | GET | Download a report of all missing academic files. | None (Query: `?year_id=1&format=EXCEL`) | Binary file download | **Yes (QS / Admin)** | Identifies exactly which doctors and courses are non-compliant. |
| `/api/v1/reports/approval-stats` | GET | Download a report on file approval/rejection metrics. | None (Query: `?year_id=1&format=EXCEL`) | Binary file download | **Yes (QS / Admin)** | Useful for quality assurance meetings. |
