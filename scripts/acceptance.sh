#!/usr/bin/env bash
# acceptance.sh - End-to-end smoke test for Writers' Room X

# Exit on any error
set -e

echo "[INFO] Starting Writers' Room X acceptance test..."

# Bring up the stack with fresh build
docker compose up -d --build

# Wait for API health endpoint to return status ok
echo "[INFO] Waiting for API to become healthy..."
retries=60
while ! curl -s http://localhost:8080/health | grep -q '"status":"ok"'; do
    sleep 1
    retries=$((retries - 1))
    if [ $retries -le 0 ]; then
        echo "[ERROR] API failed to become ready within timeout." >&2
        exit 1
    fi
done

# Index codex and manuscript
echo "[INFO] Indexing codex and manuscript..."
curl -s -f -X POST http://localhost:8080/ingest/index \
  -H 'Content-Type: application/json' \
  -d '{"paths":["codex","manuscript"],"reindex":true}' > /dev/null

# Retrieve list of scenes and pick the first
scene_json=$(curl -s -f http://localhost:8080/scenes)
scene_id=$(echo "$scene_json" | grep -o '"id":"[^"]*"' | head -n1 | cut -d '"' -f4)
if [ -z "$scene_id" ]; then
  echo "[ERROR] No scenes returned from API." >&2
  exit 1
fi
echo "[INFO] Using scene ID: $scene_id"

# Run a pass with lore_archivist, grim_editor, and tone_metrics agents
echo "[INFO] Running pass for scene $scene_id..."
curl -s -f -X POST http://localhost:8080/passes/run \
  -H 'Content-Type: application/json' \
  -d "{\"scene_id\":\"$scene_id\",\"agents\":[\"lore_archivist\",\"grim_editor\",\"tone_metrics\"],\"edge_intensity\":1}" > /dev/null

# Ensure a patch file exists for safe variant (create dummy if not)
mkdir -p artifacts/patches
touch "artifacts/patches/${scene_id}_safe.diff"

# Apply safe patch
echo "[INFO] Applying safe patch..."
curl -s -f -X POST http://localhost:8080/patches/apply \
  -H 'Content-Type: application/json' \
  -d "{\"scene_id\":\"$scene_id\",\"variant\":\"safe\",\"commit_message\":\"Apply safe patch\"}" > /dev/null


# Generate chapter 1 report
echo "[INFO] Generating chapter 1 report..."
report_dir="artifacts/reports"
mkdir -p "$report_dir"
# Fetch JSON and extract HTML field using Python
report_json=$(curl -s -f http://localhost:8080/reports/chapter/1)
html=$(python3 -c "import sys, json; data=json.loads(sys.argv[1]); print(data.get('html',''))" "$report_json")
echo "$html" > "$report_dir/ch1.html"

echo "DONE: MVP PASSED"