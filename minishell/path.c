/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   path.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: vscode <vscode@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/15 06:08:12 by racherom          #+#    #+#             */
/*   Updated: 2024/03/22 20:44:28 by vscode           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"
#include "string.h"
#include <stdio.h>
#include <sys/stat.h>
#include <unistd.h>

int	find_path_stat(t_str_find *f, t_string args, t_string check, struct stat *s)
{
	if (f->j - f->i < 1)
		return (-1);
	if (str_copy_to(&f->s, args, f->i, f->j) || str_join(&f->s, check, '/'))
		return (-1);
	return (stat(f->s.s, s));
}

t_string	find_path(t_string args, t_string check, char dir)
{
	t_str_find	f;
	struct stat	s;

	f.i = 0;
	f.j = 0;
	f.s = str_new(20);
	while (1)
	{
		if (args.s[f.j] == ':' || !args.s[f.j])
		{
			if (!find_path_stat(&f, args, check, &s))
				if ((dir && S_ISDIR(s.st_mode)) || (!dir && S_ISREG(s.st_mode)))
					return (f.s);
			f.i = f.j + 1;
		}
		if (f.j >= args.l)
			break ;
		f.j++;
	}
	free(f.s.s);
	return (str_make(0));
}
