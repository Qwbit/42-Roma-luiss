/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   pushswap_function_ab.c                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/07 13:19:34 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 01:44:27 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

void	rr(t_node **a, t_node **b)
{
	if (!*a)
		return ;
	*a = (*a)->next;
	if (!*b)
		return ;
	*b = (*b)->next;
	ft_putstr_fd("rr\n", 1);
}

void	rrr(t_node **a, t_node **b)
{
	if (!*a)
		return ;
	*a = (*a)->prev;
	if (!*b)
		return ;
	*b = (*b)->prev;
	ft_putstr_fd("rrr\n", 1);
}

void	ss(t_node **a, t_node **b)
{
	int	i;

	if (!*a)
		return ;
	i = (*a)->digit;
	(*a)->digit = (*a)->next->digit;
	(*a)->next->digit = i;
	if (!*b)
		return ;
	i = (*b)->digit;
	(*b)->digit = (*b)->next->digit;
	(*b)->next->digit = i;
	ft_putstr_fd("ss\n", 1);
}
