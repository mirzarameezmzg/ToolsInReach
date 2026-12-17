#!/usr/bin/env bash
set -euo pipefail

# Dedicated fixture database only. All credentials and data are synthetic.
db() {
    docker compose -f compose.yaml -f compose.worker.yaml -f tests/compose.staging.yaml exec -T db "$@"
}
web() {
    docker compose -f compose.yaml -f compose.worker.yaml -f tests/compose.staging.yaml exec -T app "$@"
}
admin_sql() {
    db mysql --user=root --password=fixture-root tools_test "$@"
}
admin_sql < private/schema.sql
admin_sql -e "CREATE USER IF NOT EXISTS 'runtime'@'%' IDENTIFIED BY 'fixture-runtime';
    GRANT SELECT, UPDATE ON tools_test.app_state TO 'runtime'@'%';"
write_fixture='require "private/common.php"; require "private/store.php";
    transaction(function (&$s) { $s["notices"]["fixture"] = "baseline"; });'
read_fixture='require "private/common.php"; require "private/store.php";
    echo transaction(fn ($s) => $s["notices"]["fixture"] ?? "missing", false);'
web php -r "$write_fixture"
admin_sql < private/schema.sql
test "$(web php -r "$read_fixture")" = baseline

backup=$(mktemp)
trap 'rm -f "$backup"' EXIT
db mysqldump --user=root --password=fixture-root --single-transaction --no-tablespaces tools_test > "$backup"
web php -r 'require "private/common.php"; require "private/store.php";
    try {
        transaction(function (&$s) { $s["notices"]["fixture"] = "uncommitted"; throw new LogicException("rollback fixture"); });
    } catch (LogicException $e) {
        if ($e->getMessage() !== "rollback fixture") exit(1);
    }'
test "$(web php -r "$read_fixture")" = baseline
web php -r 'require "private/common.php"; require "private/store.php";
    transaction(function (&$s) { $s["notices"]["fixture"] = "changed"; });'
test "$(web php -r "$read_fixture")" = changed
admin_sql < "$backup"
test "$(web php -r "$read_fixture")" = baseline
db mysql --user=root --password=fixture-root -e 'CREATE DATABASE tools_restore'
db mysql --user=root --password=fixture-root tools_restore < "$backup"
test "$(db mysql --user=root --password=fixture-root --batch --skip-column-names tools_restore     -e "SELECT JSON_UNQUOTE(JSON_EXTRACT(payload,'$.notices.fixture')) FROM app_state WHERE id=1")" = baseline
if web php -r '$p=new PDO(getenv("TOOLSHUB_DSN"),getenv("TOOLSHUB_DB_USER"),getenv("TOOLSHUB_DB_PASSWORD")); $p->exec("CREATE TABLE forbidden(id int)");'; then
    echo 'Runtime database credentials allowed DDL' >&2
    exit 1
fi
echo 'PASS: MySQL initialization, bootstrap reapply, transaction rollback, least privilege, in-place rollback and fresh restore'
