/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   buildin_error_exit.c                               :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/23 08:53:30 by vscode            #+#    #+#             */
/*   Updated: 2024/03/23 16:57:12 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "ft_sprintf.h"
#include "minishell.h"
#include "string.h"

int	buildin_error_export_identifier(t_minishell *m, char *s)
{
	t_string	str;
	int			r;

	str = ft_sprintf("minishell: export: `%s': not a valid identifier\n", s);
	if (!str.s)
		return (minishell_error_allocation(m));
	r = minishell_error(m, str, 1);
	free(str.s);
	return (r);
}

int	buildin_error_exit_numeric_argument(t_minishell *m, char *s)
{
	t_string	str;
	int			r;

	str = ft_sprintf("minishell: exit: %s: numeric argument required\n", s);
	if (!str.s)
		return (minishell_error_allocation(m));
	r = minishell_error(m, str, 2);
	free(str.s);
	return (r);
}

int	buildin_error_arguments(t_minishell *m, char *s)
{
	t_string	str;
	int			r;

	str = ft_sprintf("minishell: %s: too many arguments\n", s);
	if (!str.s)
		return (minishell_error_allocation(m));
	r = minishell_error(m, str, 1);
	free(str.s);
	return (r);
}

int	buildin_error_cd_no_file(t_minishell *m, char *f)
{
	t_string	str;
	int			r;

	str = ft_sprintf("minishell: cd: %s: No such file or directory\n", f);
	if (!str.s)
		return (minishell_error_allocation(m));
	r = minishell_error(m, str, 1);
	free(str.s);
	return (r);
}
