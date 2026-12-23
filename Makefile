.DEFAULT_GOAL := check

CHECK_TASKS := lint test build
BUILD_OUTPUTS := .cloudflare/output/v1
TEST_OUTPUTS :=
CONTAINER_BUILD_ARGS := NODE_VERSION=$(patsubst v%,%,$(shell cat .nvmrc))
CHECK_ADMISSION := tests/container/admit
# The receipt and every path an art build writes (CHECK_PATHS in art/tools/build.ts).
ART_OUTPUTS := art/build-receipt.json public/art public/icons public/og-image.png shared/palette.json shared/roadside.json shared/verges.json
# The headless boot and loading tests, which also validate the shipped art and its manifest.
SMOKE_TESTS := src/pwa/launchGame.test.ts src/scenes/bootPhaserArt.test.ts src/scenes/loadingProgress.test.ts

override COMMAND := $(value COMMAND)
# ARGS counts only on the make command line: one left in the environment would narrow a full test run.
override ARGS := $(if $(filter command,$(origin ARGS)),$(value ARGS))

export CHECK_TASKS BUILD_OUTPUTS TEST_OUTPUTS CONTAINER_BUILD_ARGS ARGS COMMAND
export CHECK_TIMEOUT_SECONDS CHECK_MEMORY CHECK_SCRATCH_SIZE CHECK_WORK_SIZE CHECK_TMP_SIZE CHECK_NETWORK_LINT CONTAINER_IMAGE
export CHECK_ADMISSION

.PHONY: art-check art-regenerate check lint test build exec smoke typecheck

check lint test build:
	@./tests/container/run $@

exec:
	@if [ -z "$${COMMAND}" ]; then printf '%s\n' "COMMAND is required: make exec COMMAND='...'" >&2; exit 2; fi
	@./tests/container/run $@

# The delivery gate's boot check.
smoke:
	@ARGS='$(SMOKE_TESTS)' ./tests/container/run test

typecheck:
	@./tests/container/run command /opt/check/run typecheck

# Rebuilds every set, or SETS and the sets that read their exports, in a snapshot and fails on any
# difference. It writes nothing to the checkout.
art-check:
	@./tests/container/run command /opt/check/run art-check $(SETS)

# Regenerates the affected sets in a snapshot, or every set with ALL=1, then copies the receipt and
# the art outputs into the checkout. A failed or interrupted run copies nothing.
art-regenerate:
	@case "$(ALL)" in ''|1) ;; *) printf '%s\n' 'ALL must be 1 or unset.' >&2; exit 2 ;; esac
	@archive=$$(mktemp) && trap 'rm -f "$$archive"' EXIT \
		&& ./tests/container/run command /opt/check/run art-regenerate \
			$(if $(ALL),--regenerate-all,--regenerate) $(ART_OUTPUTS) > "$$archive" \
		&& tar --extract --file "$$archive" --no-same-owner -- $(ART_OUTPUTS)

