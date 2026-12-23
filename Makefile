# `make` runs everything: packages, local database, app. Busy ports are skipped automatically.
SHELL := /bin/bash
SUPABASE := npx --yes supabase@3.7.0
# Use Node 24 from nvm when it is there, whatever version the terminal has.
NODE24 := $(shell . "$${NVM_DIR:-$$HOME/.nvm}/nvm.sh" >/dev/null 2>&1; nvm which 24 2>/dev/null)
export PATH := $(if $(NODE24),$(dir $(NODE24)):)$(PATH)

.PHONY: dev docker db check stop help install node
.DEFAULT_GOAL := dev

dev: install db ## Run everything, with live reload (same as: make)
	@port=$$(node scripts/ports.mjs app) && echo "App: http://localhost:$$port" && APP_URL=http://localhost:$$port corepack pnpm exec next dev -p $$port

docker: db ## Run everything, with the app as its production Docker image
	@docker compose down 2>/dev/null; \
	export APP_PORT=$$(node scripts/ports.mjs app) && docker compose up --build --detach --wait --wait-timeout 60 && echo "App: http://localhost:$$APP_PORT"

db: node ## Start the local database and apply new migrations
	@docker info >/dev/null 2>&1 || { echo "Start Docker first, then run make again."; exit 1; }
	@umask 077; export $$(node scripts/ports.mjs db) && node scripts/local-auth.mjs >/dev/null && $(SUPABASE) db push --yes >/dev/null && \
	{ echo "# Written by make: local database only. Your own keys go in .env.local."; \
	  $(SUPABASE) status -o env --override-name api.url=SUPABASE_URL --override-name auth.publishable_key=SUPABASE_PUBLISHABLE_KEY --override-name auth.secret_key=SUPABASE_SECRET_KEY 2>/dev/null \
	  | grep -E '^SUPABASE_(URL|PUBLISHABLE_KEY|SECRET_KEY)=' | tr -d '"'; } > .env.development.local && \
	sed 's/127\.0\.0\.1/host.docker.internal/' .env.development.local > .env.docker.local && \
	echo "Database: http://localhost:$$SUPABASE_STUDIO_PORT"

check: install ## Lint, types and tests, before a pull request
	@corepack pnpm check

stop: ## Stop everything; the data stays
	@docker compose down
	@$(SUPABASE) stop

node:
	@node -e 'if (process.versions.node.split(".")[0] !== "24") { console.error("Node 24 is needed: nvm install 24"); process.exit(1) }'

install: node
	@corepack pnpm install --frozen-lockfile

help: ## Show these commands
	@grep -E '^[a-z]+:.*## [A-Z]' Makefile | sed -E 's/:.*## /\t/' | expand -t 10
