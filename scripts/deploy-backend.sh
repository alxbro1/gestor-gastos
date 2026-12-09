#!/usr/bin/env bash
set -euo pipefail

DEPLOY_HOST="${DEPLOY_HOST:-mi-servidor}"
DEPLOY_DIR="${DEPLOY_DIR:-/root/gestor-gastos/app}"
DEPLOY_BRANCH="${DEPLOY_BRANCH:-master}"
DEPLOY_HEALTH_URL="${DEPLOY_HEALTH_URL:-http://127.0.0.1:3001/docs}"
DEPLOY_HEALTH_RETRIES="${DEPLOY_HEALTH_RETRIES:-30}"
DEPLOY_PUBLIC_URL="${DEPLOY_PUBLIC_URL:-}"
DRY_RUN="false"
SKIP_LOCAL_CHECKS="false"
SKIP_MIGRATIONS="false"
ROLLBACK_MODE="false"
ROLLBACK_TARGET=""

print_usage() {
  cat <<'EOF'
Usage: ./scripts/deploy-backend.sh [options]

Options:
  --host <ssh-host>          SSH host or alias (default: mi-servidor)
  --dir <remote-dir>         Remote repository directory (default: /root/gestor-gastos/app)
  --branch <branch>          Git branch to deploy (default: master)
  --health-url <url>         Remote health check URL (default: http://127.0.0.1:3001/docs)
  --public-url <url>         Optional public URL to verify from local machine after deploy
  --retries <count>          Health check retry attempts, 2s apart (default: 30)
  --dry-run                  Preview pending commits on the server without deploying
  --skip-local-checks        Skip local git clean and origin sync validation
  --skip-migrations          Skip explicit migration run before starting the API container
  --rollback [commit]        Roll back to previous deployed commit or specified commit SHA
  -h, --help                 Show this help message

Environment variables:
  DEPLOY_HOST, DEPLOY_DIR, DEPLOY_BRANCH, DEPLOY_HEALTH_URL, DEPLOY_HEALTH_RETRIES, DEPLOY_PUBLIC_URL
EOF
}

fail_with_message() {
  printf 'Error: %s\n' "$1" >&2
  exit 1
}

require_option_value() {
  local option_name="$1"
  local option_value="${2:-}"
  if [[ -z "$option_value" || "$option_value" == -* ]]; then
    fail_with_message "Option ${option_name} requires a value."
  fi
}

parse_arguments() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --host)
        require_option_value "$1" "${2:-}"
        DEPLOY_HOST="$2"
        shift 2
        ;;
      --dir)
        require_option_value "$1" "${2:-}"
        DEPLOY_DIR="$2"
        shift 2
        ;;
      --branch)
        require_option_value "$1" "${2:-}"
        DEPLOY_BRANCH="$2"
        shift 2
        ;;
      --health-url)
        require_option_value "$1" "${2:-}"
        DEPLOY_HEALTH_URL="$2"
        shift 2
        ;;
      --public-url)
        require_option_value "$1" "${2:-}"
        DEPLOY_PUBLIC_URL="$2"
        shift 2
        ;;
      --retries)
        require_option_value "$1" "${2:-}"
        if ! [[ "$2" =~ ^[1-9][0-9]*$ ]]; then
          fail_with_message "--retries must be a positive integer."
        fi
        DEPLOY_HEALTH_RETRIES="$2"
        shift 2
        ;;
      --dry-run)
        DRY_RUN="true"
        shift
        ;;
      --skip-local-checks)
        SKIP_LOCAL_CHECKS="true"
        shift
        ;;
      --skip-migrations)
        SKIP_MIGRATIONS="true"
        shift
        ;;
      --rollback)
        ROLLBACK_MODE="true"
        if [[ $# -ge 2 && -n "${2:-}" && "${2:-}" != -* ]]; then
          ROLLBACK_TARGET="$2"
          shift 2
        else
          shift
        fi
        ;;
      -h|--help)
        print_usage
        exit 0
        ;;
      *)
        fail_with_message "Unknown option: $1. Use --help for usage."
        ;;
    esac
  done
}

ensure_local_prerequisites() {
  command -v ssh >/dev/null 2>&1 || fail_with_message "ssh is required locally."
  command -v git >/dev/null 2>&1 || fail_with_message "git is required locally."
  if [[ -n "$DEPLOY_PUBLIC_URL" ]]; then
    command -v curl >/dev/null 2>&1 || fail_with_message "curl is required locally when --public-url is set."
  fi
}

ensure_local_git_synced() {
  if [[ "$SKIP_LOCAL_CHECKS" == "true" || "$ROLLBACK_MODE" == "true" ]]; then
    return 0
  fi

  git rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail_with_message "Current directory is not a git repository."

  if [[ -n "$(git status --porcelain)" ]]; then
    fail_with_message "Local working tree has uncommitted changes. Commit and push first, or pass --skip-local-checks."
  fi

  printf 'Checking local git sync against origin/%s...\n' "$DEPLOY_BRANCH"
  git fetch origin "$DEPLOY_BRANCH"

  local local_head
  local remote_head
  local_head="$(git rev-parse HEAD)"
  remote_head="$(git rev-parse "origin/${DEPLOY_BRANCH}")"

  if [[ "$local_head" != "$remote_head" ]]; then
    fail_with_message "Local HEAD (${local_head:0:7}) differs from origin/${DEPLOY_BRANCH} (${remote_head:0:7}). Push with 'git push origin ${DEPLOY_BRANCH}' or align your branch, or pass --skip-local-checks."
  fi
}

run_remote_deploy() {
  local remote_args
  remote_args="$(printf '%q ' "$DEPLOY_DIR" "$DEPLOY_BRANCH" "$DEPLOY_HEALTH_URL" "$DEPLOY_HEALTH_RETRIES" "$DRY_RUN" "$SKIP_MIGRATIONS" "$ROLLBACK_MODE" "$ROLLBACK_TARGET")"

  printf 'Connecting to %s...\n' "$DEPLOY_HOST"
  ssh "$DEPLOY_HOST" "bash -s -- ${remote_args}" <<'REMOTE_SCRIPT'
set -euo pipefail

deploy_dir="$1"
deploy_branch="$2"
health_url="$3"
health_retries="$4"
dry_run="$5"
skip_migrations="$6"
rollback_mode="$7"
rollback_target="${8:-}"

state_file="$(dirname "$deploy_dir")/.last_deploy_commit"

if [[ ! -d "$deploy_dir/.git" ]]; then
  printf 'Error: %s is not a git repository.\n' "$deploy_dir" >&2
  exit 1
fi

if [[ ! -s "$deploy_dir/infra/.env" ]]; then
  printf 'Error: %s/infra/.env is missing or empty.\n' "$deploy_dir" >&2
  exit 1
fi

cd "$deploy_dir"

if [[ -n "$(git status --porcelain)" ]]; then
  printf 'Error: Remote repository at %s has uncommitted changes.\n' "$deploy_dir" >&2
  exit 1
fi

previous_commit="$(git rev-parse HEAD)"
GIT_TERMINAL_PROMPT=0 git fetch origin "$deploy_branch"

if [[ "$dry_run" == "true" ]]; then
  target_commit="$(git rev-parse "origin/${deploy_branch}")"
  printf 'Current server commit: %s\n' "${previous_commit:0:7}"
  printf 'Target origin/%s commit: %s\n' "$deploy_branch" "${target_commit:0:7}"
  if [[ "$previous_commit" == "$target_commit" ]]; then
    printf 'Server is already up to date.\n'
  else
    printf 'Pending commits to deploy:\n'
    git log --oneline "${previous_commit}..origin/${deploy_branch}"
  fi
  exit 0
fi

if [[ "$rollback_mode" == "true" ]]; then
  if [[ -z "$rollback_target" ]]; then
    if [[ ! -s "$state_file" ]]; then
      printf 'Error: No saved previous deploy commit found at %s. Pass an explicit commit SHA.\n' "$state_file" >&2
      exit 1
    fi
    rollback_target="$(cat "$state_file")"
  fi
  if ! git cat-file -e "${rollback_target}^{commit}" 2>/dev/null; then
    printf 'Error: Commit %s not found in remote repository.\n' "$rollback_target" >&2
    exit 1
  fi
  printf 'Rolling back from %s to %s...\n' "${previous_commit:0:7}" "${rollback_target:0:7}"
  git checkout --detach "$rollback_target"
else
  git checkout "$deploy_branch"
  git pull --ff-only origin "$deploy_branch"
  new_commit="$(git rev-parse HEAD)"
  if [[ "$previous_commit" != "$new_commit" ]]; then
    printf '%s\n' "$previous_commit" > "$state_file"
  fi
fi

deployed_commit="$(git rev-parse --short HEAD)"

cd "$deploy_dir/infra"
printf 'Building API image for commit %s...\n' "$deployed_commit"
docker compose build api

printf 'Ensuring MySQL service is healthy...\n'
docker compose up -d --wait mysql

if [[ "$skip_migrations" != "true" ]]; then
  printf 'Running database migrations and seeds...\n'
  docker compose run --rm api node dist/database/seeds/run-migrations-and-seed.js
fi

printf 'Starting API container for commit %s...\n' "$deployed_commit"
docker compose up -d api

healthy="false"
for ((attempt = 1; attempt <= health_retries; attempt++)); do
  if curl -fsS -o /dev/null "$health_url" 2>/dev/null; then
    healthy="true"
    break
  fi
  api_container_id="$(docker compose ps -q api)"
  if [[ -n "$api_container_id" ]]; then
    container_status="$(docker inspect --format '{{.State.Status}}' "$api_container_id" 2>/dev/null || true)"
    if [[ "$container_status" == "exited" || "$container_status" == "dead" ]]; then
      break
    fi
  fi
  sleep 2
done

if [[ "$healthy" != "true" ]]; then
  printf 'Error: API failed health check at %s after %s attempts.\n' "$health_url" "$health_retries" >&2
  docker compose ps >&2
  docker compose logs --tail=60 api >&2
  printf 'To roll back, run: ./scripts/deploy-backend.sh --rollback %s\n' "$previous_commit" >&2
  exit 1
fi

docker image prune -f >/dev/null 2>&1 || true
docker compose ps
printf 'Backend deploy succeeded at commit %s.\n' "$deployed_commit"
REMOTE_SCRIPT
}

verify_public_endpoint() {
  if [[ "$DRY_RUN" == "false" && -n "$DEPLOY_PUBLIC_URL" ]]; then
    printf 'Verifying public endpoint %s...\n' "$DEPLOY_PUBLIC_URL"
    curl -fsS -o /dev/null "$DEPLOY_PUBLIC_URL" || fail_with_message "Public endpoint check failed at ${DEPLOY_PUBLIC_URL}."
    printf 'Public endpoint responded successfully.\n'
  fi
}

main() {
  parse_arguments "$@"
  ensure_local_prerequisites
  ensure_local_git_synced
  run_remote_deploy
  verify_public_endpoint
}

main "$@"
