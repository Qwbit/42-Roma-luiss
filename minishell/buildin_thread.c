/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   buildin_thread.c                                   :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/09 09:39:38 by racherom          #+#    #+#             */
/*   Updated: 2024/03/23 23:30:03 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "exec.h"
#include "minishell.h"
#include <stdio.h>
#include <unistd.h>

int	buildin_echo(t_minishell *m, t_exec *e)
{
	int	i;
	int	j;

	i = 1;
	while (i < e->argc && e->argv[i][0] == '-' && e->argv[i][1] == 'n')
		i++;
	j = i;
	if (i < e->argc && e->argv[i])
		printf("%s", e->argv[i++]);
	while (i < e->argc && e->argv[i])
		printf(" %s", e->argv[i++]);
	if (j >= 1)
		printf("\n");
	(void)m;
	return (0);
}

int	buildin_pwd(t_minishell *m, t_exec *e)
{
	t_string	str;

	(void)e;
	str = env_get(m, "PWD");
	if (!str.s)
		return (minishell_error_allocation(m));
	printf("%s\n", str.s);
	free(str.s);
	return (0);
}

int	buildin_env(t_minishell *m, t_exec *e)
{
	int	i;

	(void)e;
	i = 0;
	while (i < m->envc)
	{
		if (m->env[i])
			printf("%s\n", m->env[i]);
		i++;
	}
	return (0);
}
