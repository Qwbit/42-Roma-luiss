/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   parser2.c                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/01/31 18:20:49 by rauer             #+#    #+#             */
/*   Updated: 2024/03/23 18:30:00 by dbaldoni         ###   ########.fr       */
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

void	input_interupt(int sig)
{
	(void)sig;
	write(1, "\n", 1);
	rl_replace_line("", 0);
	rl_on_new_line();
	rl_redisplay();
}

int	parse_init(t_minishell *m, t_parser *p)
{
	struct termios	term;

	p->i = 0;
	p->j = 0;
	p->flags = 0;
	p->parenthesis = 0;
	term = m->term;
	term.c_cflag ^= ECHOCTL;
	tcsetattr(STDIN_FILENO, TCSANOW, &term);
	signal(SIGINT, input_interupt);
	signal(SIGQUIT, SIG_IGN);
	p->str = str_make(readline(PROMT));
	signal(SIGINT, minishell_handler);
	signal(SIGQUIT, minishell_handler);
	tcsetattr(STDIN_FILENO, TCSANOW, &m->term);
	p->next = 0;
	p->parrent = 0;
	p->t = T_ARG;
	if (p->str.l > 0)
		add_history(p->str.s);
	return (0);
}

int	parse_input(t_minishell *m)
{
	int			r;
	t_parser	p;

	parse_init(m, &p);
	if (!p.str.s)
		return (minishell_exit(m, m->exit_code));
	if (!p.str.l)
		return (-1);
	m->stem = branch_new(str_make(0), T_NONE);
	if (!m->stem)
		return (minishell_error_allocation(m));
	p.next = &m->stem->l;
	p.parrent = m->stem;
	r = 0;
	while (!r && !g_minishell_signal && p.i < p.str.l)
		r = parse_input_loop(m, &p);
	if (!r && p.j < p.i)
		r = copy_arg(m, &p);
	free(p.str.s);
	if (!p.parrent->l || p.t != T_ARG)
		return (minishell_error_token(m, "newline"));
	if (!r && (p.parenthesis > 0 || p.flags))
		return (minishell_error_eof(m));
	return (r);
}
