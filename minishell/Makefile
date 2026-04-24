# **************************************************************************** #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2023/11/13 06:40:52 by racherom          #+#    #+#              #
#    Updated: 2024/03/24 00:48:48 by dbaldoni         ###   ########.fr        #
#                                                                              #
# **************************************************************************** #

NAME = minishell
SRC = buildin.c buildin1.c buildin_heredoc.c buildin_thread.c env.c env1.c exec.c exec1.c ft_split.c \
	ft_sprintf.c ft_substr.c minishell_branch.c minishell.c minishell1.c minishell_error.c minishell_error1.c\
	minishell_warning.c parser.c parser1.c parser2.c path.c run_cmds.c run_cmds1.c run_cmds2.c run_cmds3.c  run_cmds4.c string.c string_int.c \
	string1.c string2.c string_new.c buildin_error_exit.c
INC =
LIB = readline
HEADER = minishell.h string.h exec.h parser.h
OBJ = $(SRC:.c=.o)
GCC = gcc -Wall -Wextra -Werror

$(NAME): $(OBJ)
	$(GCC) $(DEBUG) $(addprefix -I, $(INC)) $(OBJ) $(addprefix -l, $(LIB)) -o $@

all: $(NAME)

%.o: %.c $(HEADER)
	$(GCC) $(DEBUG) -c $< -o $@

clean:
	rm -rf $(OBJ)

fclean: clean
	rm -rf $(NAME)

re: fclean all
