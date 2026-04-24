/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   minishell.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/27 02:45:47 by racherom          #+#    #+#             */
/*   Updated: 2024/03/23 23:34:58 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "exec.h"
#include "minishell.h"
#include "stdio.h"
#include "string.h"
#include <readline/readline.h>
#include <signal.h>
#include <unistd.h>

int		g_minishell_signal;

int	minishell(t_minishell *m)
{
	int	r;

	g_minishell_signal = 0;
	r = parse_input(m);
	if (m->exit < 0 && !r && !g_minishell_signal && m->stem)
		r = run_cmds(m);
	if (m->exit < 0 && !g_minishell_signal && r)
		m->exit_code = r;
	branch_clean(m->stem);
	m->stem = 0;
	return (0);
}

int	minishell_init(t_minishell *m, char **envp)
{
	int	i;

	m->exit = -1;
	m->exit_code = 0;
	m->envc = 0;
	m->sig = 0;
	m->stem = 0;
	tcgetattr(STDIN_FILENO, &m->term);
	while (envp[m->envc])
		m->envc++;
	m->envc += 5;
	m->env = malloc(sizeof(char *) * (m->envc + 1));
	if (!m->env)
		return (minishell_error_allocation(m));
	m->envl = 0;
	i = 0;
	m->env[i] = ft_strdup(envp[m->envl++]);
	while (m->env[i] && envp[m->envl] && m->envl < m->envc)
		m->env[++i] = ft_strdup(envp[m->envl++]);
	if (!m->env[i] && envp[i])
		return (minishell_error_allocation(m));
	while (i < m->envc)
		m->env[++i] = 0;
	return (0);
}

void	minishell_handler(int sig)
{
	kill(0, sig);
	g_minishell_signal = sig;
}

int	main(int argc, char **argv, char **envp)
{
	int			i;
	t_minishell	m;

	(void)argc;
	(void)argv;
	g_minishell_signal = 0;
	signal(SIGINT, minishell_handler);
	signal(SIGQUIT, minishell_handler);
	i = minishell_init(&m, envp);
	if (i)
		return (i);
	while (m.exit < 0)
		minishell(&m);
	i = 0;
	while (i < m.envc)
	{
		if (m.env[i])
			free(m.env[i]);
		i++;
	}
	free(m.env);
	return (m.exit);
}
