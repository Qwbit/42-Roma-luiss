/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   buildin1.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/09 09:38:21 by racherom          #+#    #+#             */
/*   Updated: 2024/03/23 18:18:37 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "exec.h"
#include "minishell.h"
#include "string.h"
#include <limits.h>
#include <stdio.h>
#include <unistd.h>

int	read_strcmp(char *s1, char *s2)
{
	int	i;

	i = 0;
	while (s1[i] && s2[i] && s1[i] != '=')
	{
		if (s1[i] != s2[i])
			return (0);
		i++;
	}
	return (!s2[i]);
}

int	buildin_export(t_minishell *m, t_exec *e)
{
	int		i;
	int		r;
	char	*tmp;

	i = 1;
	if (e->argc <= 1)
		return (0);
	while (i < e->argc)
	{
		tmp = ft_strdup(e->argv[i]);
		if (!tmp)
			return (minishell_error_allocation(m));
		r = env_set(m, tmp);
		if (r)
			free(tmp);
		if (r > 0)
			return (r);
		i++;
	}
	return (0);
}

int	buildin_unset(t_minishell *m, t_exec *e)
{
	int	i;

	i = 1;
	while (i < e->argc)
		env_unset(m, e->argv[i++]);
	return (0);
}

int	buildin_exit(t_minishell *m, t_exec *e)
{
	int	i;

	if (e->argc > 2)
		return (buildin_error_arguments(m, "exit"));
	if (e->argc < 2)
		return (minishell_exit(m, m->exit_code));
	i = 0;
	m->exit_code = 0;
	if (e->argv[1][i] == '+' || e->argv[1][i] == '-')
		i++;
	while (e->argv[1][i] >= '0' && e->argv[1][i] <= '9')
	{
		if ((m->exit_code * 10) / 10 != m->exit_code)
			break ;
		m->exit_code *= 10;
		m->exit_code += e->argv[1][i++] - '0';
	}
	if (e->argv[1][0] == '-')
		m->exit_code = 256 - m->exit_code;
	if (e->argv[1][i] || m->exit_code < 0)
		return (buildin_error_exit_numeric_argument(m, e->argv[1]));
	return (minishell_exit(m, m->exit_code));
}
