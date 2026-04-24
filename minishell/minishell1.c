/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   minishell1.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/27 02:45:47 by racherom          #+#    #+#             */
/*   Updated: 2024/03/23 18:20:19 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "exec.h"
#include "minishell.h"
#include "stdio.h"
#include "string.h"
#include <readline/readline.h>
#include <signal.h>
#include <unistd.h>

int	minishell_exit(t_minishell *m, int i)
{
	printf("exit\n");
	m->exit = i;
	return (i);
}

int	minishell_quotes(char c, int *flags)
{
	if (c == '"' && !(*flags & 2))
		*flags ^= 1;
	else if (c == '\'' && !(*flags & 1))
		*flags ^= 2;
	else
		return (-1);
	return (0);
}
