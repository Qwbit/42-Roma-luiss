/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   parser.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/01/31 18:20:49 by rauer             #+#    #+#             */
/*   Updated: 2024/03/24 00:51:58 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"
#include "parser.h"
#include "string.h"
#include <fcntl.h>
#include <readline/history.h>
#include <readline/readline.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	copy_arg(t_minishell *m, t_parser *p)
{
	t_branch	*b;
	t_string	str;
	int			r;

	str = str_copy(p->str, p->j, p->i);
	if (!str.s)
		return (minishell_error_allocation(m));
	if (!p->next)
	{
		r = minishell_error_token(m, str.s);
		free(str.s);
		return (r);
	}
	b = branch_new(str, p->t);
	if (!b)
		free(str.s);
	if (!b)
		return (minishell_error_allocation(m));
	b->t = p->t;
	b->p = p->parrent;
	p->j = p->i;
	*p->next = b;
	p->next = &b->r;
	p->t = T_ARG;
	return (0);
}

int	parse_redirects(t_minishell *m, t_parser *p)
{
	int	r;

	if (p->str.s[p->i] == '>')
		p->t = T_REDIR_OUT;
	else if (p->str.s[p->i] == '<')
		p->t = T_REDIR_IN;
	else
		return (-1);
	r = 0;
	if (p->j < p->i)
		r = copy_arg(m, p);
	if (r > 0)
		return (r);
	p->i++;
	if (p->t == T_REDIR_OUT && p->str.s[p->i] == '>')
		p->t = T_APPEND;
	else if (p->t == T_REDIR_IN && p->str.s[p->i] == '<')
		p->t = T_HEREDOC;
	else
		p->i--;
	p->j = ++p->i;
	return (0);
}

int	parse_qoutes(t_parser *p)
{
	char	c;

	c = p->str.s[p->i];
	if (c == '"' && !(p->flags & 2))
		p->flags ^= 1;
	else if (c == '\'' && !(p->flags & 1))
		p->flags ^= 2;
	else
		return (-1);
	return (0);
}

char	*branch_token(t_branch_type t)
{
	if (t == T_CMD)
		return ("CMD");
	if (t == T_ARG)
		return ("ARG");
	if (t == T_REDIR_IN)
		return ("<");
	if (t == T_REDIR_OUT)
		return (">");
	if (t == T_APPEND)
		return (">>");
	if (t == T_HEREDOC)
		return ("<<");
	return ("NONE");
}

int	right_parent_branch(t_minishell *m, t_parser *p, t_branch_type t)
{
	if (!p->parrent->l)
		return (minishell_error_token(m, branch_token(t)));
	p->parrent->t = t;
	p->parrent->r = branch_new(str_make(0), T_NONE);
	if (!p->parrent->r)
		return (minishell_error_allocation(m));
	p->parrent = p->parrent->r;
	p->next = &p->parrent->l;
	return (0);
}
