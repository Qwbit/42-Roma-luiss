# **************************************************************************** #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2023/09/20 16:52:57 by dbaldoni          #+#    #+#              #
#    Updated: 2023/10/11 19:54:04 by dbaldoni         ###   ########.fr        #
#                                                                              #
# **************************************************************************** #

SOURCES = server.c client.c
OBJECTS = $(SOURCES:.c=.o)

CC = gcc -g -fsanitize=address
CFLAGS = -Wall -Werror -Wextra

all: server client

server: server.o libft
		$(CC) -o $@ $< -Llibft -lft 

client: client.o libft
		$(CC) -o $@ $< -Llibft -lft

%.o: %.c 
		$(CC) -c $(CFLAGS) $?

libft:
		make -C libft && cp libft/libft.a ..

clean:
		rm -f $(OBJECTS)
		make -C libft clean

fclean: clean
		rm -f server client libft/libft.a

re: fclean all

.PHONY: all libft clean fclean re
