/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   minishell_branch.c                                 :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: vscode <vscode@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/20 10:31:59 by vscode            #+#    #+#             */
/*   Updated: 2024/03/23 09:12:34 by vscode           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"
#include "string.h"
#include <stdio.h>

t_branch	*branch_new(t_string s, t_branch_type t)
{
	t_branch	*b;

	b = malloc(sizeof(t_branch));
	if (!b)
		return (0);
	b->pid = 0;
	b->s = s;
	b->l = 0;
	b->r = 0;
	b->t = t;
	return (b);
}

void	branch_clean(t_branch *b)
{
	if (!b)
		return ;
	if (b->l)
		branch_clean(b->l);
	if (b->r)
		branch_clean(b->r);
	if (b->s.s)
		free(b->s.s);
	free(b);
}
