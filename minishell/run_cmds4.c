/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   run_cmds4.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/09 07:59:34 by racherom          #+#    #+#             */
/*   Updated: 2024/03/24 00:47:59 by dbaldoni         ###   ########.fr       */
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

int	run_branch(t_minishell *m, t_executor *ex1, t_branch *b)
{
	int	pid;

	if (b->t == T_PIPE)
		return (run_pipe(m, ex1, 0, b));
	if (b->t >= T_ARG && b->t <= T_HEREDOC)
		return (run_cmd(m, ex1, b));
	pid = run_branch(m, ex1, b->l);
	if (pid < 0)
		return (pid);
	if (pid > 0)
	{
		waitpid(pid, &m->exit_code, 0);
		pid = 0;
	}
	if (!b->r || m->exit >= 0 || (b->t == T_AND && m->exit_code)
		|| (b->t == T_OR && !m->exit_code))
		return (0);
	return (run_branch(m, ex1, b->r));
}

int	run_cmds(t_minishell *m)
{
	int			pid;
	t_executor	ex;

	init_executor(m, &ex);
	pid = run_branch(m, &ex, m->stem);
	if (pid > 0)
		waitpid(pid, &m->exit_code, 0);
	return (m->exit_code);
}
