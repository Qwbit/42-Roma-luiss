/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   parser.h                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/01/31 18:24:00 by rauer             #+#    #+#             */
/*   Updated: 2024/03/23 18:34:27 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef PARSER_H
# define PARSER_H
# include "minishell.h"
# include "string.h"
# include <stdio.h>

typedef struct s_parser
{
	t_branch		**next;
	t_branch		*current;
	t_branch		*parrent;
	t_branch		**first;
	t_branch_type	t;
	size_t			i;
	t_string		str;
	size_t			j;
	int				flags;
	int				parenthesis;
}					t_parser;

int					copy_arg(t_minishell *m, t_parser *p);
int					parse_redirects(t_minishell *m, t_parser *p);
int					right_parent_branch(t_minishell *m, t_parser *p,
						t_branch_type t);
int					parse_input_loop(t_minishell *m, t_parser *p);
#endif
