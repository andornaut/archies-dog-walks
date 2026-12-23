.DEFAULT_GOAL := check

CHECK_TASKS := lint test build
BUILD_OUTPUTS := .cloudflare/output/v1
TEST_OUTPUTS :=
CONTAINER_BUILD_ARGS := NODE_VERSION=$(patsubst v%,%,$(shell cat .nvmrc))
CHECK_ADMISSION := tests/container/admit

override COMMAND := $(value COMMAND)
override TEST_ARGS := $(value TEST_ARGS)

export CHECK_TASKS BUILD_OUTPUTS TEST_OUTPUTS CONTAINER_BUILD_ARGS TEST_ARGS COMMAND
export CHECK_TIMEOUT_SECONDS CHECK_MEMORY CHECK_SCRATCH_SIZE CHECK_WORK_SIZE CHECK_TMP_SIZE CHECK_NETWORK_LINT CONTAINER_IMAGE
export CHECK_ADMISSION

.PHONY: check lint test build exec typecheck

check lint test build:
	@./tests/container/run $@

exec:
	@if [ -z "$${COMMAND}" ]; then printf '%s\n' "COMMAND is required: make exec COMMAND='...'" >&2; exit 2; fi
	@./tests/container/run $@

typecheck:
	@./tests/container/run command /opt/check/run typecheck

