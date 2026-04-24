/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   branch.h                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/15 16:53:16 by rauer             #+#    #+#             */
/*   Updated: 2024/03/23 18:26:17 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef BRANCH_H
# define BRANCH_H

typedef enum e_branch_type
{
	CMD,
	PIPE,
	AND,
	OR,
	PAR,
}			t_branch_type;

typedef struct s_branch
{
	void	*l;
	void	*r;

}			t_branch;
#endif
