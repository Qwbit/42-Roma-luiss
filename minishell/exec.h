/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   exec.h                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/13 05:21:22 by racherom          #+#    #+#             */
/*   Updated: 2024/03/24 00:50:24 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef EXEC_H
# define EXEC_H
# include "minishell.h"
# include "string.h"

typedef enum e_buildin
{
	B_NO = 0,
	B_ECHO = 1,
	B_CD = 2,
	B_PWD = 3,
	B_EXPORT = 4,
	B_UNSET = 5,
	B_ENV = 6,
	B_EXIT = 7,
	B_HEREDOC = 8
}				t_buildin;

typedef struct s_argumentor
{
	t_branch	*b;
	t_string	s;
	t_string	env;
	t_string	name;
	size_t		i;
	size_t		j;
	int			flags;
}				t_argumentor;

typedef struct s_injector
{
	size_t		i;
	size_t		l;
	size_t		j;
	t_branch	*b;
	int			flags;
}				t_injector;

typedef struct s_exec
{
	int			argc;
	char		**argv;
	int			pid;
	int			in[2];
	int			out[2];
	int			err;
	t_buildin	b;
}				t_exec;

typedef struct s_executor
{
	int			in[2];
	int			out[2];
	int			pid;
}				t_executor;

t_buildin		buildin_parse(t_string s);
int				buildin_heredoc(t_minishell *m, t_exec *e);
int				buildin_echo(t_minishell *m, t_exec *e);
int				buildin_cd(t_minishell *m, t_exec *e);
int				buildin_pwd(t_minishell *m, t_exec *e);
int				buildin_export(t_minishell *m, t_exec *e);
int				buildin_unset(t_minishell *m, t_exec *e);
int				buildin_env(t_minishell *m, t_exec *e);
int				buildin_exit(t_minishell *m, t_exec *e);
int				execute(t_minishell *m, t_exec *e);
int				fork_child(t_exec *e);
int				execute_buildin_child(t_minishell *m, t_exec *e);
int				execute_buildin_parent(t_minishell *m, t_exec *e);
int				buildin_error_cd_no_file(t_minishell *m, char *f);
int				buildin_error_arguments(t_minishell *m, char *s);
int				buildin_error_export_identifier(t_minishell *m, char *s);
int				buildin_error_exit_numeric_argument(t_minishell *m, char *s);

int				arg_get_env(t_minishell *m, t_argumentor *a);
int				arg_insert_env(t_minishell *m, t_argumentor *a);
int				exec_init(t_minishell *m, t_exec *e);
int				set_pipe(int p1[2], int p2[2]);
int				create_pipe(int p[2]);
int				enrich_args(t_minishell *m, t_exec *e, t_branch *b);
int				arg_array(t_minishell *m, t_exec *e, t_branch *b);
int				overwrite_pipe(int p1[2], int p2[2]);

int				run_branch(t_minishell *m, t_executor *ex1, t_branch *b);
int				run_cmd(t_minishell *m, t_executor *ex, t_branch *b);
int				run_pipe(t_minishell *m, t_executor *ex1, t_executor *ex2,
					t_branch *b);
int				init_executor(t_minishell *m, t_executor *ex);

#endif
