# Replica Simulate API

API endpoints for triggering simulation workflows.

## POST /api/replica-simulate/simulations

Triggers a simulation workflow in the `runreplica/replica-simulate` repository.

### Authentication

Requires a valid Supabase session cookie. The browser automatically sends this when calling from the Replica dashboard.

### Request

**Headers:**
```
Content-Type: application/json
Cookie: sb-<project-ref>-auth-token=<token>  (automatic from browser)
```

**Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `control_url` | string | Yes | Control URL (e.g., production/main version) |
| `treatment_url` | string | Yes | Treatment URL (e.g., preview/feature version) |
| `task` | string | Yes | Task instructions for the simulation agents |
| `termination` | string | Yes | Termination clause (when to stop the simulation) |
| `metrics_json` | string | Yes | JSON array of metric definitions (stringified) |
| `attributes_json` | string | Yes | JSON array of persona attribute distributions (stringified) |
| `personas_json` | string | Yes | JSON array of persona segments (stringified) |
| `url_purpose` | string | Yes | Brief description of the website's main purpose |
| `num_runs` | string | No | Number of runs per URL (default: "2") |

**Example Request:**

```json
{
  "control_url": "https://example.com",
  "treatment_url": "https://example.com/v2",
  "task": "Sign up for an account and explore the main features",
  "termination": "When the user reaches the dashboard or completes onboarding",
  "metrics_json": "[{\"name\":\"signup_conversion\",\"description\":\"User completed signup\",\"source\":\"visited_urls\",\"patterns\":[[\"/\",\"/dashboard\"]]}]",
  "attributes_json": "[{\"name\":\"age\",\"distribution\":{\"18-24\":0.4,\"25-34\":0.6}},{\"name\":\"country\",\"distribution\":{\"United States\":0.7,\"Canada\":0.3}}]",
  "personas_json": "[{\"name\":\"Early Adopter\",\"description\":\"Tech-savvy users eager to try new products\",\"points\":0.6},{\"name\":\"Casual Browser\",\"description\":\"Users casually exploring options\",\"points\":0.4}]",
  "url_purpose": "A SaaS platform for project management",
  "num_runs": "5"
}
```

### Response

**Success (200):**

```json
{
  "success": true,
  "message": "Workflow triggered successfully",
  "workflow": "mvp_v1point4.yml",
  "repository": "runreplica/replica-simulate"
}
```

**Error Responses:**

| Status | Error | Description |
|--------|-------|-------------|
| 400 | `Invalid JSON body` | Request body is not valid JSON |
| 400 | `Missing required fields: ...` | One or more required fields are missing |
| 400 | `Invalid JSON in field: ...` | A JSON field contains invalid JSON |
| 401 | `Unauthorized` | User is not authenticated |
| 500 | `Service not configured` | `REPLICA_GITHUB_INSTALLATION_ID` env var not set |
| 500 | `Failed to trigger workflow` | GitHub API error (check `details` field) |

**Error Response Format:**

```json
{
  "success": false,
  "error": "Failed to trigger workflow",
  "details": "Error message from GitHub API"
}
```

### JSON Field Schemas

#### metrics_json

Array of metric definitions:

```json
[
  {
    "name": "metric_name",
    "description": "Human readable description",
    "source": "visited_urls",
    "patterns": [["/start", "/end"]]
  }
]
```

#### attributes_json

Array of persona attribute distributions (values should sum to 1.0):

```json
[
  {
    "name": "age",
    "distribution": {
      "18-24": 0.4,
      "25-34": 0.6
    }
  },
  {
    "name": "country",
    "distribution": {
      "United States": 0.7,
      "Canada": 0.3
    }
  }
]
```

#### personas_json

Array of persona segments (points should sum to 1.0):

```json
[
  {
    "name": "Persona Name",
    "description": "Detailed persona description",
    "points": 0.5
  }
]
```

---

## GET /api/replica-simulate/debug

Debug endpoint to check installation access and permissions.

### Response

```json
{
  "installation_id": 104776403,
  "total_repos": 8,
  "repos": [
    {
      "name": "runreplica/replica-simulate",
      "private": true,
      "permissions": {
        "admin": false,
        "push": true,
        "pull": true
      }
    }
  ]
}
```

---

## Configuration

### Environment Variables

| Variable | Description |
|----------|-------------|
| `REPLICA_GITHUB_INSTALLATION_ID` | GitHub App installation ID for the runreplica org |
| `GITHUB_APP_ID` | GitHub App ID |
| `GITHUB_APP_PRIVATE_KEY` | GitHub App private key (PEM format) |

### GitHub App Permissions

The GitHub App must have the following repository permissions:
- **Actions**: Read and write (required to trigger workflows)
- **Contents**: Read (to access workflow files)

After updating app permissions, you must reinstall the app on the organization to apply the new permissions.