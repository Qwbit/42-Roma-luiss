/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   run_cmds1.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/09 07:59:34 by racherom          #+#    #+#             */
/*   Updated: 2024/03/23 23:37:25 by rauer            ###   ########.fr       */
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

int	overwrite_pipe(int p1[2], int p2[2])
{
	p1[0] = p2[0];
	p1[1] = p2[1];
	return (0);
}

int	set_pipe(int p1[2], int p2[2])
{
	if (p1[0])
		close(p1[0]);
	if (p1[1])
		close(p1[1]);
	return (overwrite_pipe(p1, p2));
}

int	create_pipe(int p[2])
{
	if (p[0])
		close(p[0]);
	if (p[1])
		close(p[1]);
	return (pipe(p));
}

int	error_ambiguous_redirect(t_minishell *m, char *s)
{
	t_string	msg;
	int			r;

	msg = ft_sprintf("$%s: ambiguous redirect\n", s);
	if (!msg.s)
		return (minishell_error_allocation(m));
	r = minishell_error(m, msg, 1);
	free(msg.s);
	return (r);
}

int	arg_insert_env(t_minishell *m, t_argumentor *a)
{
	int	r;

	while (a->j < a->env.l && a->flags & 1 && ft_is_whitespace(a->env.s[a->j]))
		a->j++;
	while (a->j < a->env.l && (a->flags & 1
			|| !ft_is_whitespace(a->env.s[a->j])))
	{
		if (a->s.l == a->s.c && str_extend(&a->s, a->env.l - a->j))
			return (minishell_error_allocation(m));
		a->s.s[a->s.l++] = a->env.s[a->j++];
	}
	r = -1;
	if (a->j == a->env.l)
		r = 0;
	else if (a->b->t != T_ARG)
		return (error_ambiguous_redirect(m, a->env.s));
	while (a->j < a->env.l && ft_is_whitespace(a->env.s[a->j]))
		a->j++;
	if (a->j == a->env.l)
	{
		str_clear(&a->env);
		str_clear(&a->name);
		a->j = 0;
	}
	return (r);
}
