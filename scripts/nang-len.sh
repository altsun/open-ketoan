#!/usr/bin/env bash
# [2026-12-13 07:40 PM Johnny Chu - Chu Hoàng Anh] REL-0.6.0 — nâng bản cài từ mã nguồn lên ĐÚNG một bản phát hành; cap-nhat.sh chạy git pull nên lấy main, không phải bản phát hành
# =============================================================================
# Nâng bản cài (git clone + Docker, một site) lên đúng một thẻ phát hành. Chạy trong thư mục cài:
#
#   git fetch --tags origin
#   git show origin/main:scripts/nang-len.sh > /tmp/nang-len.sh
#   bash /tmp/nang-len.sh v0.6.0            (thêm --yes để không hỏi)
#
# Thứ tự: kiểm điều kiện → sao lưu → đổi mã sang thẻ → dựng ảnh (bản cũ vẫn chạy) → dừng api → sao lưu lần nữa
# → bật bản mới → chờ sẵn sàng. Lỗi trước khi bật bản mới: tự trở lại mã cũ. Lỗi sau đó: in lệnh lùi.
# =============================================================================
set -euo pipefail

dung() { echo "DỪNG: $1" >&2; exit 1; }
env_val() { grep -E "^$1=" .env | tail -n1 | cut -d= -f2- | tr -d '\r"' || true; }

main() {
  local ban="" yes=0 a
  for a in "$@"; do case "$a" in --yes) yes=1 ;; -*) dung "không hiểu tham số $a" ;; *) ban="$a" ;; esac; done
  [ -n "$ban" ] || dung "dùng: bash nang-len.sh <thẻ> [--yes], ví dụ v0.6.0"

  cd "$(git rev-parse --show-toplevel 2>/dev/null)" || dung "không ở trong thư mục cài (git clone)"
  [ -f docker-compose.yml ] && [ -f scripts/sao-luu.sh ] || dung "không thấy docker-compose.yml / scripts/sao-luu.sh ở đây"
  [ -f .env ] || dung "chưa có tệp .env"
  command -v docker >/dev/null && docker compose version >/dev/null 2>&1 || dung "cần Docker và docker compose"

  echo "== 1. Kiểm điều kiện"
  git fetch --quiet --tags origin || dung "không tải được thẻ từ máy chủ git"
  git rev-parse -q --verify "refs/tags/$ban^{commit}" >/dev/null || dung "không có thẻ $ban"
  [ -z "$(git status --porcelain --untracked-files=no)" ] || dung "có tệp đã sửa tay (git status). Cất hoặc bỏ thay đổi rồi chạy lại"
  [ "$(env_val SITE_MODE)" != multi ] || dung "bản cài nhiều site (SITE_MODE=multi): script này chưa hỗ trợ, chưa đổi gì"
  local rt; rt="$(env_val KETOAN_RUNTIME)"
  [ -z "$rt" ] || [ "$rt" = uar ] || dung ".env còn KETOAN_RUNTIME=$rt. Xoá dòng đó (bản mới không còn runtime cũ) rồi chạy lại"
  local seeds f thieu=""; seeds="$(env_val SEEDS_DIR)"
  if [ -n "$seeds" ]; then
    [ -d "$seeds" ] || dung "SEEDS_DIR=$seeds không phải thư mục trên máy này"
    while IFS= read -r f; do [ -f "$seeds/${f#db/seeds/}" ] || thieu="$thieu ${f#db/seeds/}"; done < <(git ls-tree -r --name-only "$ban" db/seeds/ | grep -v 'README\.md$' || true)
    [ -z "$thieu" ] || dung "SEEDS_DIR thiếu tệp mà bản $ban có:$thieu"
  fi

  local cu moc
  cu="$(git rev-parse HEAD)"
  moc="$(git symbolic-ref -q --short HEAD || echo "$cu")"
  [ "$cu" != "$(git rev-parse "$ban^{commit}")" ] || { echo "Đang ở đúng $ban, không có gì để nâng."; exit 0; }

  # Bộ giám sát đang chạy thì ghép đúng tệp compose của nó (như cap-nhat.sh), để api giữ cấu hình gửi trace.
  local DC=(docker compose) proj
  proj="${COMPOSE_PROJECT_NAME:-$(env_val COMPOSE_PROJECT_NAME)}"
  proj="${proj:-$(grep -E '^name:' docker-compose.yml | awk '{print $2}' | tr -d '\r')}"
  if [ -f infrastructure/monitoring/docker-compose.monitoring.yml ] \
    && docker ps -q --filter "label=com.docker.compose.project=$proj" --filter "label=com.docker.compose.service=otel-collector" 2>/dev/null | grep -q .; then
    DC+=(-f docker-compose.yml -f infrastructure/monitoring/docker-compose.monitoring.yml)
    if docker info --format '{{.OperatingSystem}}' 2>/dev/null | grep -qi 'docker desktop'; then DC+=(-f infrastructure/monitoring/docker-compose.desktop.yml); fi
    echo "   bộ giám sát đang chạy: ghép tệp giám sát"
  fi
  "${DC[@]}" ps --status running db 2>/dev/null | grep -q db || dung "cơ sở dữ liệu (dịch vụ db) chưa chạy — bật lên rồi chạy lại để còn sao lưu được"

  echo "   $(git describe --tags --always) → $ban · dự án Docker: $proj"
  if [ "$yes" != 1 ]; then
    [ -t 0 ] || dung "không có bàn phím để xác nhận: thêm --yes"
    local ans; read -r -p "Tiếp tục nâng cấp? (c/K) " ans
    case "$ans" in c|C|y|Y|co|có|yes) ;; *) echo "Đã huỷ, chưa đổi gì."; exit 0 ;; esac
  fi

  echo "== 2. Sao lưu trước khi đổi mã"
  ./scripts/sao-luu.sh

  echo "== 3. Đổi mã sang $ban và dựng ảnh (bản đang chạy chưa bị chạm)"
  git checkout --quiet "$ban"
  export BIZCITY_GIT_SHA; BIZCITY_GIT_SHA="$(git rev-parse HEAD)"
  if ! "${DC[@]}" build; then
    git checkout --quiet "$moc"
    dung "dựng ảnh $ban hỏng — đã về lại mã cũ, ứng dụng cũ vẫn chạy"
  fi

  echo "== 4. Dừng api, sao lưu bản dùng để lùi"
  "${DC[@]}" stop api >/dev/null
  local moi_nhat
  if ! ./scripts/sao-luu.sh; then
    git checkout --quiet "$moc"; "${DC[@]}" start api >/dev/null
    dung "sao lưu lỗi — đã về lại mã cũ và bật lại api cũ"
  fi
  moi_nhat="$(ls -1t "${BACKUP_DIR:-./backups}"/ketoan-*.sql.gz | head -1)"

  in_lui() {
    echo "" >&2
    echo "== LỆNH LÙI (chạy lần lượt trong $(pwd); chạy --khoi-phuc TRƯỚC khi đổi mã):" >&2
    echo "   ${DC[*]} stop api" >&2
    echo "   ./scripts/sao-luu.sh --khoi-phuc $moi_nhat" >&2
    echo "   git checkout $(git rev-parse --short "$cu")" >&2
    echo "   ${DC[*]} up -d --build" >&2
    echo "   Đừng dùng 'gunzip … | psql' để lùi." >&2
  }

  echo "== 5. Bật bản mới (job db-migrate nâng cơ sở dữ liệu)"
  if ! "${DC[@]}" up -d; then
    echo "LỖI khi khởi động. Nhật ký db-migrate:" >&2; "${DC[@]}" logs --tail 40 db-migrate >&2 || true
    in_lui; exit 1
  fi

  echo "== 6. Chờ api sẵn sàng"
  local i st=starting
  for i in $(seq 1 80); do
    st="$(docker inspect --format '{{.State.Health.Status}}' "$("${DC[@]}" ps -q api)" 2>/dev/null || echo starting)"
    [ "$st" = healthy ] && break
    sleep 3
  done
  if [ "$st" != healthy ]; then
    echo "LỖI: api chưa sẵn sàng sau 4 phút ($st):" >&2; "${DC[@]}" logs --tail 40 api >&2 || true
    in_lui; exit 1
  fi
  "${DC[@]}" ps
  echo "✔ Đã lên $ban. Bản sao lưu dùng để lùi: $moi_nhat"
  echo "  Kiểm: bảng cân đối phát sinh, công nợ, tồn kho; GET /api/v1/system/diagnostics."
  in_lui
}

main "$@"; exit $?
