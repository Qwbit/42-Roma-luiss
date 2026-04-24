# **************************************************************************** #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2023/02/13 08:21:59 by dbaldoni          #+#    #+#              #
#    Updated: 2024/02/12 16:48:32 by dbaldoni         ###   ########.fr        #
#                                                                              #
# **************************************************************************** #

SOURCES = 	push_swap.c pushswap_function_a.c pushswap_function_b.c pushswap_function_ab.c \
			sorting.c sorting2.c sorting3.c sorting_utils.c init.c control.c\
			sorting_utils2.c bigsorting.c\

OBJECTS = $(SOURCES:.c=.o)
CC = gcc -g -fsanitize=address
CFLAGS = -Wall -Werror -Wextra

all: push_swap

push_swap: $(OBJECTS) libft/libft.a
	$(CC) -o $@ $(CFLAGS) -I./ -Llibft -lft $^

%.o: %.c
	$(CC) -c $(CFLAGS) -I./ $< -o $@

libft/libft.a:
	make -C libft

clean:
	rm -f $(OBJECTS)
	rm -f push_swap
	make -C libft clean
	rm -f libft/libft.a

fclean: clean
	push_swap
	rm -f push_swap
	make -C libft fclean

re: fclean all

.PHONY: all libft clean fclean re
