/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   run_cmds2.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/09 07:59:34 by racherom          #+#    #+#             */
/*   Updated: 2024/03/23 23:38:44 by rauer            ###   ########.fr       */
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

int	arg_insert_arg(t_minishell *m, t_argumentor *a)
{
	char	c;

	if (a->env.l)
		return (0);
	while (a->i < a->b->s.l)
	{
		c = a->b->s.s[a->i++];
		if (c == '"' && !(a->flags & 2))
			a->flags ^= 1;
		else if (c == '\'' && !(a->flags & 1))
			a->flags ^= 2;
		else if (c == '$' && !(a->flags & 2))
			return (arg_get_env(m, a));
		else if (a->s.l == a->s.c && str_extend(&a->s, a->b->s.l - a->i))
			return (minishell_error_allocation(m));
		else
			a->s.s[a->s.l++] = c;
	}
	return (-1);
}

int	insert_arg_brach(t_minishell *m, t_argumentor *a)
{
	t_branch	*nb;

	nb = branch_new(a->b->s, T_ARG);
	if (!nb)
		return (minishell_error_allocation(m));
	a->b->s = a->s;
	a->s = str_make(0);
	nb->r = a->b->r;
	a->b->r = nb;
	return (0);
}

int	finalize_args(t_minishell *m, t_argumentor *a)
{
	int	r;

	a->s = str_new(a->b->s.l - a->i + a->env.l - a->j);
	if (!a->s.s)
		return (minishell_error_allocation(m));
	r = 0;
	while (!r)
	{
		r = arg_insert_env(m, a);
		if (!r)
			r = arg_insert_arg(m, a);
	}
	a->s.s[a->s.l] = 0;
	if (r > 0)
		return (r);
	r = 0;
	if (a->j < a->env.l || a->i < a->b->s.l)
		r = insert_arg_brach(m, a);
	else
	{
		str_move(&a->b->s, &a->s);
		a->i = 0;
	}
	return (r);
}

int	init_argumentor(t_argumentor *a, t_branch *b)
{
	a->b = b;
	a->s = str_make(0);
	a->env = str_make(0);
	a->name = str_make(0);
	a->i = 0;
	a->j = 0;
	a->flags = 0;
	return (0);
}

int	enrich_args(t_minishell *m, t_exec *e, t_branch *b)
{
	t_argumentor	a;
	int				r;

	init_argumentor(&a, b);
	r = 0;
	while (!r && a.b)
	{
		if (a.b->t == T_ARG)
			e->argc++;
		r = finalize_args(m, &a);
		a.b = a.b->r;
	}
	str_clear(&a.name);
	str_clear(&a.env);
	str_clear(&a.s);
	return (r);
}
