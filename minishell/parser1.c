/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   parser1.c                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/01/31 18:20:49 by rauer             #+#    #+#             */
/*   Updated: 2024/03/24 00:53:59 by rauer            ###   ########.fr       */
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

int	parse_cmd_end(t_minishell *m, t_parser *p)
{
	t_branch_type	t;
	int				r;
	char			*s;

	s = p->str.s + p->i;
	if (s[0] == '&' && s[1] == '&')
		t = T_AND;
	else if (s[0] == '|' && s[1] == '|')
		t = T_OR;
	else if (s[0] == '|')
		t = T_PIPE;
	else
		return (-1);
	r = 0;
	if (p->j < p->i)
		r = copy_arg(m, p);
	if (r > 0)
		return (r);
	p->i++;
	if (s[0] == s[1])
		p->i++;
	p->j = p->i;
	return (right_parent_branch(m, p, t));
}

int	parse_open_parenthesis(t_minishell *m, t_parser *p)
{
	if (p->str.s[p->i] != '(')
		return (-1);
	if (p->parrent->l)
		return (minishell_error_token(m, "("));
	p->parrent->l = branch_new(str_make(0), T_NONE);
	if (!p->parrent->l)
		return (minishell_error_allocation(m));
	p->parrent = p->parrent->l;
	p->next = &p->parrent->l;
	p->parenthesis++;
	p->i++;
	p->j++;
	return (0);
}

int	parse_close_parenthesis(t_minishell *m, t_parser *p)
{
	int	r;

	if (p->str.s[p->i] != ')')
		return (-1);
	if (p->parenthesis == 0 || p->parrent->p == 0)
		return (minishell_error_token(m, ")"));
	r = 0;
	if (p->j >= p->i)
		r = copy_arg(m, p);
	if (r > 0)
		return (r);
	p->parenthesis--;
	p->parrent = p->parrent->p;
	p->next = 0;
	p->j = ++p->i;
	return (0);
}

int	parse_whitespaces(t_minishell *m, t_parser *p)
{
	int	r;

	if (!ft_is_whitespace(p->str.s[p->i]))
		return (-1);
	r = 0;
	if (p->j < p->i)
		r = copy_arg(m, p);
	if (r)
		return (r);
	p->i++;
	p->j = p->i;
	return (0);
}

int	parse_input_loop(t_minishell *m, t_parser *p)
{
	int	r;

	if (minishell_quotes(p->str.s[p->i], &p->flags) < 0 && !(p->flags & 3))
	{
		r = parse_redirects(m, p);
		if (r < 0)
			r = parse_cmd_end(m, p);
		if (r < 0)
			r = parse_whitespaces(m, p);
		if (r >= 0)
			return (r);
	}
	p->i++;
	return (0);
}
