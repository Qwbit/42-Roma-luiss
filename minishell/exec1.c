/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   exec1.c                                            :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/15 17:05:15 by rauer             #+#    #+#             */
/*   Updated: 2024/03/24 00:41:33 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "exec.h"
#include "ft_sprintf.h"
#include "minishell.h"
#include <errno.h>
#include <signal.h>
#include <unistd.h>

int	execute_extern(t_minishell *m, t_exec *e)
{
	t_string	str;
	t_string	path;

	str.s = 0;
	if (e->argv[0][0] == '.' || e->argv[0][0] == '/')
	{
		str = str_make_dup(e->argv[0]);
		if (!str.s)
			return (minishell_error_allocation(m));
	}
	else
	{
		path = env_get(m, "PATH");
		if (!path.s)
			return (minishell_error_allocation(m));
		str = find_path(path, str_make(e->argv[0]), 0);
		free(path.s);
	}
	if (!str.s)
		return (minishell_error_cmd_nf(m, e->argv[0]));
	execve(str.s, e->argv, m->env);
	free(str.s);
	minishell_errorno(m, e->argv[0], -1);
	return (-1);
}

int	execute(t_minishell *m, t_exec *e)
{
	if (e->b == B_CD || e->b == B_EXPORT || e->b == B_UNSET || e->b == B_EXIT)
		return (execute_buildin_parent(m, e));
	e->pid = fork();
	if (e->pid)
		return (e->pid);
	fork_child(e);
	if (e->b != B_NO)
		return (execute_buildin_child(m, e));
	m->exit = execute_extern(m, e);
	return (-1);
}
