/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   env.c                                              :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/14 13:10:37 by racherom          #+#    #+#             */
/*   Updated: 2024/03/24 00:54:23 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"
#include "string.h"

int	env_check(t_minishell *m, char *s)
{
	if ((*s >= '0' && *s <= '9') || *s == '=')
		return (buildin_error_export_identifier(m, s));
	while (*s && *s != '=' && *s != '-' && *s != '+')
		s++;
	if (*s == '=')
		return (0);
	if (!*s)
		return (-1);
	return (buildin_error_export_identifier(m, s));
}

int	env_extend(t_minishell *m, int l)
{
	int		i;
	char	**tmp;

	tmp = malloc(sizeof(char *) * (m->envc + l + 1));
	if (!tmp)
		return (minishell_error_allocation(m));
	i = 0;
	m->envl = 0;
	while (i < m->envc)
	{
		if (m->env[i])
			tmp[m->envl++] = m->env[i];
		i++;
	}
	i = m->envl;
	m->envc += l;
	while (i <= m->envc)
		tmp[i++] = 0;
	free(m->env);
	m->env = tmp;
	return (0);
}

int	env_get_copy(t_minishell *m, t_string *value, char *n)
{
	int	i;
	int	j;

	i = 0;
	j = env_check(m, n);
	if (j >= 0)
		return (j);
	while (i < m->envc)
	{
		j = 0;
		while (m->env[i] && m->env[i][j] == n[j] && n[j] && n[j] != '=')
			j++;
		if (m->env[i] && m->env[i][j] == '=' && !n[j])
		{
			*value = str_make_dup(m->env[i] + j + 1);
			if (!*value->s)
				return (minishell_error_allocation(m));
			return (0);
		}
		i++;
	}
	return (-1);
}

int	env_unset(t_minishell *m, char *s)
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
		{
			free(m->env[i]);
			m->env[i] = 0;
			m->envl--;
			return (0);
		}
		i++;
	}
	return (-1);
}

int	env_set1(t_minishell *m, char *s, int i)
{
	if (i == m->envc)
	{
		if (env_extend(m, 5))
			return (12);
		i = m->envl;
	}
	if (m->env[i])
		free(m->env[i]);
	else
		m->envl++;
	m->env[i] = ft_strdup(s);
	if (!m->env[i])
		return (minishell_error_allocation(m));
	return (0);
}
