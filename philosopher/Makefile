NAME = philo

SRCS = \
		main.c action.c\
		init.c utils.c\
		parsing.c

FLAGS = -Wall -Werror -Wextra -g -pthread
CC = gcc $(FLAGS)
RM = rm -f

OBJS = $(SRCS:%.c=%.o)

$(NAME): $(OBJS)
		$(CC) $(OBJS) -o $(NAME)

all : $(NAME)

clean :
		$(RM) $(OBJS)

fclean : clean
		$(RM) $(NAME)

re : fclean all

.PHONY : all clean fclean re