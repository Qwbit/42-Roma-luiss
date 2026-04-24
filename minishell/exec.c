/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   exec.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/15 17:05:15 by rauer             #+#    #+#             */
/*   Updated: 2024/03/23 23:47:08 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "exec.h"
#include "ft_sprintf.h"
#include "minishell.h"
#include <errno.h>
#include <signal.h>
#include <unistd.h>

int	close_unused(t_exec *e)
{
	if (e->in[1])
		close(e->in[1]);
	if (e->out[0])
		close(e->out[0]);
	return (0);
}

int	execute_buildin_parent(t_minishell *m, t_exec *e)
{
	int	r;

	close_unused(e);
	if (e->b == B_CD)
		r = buildin_cd(m, e);
	else if (e->b == B_EXPORT)
		r = buildin_export(m, e);
	else if (e->b == B_UNSET)
		r = buildin_unset(m, e);
	else if (e->b == B_EXIT)
		r = buildin_exit(m, e);
	m->exit_code = r;
	return (0);
}

int	execute_buildin_child(t_minishell *m, t_exec *e)
{
	int	r;

	if (e->b == B_ECHO)
		r = buildin_echo(m, e);
	else if (e->b == B_PWD)
		r = buildin_pwd(m, e);
	else if (e->b == B_ENV)
		r = buildin_env(m, e);
	else if (e->b == B_HEREDOC)
		r = buildin_heredoc(m, e);
	m->exit = r;
	return (-1);
}

int	fork_child(t_exec *e)
{
	close_unused(e);
	signal(SIGINT, SIG_DFL);
	signal(SIGQUIT, SIG_DFL);
	if (e->in[0])
		dup2(e->in[0], STDIN_FILENO);
	if (e->out[1])
		dup2(e->out[1], STDOUT_FILENO);
	if (e->err)
		dup2(e->err, STDERR_FILENO);
	return (0);
}
