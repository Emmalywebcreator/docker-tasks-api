#!/usr/bin/env bash
set -euo pipefail

REPO_NAME="${REPO_NAME:-tasks-api}"
SRC_IMAGE="${SRC_IMAGE:-tasks-api:ci}"
TAG="${TAG:-$(git rev-parse --short=7 HEAD)}"

# create the repository if missing; tags can never be overwritten
if aws ecr describe-repositories \
  --repository-names "$REPO_NAME" >/dev/null 2>&1; then
  echo "Repository $REPO_NAME already exists."
else
  echo "Creating repository $REPO_NAME..."
  aws ecr create-repository \
    --repository-name "$REPO_NAME" \
    --image-tag-mutability IMMUTABLE >/dev/null
fi

REPO_URI=$(aws ecr describe-repositories --repository-names "$REPO_NAME" \
  --query 'repositories[0].repositoryUri' --output text)

aws ecr get-login-password | docker login --username AWS --password-stdin "${REPO_URI%%/*}"

docker tag "$SRC_IMAGE" "$REPO_URI:$TAG"
docker push "$REPO_URI:$TAG"

DIGEST=$(aws ecr describe-images --repository-name "$REPO_NAME" \
  --image-ids imageTag="$TAG" --query 'imageDetails[0].imageDigest' --output text)
test -n "$DIGEST" && test "$DIGEST" != "None"

# prove the registry serves it back by digest
docker pull "$REPO_URI@$DIGEST" >/dev/null

echo "pushed $REPO_URI:$TAG"
echo "digest $DIGEST"
echo "- \`$REPO_URI:$TAG\` → \`$DIGEST\`" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
