/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   minishell_error1.c                                 :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/15 14:53:29 by racherom          #+#    #+#             */
/*   Updated: 2024/03/23 18:32:33 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "ft_sprintf.h"
#include "minishell.h"
#include "strings.h"
#include <errno.h>
#include <unistd.h>

int	minishell_error_eof(t_minishell *m)
{
	t_string	str;

	str = str_make("minishell: syntax error: unexpected end of file\n");
	return (minishell_error(m, str, 258));
}

int	minishell_error_cmd_nf(t_minishell *m, char *s)
{
	t_string	str;
	int			r;

	str = ft_sprintf("minishell: %s: command not found\n", s);
	if (!str.s)
		return (minishell_error_allocation(m));
	r = minishell_error(m, str, 127);
	free(str.s);
	return (r);
}
