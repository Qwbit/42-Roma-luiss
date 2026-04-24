/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   run_cmds3.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/09 07:59:34 by racherom          #+#    #+#             */
/*   Updated: 2024/03/24 00:53:53 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "exec.h"
#include "ft_sprintf.h"
#include "minishell.h"
#include "string.h"
#include <fcntl.h>
#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int	close_after_use(t_executor *ex)
{
	if (ex->in[0])
		close(ex->in[0]);
	ex->in[0] = 0;
	if (ex->out[1])
		close(ex->out[1]);
	ex->out[1] = 0;
	return (0);
}

int	run_cmd(t_minishell *m, t_executor *ex, t_branch *b)
{
	t_exec	e;
	int		r;

	exec_init(m, &e);
	set_pipe(e.in, ex->in);
	set_pipe(e.out, ex->out);
	if (enrich_args(m, &e, b))
		return (0);
	if (arg_array(m, &e, b))
		return (0);
	e.b = buildin_parse(str_make(e.argv[0]));
	r = execute(m, &e);
	ex->pid = e.pid;
	free(e.argv);
	return (r);
}

int	wait_executor(t_minishell *m, t_executor *ex)
{
	int	r;

	r = 0;
	if (ex->pid > 0)
	{
		r = waitpid(ex->pid, &m->exit_code, 0);
	}
	ex->pid = 0;
	if (r < 0)
		minishell_errorno(m, "waitchild", -1);
	close_after_use(ex);
	return (r);
}

int	init_executor(t_minishell *m, t_executor *ex)
{
	(void)m;
	ex->in[0] = 0;
	ex->in[1] = 0;
	ex->out[0] = 0;
	ex->out[1] = 0;
	ex->pid = 0;
	return (0);
}

int	run_pipe(t_minishell *m, t_executor *ex1, t_executor *ex2, t_branch *b)
{
	t_executor	ex3;
	int			r;

	init_executor(m, &ex3);
	if (ex2)
		set_pipe(ex3.in, ex2->out);
	else
		set_pipe(ex3.in, ex1->in);
	if (b->r)
		create_pipe(ex3.out);
	else
		set_pipe(ex3.out, ex1->out);
	r = run_branch(m, &ex3, b->l);
	if (r <= 0)
		return (-1);
	if (ex2)
		r = wait_executor(m, ex2);
	if (r < 0 || m->exit >= 0)
		return (0);
	if (b->r)
		return (run_pipe(m, ex1, &ex3, b->r));
	close_after_use(&ex3);
	return (ex3.pid);
}
