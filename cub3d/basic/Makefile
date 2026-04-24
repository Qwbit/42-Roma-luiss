# **************************************************************************** #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: rauer <rauer@student.42roma.it>            +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2023/11/08 06:59:15 by rauer             #+#    #+#              #
#    Updated: 2024/05/30 14:21:43 by rauer            ###   ########.fr        #
#                                                                              #
# **************************************************************************** #

ifeq ($(shell uname), Linux)
OS = linux
else
OS = macos
endif
INC = . $(addprefix ../, $(LIB))
HEADER += $(wildcard $(addsuffix /*.h, $(INC)))

OBJ = $(SRC:.c=.o)

$(NAME): $(OBJ)
	ar rc $@ $?
	ranlib $@

all: $(NAME)

%.o: %.c $(HEADER)
	gcc -Wall -Wextra -Werror $(DEBUG) $(addprefix -I, $(INC)) -c $< -o $@

clean:
	rm -f *.o

fclean: clean
	rm -f $(NAME)

re: fclean all
