/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   minishell.h                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/01/31 17:40:39 by rauer             #+#    #+#             */
/*   Updated: 2024/03/24 00:53:23 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef MINISHELL_H
# define MINISHELL_H
# include "string.h"
# include <dirent.h>
# include <stddef.h>
# include <stdlib.h>
# include <termios.h>
# define PROMT "minishell: "
# define PROMT_NL "> "

extern int			g_minishell_signal;
typedef enum e_chain
{
	END = 0,
	AND = 1,
	OR = 2,
	PIPE = 3,
	EXIT = 4
}					t_chain;

typedef enum e_branch_type
{
	T_NONE = 0,
	T_CMD = 1,
	T_ARG = 2,
	T_REDIR_IN = 3,
	T_REDIR_OUT = 4,
	T_APPEND = 5,
	T_HEREDOC = 6,
	T_Q_1 = 7,
	T_Q_2 = 8,
	T_PARENTHESIS = 9,
	T_PIPE = 10,
	T_AND = 11,
	T_OR = 12
}					t_branch_type;

typedef struct s_child
{
	int				pid;
	struct s_child	*next;
}					t_child;

typedef struct s_branch
{
	struct s_branch	*l;
	struct s_branch	*r;
	struct s_branch	*p;
	t_branch_type	t;
	t_string		s;
	int				pid;
}					t_branch;

typedef struct s_minishell
{
	t_branch		*stem;
	char			**env;
	int				envl;
	int				envc;
	int				sig;
	int				exit_code;
	int				exit;
	struct termios	term;
	t_child			*childs;
}					t_minishell;

int					buildin_error_export_identifier(t_minishell *m, char *s);
void				minishell_handler(int sig);
int					minishell_errorno(t_minishell *m, char *f, int i);
int					minishell_error_cmd_nf(t_minishell *m, char *s);
int					minishell_error(t_minishell *m, t_string msg, int code);
int					env_set(t_minishell *m, char *s);
int					env_unset(t_minishell *m, char *s);
t_string			env_get(t_minishell *m, char *s);
int					env_get_copy(t_minishell *m, t_string *value, char *n);
int					minishell_exit(t_minishell *m, int i);
int					minishell_error_arguments(t_minishell *m);
int					minishell_error_token(t_minishell *m, char *t);
int					minishell_error_allocation(t_minishell *m);
int					minishell_warning(t_string msg);
int					minishell_quotes(char c, int *flags);
t_branch			*branch_new(t_string s, t_branch_type t);
void				branch_clean(t_branch *b);
int					minishell_error_eof(t_minishell *m);
t_string			find_path(t_string args, t_string check, char type);
int					parse_input(t_minishell *m);
int					run_cmds(t_minishell *m);
char				*read_export(t_minishell *m, char *var);
char				*read_export(t_minishell *m, char *var);
int					set_export(t_minishell *m, char *var);
int					env_set(t_minishell *m, char *s);
int					env_set1(t_minishell *m, char *s, int i);
int					env_check(t_minishell *m, char *s);

#endif
