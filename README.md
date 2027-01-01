# docker-tasks-api

A Tasks REST API built with Express, TypeScript and PostgreSQL.

This project was developed over 14 days as a hands-on DevOps learning journey, covering containerization, Docker Compose, container security, resource management, CI/CD, vulnerability scanning and deployment using Floci as a local AWS emulator.

## Getting started

### Prerequisites

- Docker
- Docker Compose
- Git

### Run locally

Clone the repository:

    git clone https://github.com/Emmalywebcreator/docker-tasks-api.git
    cd docker-tasks-api

Start the application:

    docker compose up -d --wait

Check application health:

    curl http://localhost:3009/health

Create a task:

    curl -X POST http://localhost:3009/tasks \
      -H 'Content-Type: application/json' \
      -d '{"title":"My first task"}'

Stop the application:

    docker compose down

To remove the database volume as well:

    docker compose down -v

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Application and database health |
| GET | `/tasks` | List tasks |
| POST | `/tasks` | Create a task |
| GET | `/tasks/:id` | Retrieve a task |
| PATCH | `/tasks/:id` | Update a task |
| DELETE | `/tasks/:id` | Delete a task |

Each task includes `id`, `title`, `done`, `created_at` and `updated_at`.

## Architecture

    Client
       |
       v
    Express API (Node.js + TypeScript)
       |
       v
    PostgreSQL
       |
       | persists data in
       v
    Named Docker volume

The API and database run as separate containers. PostgreSQL data is stored in a named volume so it survives API container replacement.

## Container design and security

- Multistage Docker build separates build dependencies from the runtime image.
- Distroless runtime image reduces the attack surface.
- Non-root execution reduces privileges.
- Read-only filesystem limits filesystem modifications.
- Linux capabilities are dropped with `cap_drop: ALL`.
- `init: true` helps manage process signals and child processes.
- API resource limits: 256 MB memory, 0.5 CPU and 100 processes.
- Health checks help verify application and database readiness.

The Docker image content size observed during this project was approximately 63.1 MB.

## CI/CD pipeline

GitHub Actions automates the delivery workflow.

1. TypeScript type checking.
2. Docker image build.
3. Application smoke tests.
4. Trivy vulnerability scanning.
5. Publishing the tested and scanned image to the local ECR emulator on pushes to `main`.

The image is tagged using the Git commit SHA. ECR repository tags are configured as immutable.

A weekly scheduled workflow also rebuilds and rescans the image.

## Security scanning

Trivy scans the Docker image for known vulnerabilities in operating system packages and application dependencies.

The Day 13 scan reported zero known vulnerabilities.

A clean scan is not a guarantee of complete security; vulnerability databases and dependencies should be checked regularly.

## Resource management

The Compose API service has the following configured limits:

| Resource | Limit |
|---|---:|
| Memory | 256 MB |
| CPU | 0.5 core |
| Processes | 100 |

An intentional memory-exhaustion test using a 32 MB container produced exit code `137`, with Docker reporting `OOMKilled=true`.

## ECS and RDS practice with Floci

Floci was used to practise AWS service workflows locally.

The project explored:

- ECS cluster and service creation.
- Fargate-compatible task definitions.
- IAM execution role configuration.
- ECR image publishing and retrieval by digest.
- RDS PostgreSQL connectivity.
- CloudWatch Logs integration.
- ECS task replacement and application data persistence.

The ECS task definition requested 512 MiB memory and 0.25 vCPU. Docker inspection confirmed those limits were applied by Floci.

### Graceful shutdown

Stopping an ECS task produced the following application logs:

    SIGTERM received, shutting down
    Shutdown complete

This confirmed that the application's SIGTERM handler executed during the simulated task shutdown.

## Floci versus real AWS

| Area | Local lab with Floci | Real AWS |
|---|---|---|
| AWS services | Local emulator | Managed AWS services |
| ECR registry access | Local HTTP configuration | HTTPS |
| CI credentials | Test credentials | OIDC-based role assumption |
| Database host | Floci proxy hostname | RDS endpoint |
| Database password | Plain text lab configuration | Secrets Manager recommended |
| Task access | Docker container IP for testing | Normally through a load balancer |
| IAM and networking | Emulator behaviour | AWS-enforced permissions and networking |

Floci is an AWS emulator. Successful local experiments do not establish that the same configuration has been deployed to real AWS infrastructure.

## Exit codes

| Exit code | General meaning | Project observation |
|---|---|---|
| 0 | Successful termination | General process exit behaviour |
| 1 | General application error | Not independently tested here |
| 127 | Command not found | Not independently tested here |
| 137 | SIGKILL | Confirmed with `OOMKilled=true` |
| 143 | SIGTERM | SIGTERM handler execution confirmed; exit code not independently recorded |

## Known limitations and learning notes

- The database password is stored as plain text for this learning environment. Use a secrets manager in production.
- Floci does not reproduce every behaviour of real AWS.
- The task container was accessed directly by its Docker network IP during local testing.
- Trivy findings are based on the vulnerability information available at scan time.
- The local emulator and its resources are intended for development and learning, not production workloads.

## Maintenance

- Review and update pinned images and GitHub Actions versions periodically.
- Rebuild images regularly to pick up base-image security updates.
- Rerun vulnerability scans as new CVEs are published.
- Keep production credentials and secrets out of source control.

---

Built as part of a 14-day hands-on DevOps learning journey.
