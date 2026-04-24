/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   minishell_warning.c                                :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: vscode <vscode@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/20 02:04:37 by racherom          #+#    #+#             */
/*   Updated: 2024/03/20 18:23:11 by vscode           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "string.h"
#include <stdio.h>
#include <unistd.h>

int	minishell_warning(t_string msg)
{
	t_string	str;

	str = str_make_dup("minishell: warning: ");
	if (!str.s)
		return (1);
	if (str_join(&str, msg, 0))
	{
		free(str.s);
		return (1);
	}
	perror(str.s);
	free(str.s);
	return (0);
}
