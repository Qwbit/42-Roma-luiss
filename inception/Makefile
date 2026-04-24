COMPOSE_FILE = srcs/docker-compose.yml

all: up

up:
	@mkdir -p /home/$(USER)/data/mariadb
	@mkdir -p /home/$(USER)/data/wordpress
	docker-compose -f $(COMPOSE_FILE) up -d --build

down:
	docker-compose -f $(COMPOSE_FILE) down

stop:
	docker-compose -f $(COMPOSE_FILE) stop

start:
	docker-compose -f $(COMPOSE_FILE) start

restart: down up

logs:
	docker-compose -f $(COMPOSE_FILE) logs -f

clean: down
	docker system prune -af
	docker volume prune -f

fclean: clean
	@sudo rm -rf /home/$(USER)/data
	docker system prune -af --volumes

re: fclean up

.PHONY: all up down stop start restart logs clean fclean re
