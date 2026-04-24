/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   buildin_heredoc.c                                  :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/15 15:18:29 by racherom          #+#    #+#             */
/*   Updated: 2024/03/23 18:18:20 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "exec.h"
#include "ft_sprintf.h"
#include "minishell.h"
#include "string.h"
#include <readline/readline.h>

int	heredoc_warning_eof(int l, t_string end)
{
	t_string	msg;
	int			r;

	msg = ft_sprintf("here-document at line %i delimited by end-of-file ", l);
	r = 1;
	if (msg.s && str_join(&msg, ft_sprintf("(wanted `%s')\n", end.s), 0))
		r = minishell_warning(msg);
	if (msg.s)
		free(msg.s);
	return (r);
}

int	buildin_heredoc(t_minishell *m, t_exec *e)
{
	t_string	line;
	t_string	end;
	int			i;

	(void)m;
	if (e->argc < 2)
		return (3);
	end = str_make(e->argv[1]);
	line = str_make(readline(PROMT_NL));
	i = 1;
	while (line.s && str_cmp(line, end))
	{
		printf("%s\n", line.s);
		free(line.s);
		line = str_make(readline(PROMT_NL));
		i++;
	}
	if (!line.s)
		return (heredoc_warning_eof(i, end));
	free(line.s);
	return (0);
}
