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

.PHONY: check lint test build exec

test: ; @timeout --kill-after=30s 10m ./tests/container/run test

check lint build exec:
	@./tests/container/run $@

