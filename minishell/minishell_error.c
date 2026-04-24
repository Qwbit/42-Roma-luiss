/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   minishell_error.c                                  :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/15 14:53:29 by racherom          #+#    #+#             */
/*   Updated: 2024/03/24 00:42:46 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "ft_sprintf.h"
#include "minishell.h"
#include "strings.h"
#include <errno.h>
#include <unistd.h>

int	minishell_error(t_minishell *m, t_string msg, int code)
{
	write(2, msg.s, msg.l);
	m->exit_code = code;
	return (code);
}

int	minishell_error_allocation(t_minishell *m)
{
	return (minishell_error(m, str_make("minishell: allocation error\n"), 12));
}

int	minishell_error_quote(t_minishell *m, char c)
{
	t_string	str1;
	t_string	str2;
	int			r;

	str1 = str_make_dup("minishell: unexpected EOF while looking for");
	str2 = ft_sprintf("matching `%c'\n", c);
	r = 0;
	if (str1.s && str2.s)
		r = str_join(&str1, str2, ' ');
	if (!r)
		minishell_error(m, str1, 258);
	if (str1.s)
		free(str1.s);
	if (str2.s)
		free(str2.s);
	if (!str1.s || !str2.s)
		return (minishell_error_allocation(m));
	return (258);
}

int	minishell_errorno(t_minishell *m, char *f, int i)
{
	t_string	str;

	str = ft_sprintf("minishell: %s", f);
	if (!str.s)
		return (minishell_error_allocation(m));
	m->exit_code = i;
	if (i < 0)
		m->exit_code = errno;
	perror(str.s);
	free(str.s);
	return (m->exit_code);
}

int	minishell_error_token(t_minishell *m, char *t)
{
	t_string	str;

	str = ft_sprintf("minishell: syntax error near unexpected token `%s'\n", t);
	if (!str.s)
		return (minishell_error_allocation(m));
	minishell_error(m, str, 258);
	free(str.s);
	return (258);
}
