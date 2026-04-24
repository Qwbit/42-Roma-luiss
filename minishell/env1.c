/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   env1.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/14 13:10:37 by racherom          #+#    #+#             */
/*   Updated: 2024/03/24 00:54:05 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"
#include "string.h"

int	env_set(t_minishell *m, char *s)
{
	int	i;
	int	j;

	i = env_check(m, s);
	if (i)
		return (i);
	while (i < m->envc)
	{
		j = 0;
		while (m->env[i] && m->env[i][j] == s[j] && s[j] && s[j] != '=')
			j++;
		if (m->env[i] && m->env[i][j] == '=' && s[j] == '=')
			break ;
		i++;
	}
	return (env_set1(m, s, i));
}

t_string	env_get(t_minishell *m, char *s)
{
	int	i;
	int	j;

	i = 0;
	while (i < m->envc)
	{
		j = 0;
		while (m->env[i] && m->env[i][j] == s[j] && s[j] && s[j] != '=')
			j++;
		if (m->env[i] && m->env[i][j] == '=' && !s[j])
			return (str_make_dup(m->env[i] + j + 1));
		i++;
	}
	return (str_make(0));
}
