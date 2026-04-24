/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   buildin.c                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/09 09:38:21 by racherom          #+#    #+#             */
/*   Updated: 2024/03/24 00:42:21 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "exec.h"
#include "minishell.h"
#include "string.h"
#include <limits.h>
#include <stdio.h>
#include <unistd.h>

t_buildin	buildin_parse(t_string s)
{
	if (!ft_strcmp(s.s, "echo"))
		return (B_ECHO);
	if (!ft_strcmp(s.s, "cd"))
		return (B_CD);
	if (!ft_strcmp(s.s, "pwd"))
		return (B_PWD);
	if (!ft_strcmp(s.s, "export"))
		return (B_EXPORT);
	if (!ft_strcmp(s.s, "unset"))
		return (B_UNSET);
	if (!ft_strcmp(s.s, "env"))
		return (B_ENV);
	if (!ft_strcmp(s.s, "exit"))
		return (B_EXIT);
	return (B_NO);
}

int	buildin_fork(t_buildin b)
{
	return (b == B_ECHO || b == B_PWD || b == B_ENV || b == B_HEREDOC);
}

int	buildin_combine_set_env(t_minishell *m, char *s, t_string *str)
{
	t_string	env;
	int			r;

	env = str_make_dup(s);
	r = 0;
	if (!env.s || str_join(&env, *str, '=') || env_set(m, env.s))
		r = minishell_error_allocation(m);
	str_clear(&env);
	str_clear(str);
	return (r);
}

int	buildin_cd(t_minishell *m, t_exec *e)
{
	t_string	oldwd;
	t_string	str;
	int			r;

	if (e->argc > 2)
		return (buildin_error_arguments(m, "cd"));
	r = env_get_copy(m, &oldwd, "PWD");
	if (e->argc < 2)
		str = env_get(m, "HOME");
	else
		str = str_make_dup(e->argv[1]);
	if (!str.s)
		r = minishell_error_allocation(m);
	if (!r && chdir(str.s))
		r = minishell_errorno(m, str.s, 1);
	str_clear(&str);
	if (!r)
		str = str_make(getcwd(0, 0));
	if (!r)
		r = buildin_combine_set_env(m, "PWD", &str);
	if (!r)
		r = buildin_combine_set_env(m, "OLDPWD", &oldwd);
	return (r);
}
