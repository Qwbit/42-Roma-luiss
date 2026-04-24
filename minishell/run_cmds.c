/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   run_cmds.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/09 07:59:34 by racherom          #+#    #+#             */
/*   Updated: 2024/03/24 00:42:09 by rauer            ###   ########.fr       */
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

int	exec_init(t_minishell *m, t_exec *e)
{
	(void)m;
	e->argc = 0;
	e->argv = 0;
	e->in[0] = 0;
	e->in[1] = 0;
	e->out[0] = 0;
	e->out[1] = 0;
	e->err = 0;
	return (0);
}

int	arg_get_env_name(t_minishell *m, t_argumentor *a)
{
	char	c;

	(void)m;
	a->name = str_new(a->b->s.l - a->i + 1);
	if (!a->name.s)
		return (minishell_error_allocation(m));
	while (a->i < a->b->s.l)
	{
		c = a->b->s.s[a->i];
		if (c == '"' || c == '\'' || ft_is_whitespace(c))
			break ;
		a->name.s[a->name.l++] = c;
		a->i++;
	}
	a->name.s[a->name.l] = 0;
	return (0);
}

int	arg_get_env(t_minishell *m, t_argumentor *a)
{
	int	r;

	if (a->b->s.s[a->i] == '?')
	{
		a->i++;
		a->env = str_itoa(m->exit_code);
		if (!a->env.s)
			return (minishell_error_allocation(m));
		return (0);
	}
	r = arg_get_env_name(m, a);
	if (!a->name.l)
		r = str_putchar(&a->s, '$');
	if (!a->name.l)
		str_clear(&a->name);
	else if (!r)
		r = env_get_copy(m, &a->env, a->name.s);
	return (r);
}

int	exec_redirect(t_minishell *m, t_exec *e, t_branch *b)
{
	int	fd;
	int	mode;

	if (b->t == T_REDIR_IN || b->t == T_HEREDOC)
	{
		fd = open(b->s.s, O_RDONLY);
		if (fd < 0)
			return (minishell_errorno(m, b->s.s, -1));
		if (e->in[0])
			close(e->in[0]);
		e->in[0] = fd;
	}
	if (b->t == T_REDIR_OUT || b->t == T_APPEND)
	{
		mode = O_WRONLY | O_CREAT;
		if (b->t == T_APPEND)
			mode |= O_APPEND;
		fd = open(b->s.s, mode, S_IRUSR | S_IWUSR | S_IRGRP | S_IROTH);
		if (fd < 0)
			return (minishell_errorno(m, b->s.s, -1));
		if (e->out[1])
			close(e->out[1]);
		e->out[1] = fd;
	}
	return (0);
}

int	arg_array(t_minishell *m, t_exec *e, t_branch *b)
{
	int	i;
	int	r;

	e->argv = malloc(sizeof(char *) * (e->argc + 1));
	if (!e->argv)
		return (minishell_error_allocation(m));
	i = 0;
	r = 0;
	while (!r && b)
	{
		if (b->t == T_ARG && i < e->argc)
			e->argv[i++] = b->s.s;
		else
			r = exec_redirect(m, e, b);
		b = b->r;
	}
	e->argv[i] = 0;
	return (r);
}
