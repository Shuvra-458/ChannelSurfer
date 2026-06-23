.PHONY: help setup up dev run logs rebuild down clean nuke-volumes stop-local

# Colors for terminal output
CYAN  := \033[0;36m
RED   := \033[0;31m
RESET := \033[0m

# ---------------------------------------------------
# DEFAULT TARGET
# ---------------------------------------------------
help: ## Show this help message
	@echo ""
	@echo "$(CYAN)Enterprise Chat Application Commands:$(RESET)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'
	@echo ""

# ---------------------------------------------------
# DEVELOPMENT WORKFLOW (Fastest iteration)
# ---------------------------------------------------
setup: ## Download Go dependencies
	@echo "$(CYAN)Downloading Go modules...$(RESET)"
	go mod download

up: ## Start ONLY infrastructure (Postgres, MinIO, pgAdmin) in Docker
	@echo "$(CYAN)Starting infrastructure containers...$(RESET)"
	docker-compose up -d postgres minio pgadmin

dev: ## Run the Go backend locally (Run 'make up' first!)
	@echo "$(CYAN)Starting Go backend locally on port 8080...$(RESET)"
	go run cmd/server/main.go

stop-local: ## Kill the locally running Go backend process
	@pkill -f "go run cmd/server/main.go" || echo "No local Go server running."

# ---------------------------------------------------
# FULL DOCKER WORKFLOW (Slower, but isolated)
# ---------------------------------------------------
run: ## Build and run EVERYTHING (Backend + Infra) in Docker
	@echo "$(CYAN)Building and starting full stack in Docker...$(RESET)"
	docker-compose up -d --build

rebuild: ## Rebuild ONLY the backend Docker container and restart it
	@echo "$(CYAN)Rebuilding backend container...$(RESET)"
	docker-compose build --no-cache backend
	docker-compose up -d backend

# ---------------------------------------------------
# UTILITIES
# ---------------------------------------------------
logs: ## Tail logs from ALL running Docker containers
	@echo "$(CYAN)Tailing logs (Ctrl+C to exit)...$(RESET)"
	docker-compose logs -f

down: ## Stop and remove all Docker containers
	@echo "$(CYAN)Stopping containers...$(RESET)"
	docker-compose down

nuke-volumes: ## DELETE all database/minio volumes (DANGER! Requires 'make down' first)
	@echo "$(RED)WARNING: This will permanently delete all Postgres data and MinIO files!$(RESET)"
	@docker-compose down -v --remove-orphans

clean: ## Stop containers AND DELETE all data (Convenience wrapper for down + nuke)
	@echo "$(CYAN)Destroying containers and wiping volumes...$(RESET)"
	@docker-compose down -v