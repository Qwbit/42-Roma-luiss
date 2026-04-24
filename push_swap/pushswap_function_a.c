/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   pushswap_function_a.c                              :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/07 13:19:34 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 01:35:57 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

void	ra(t_node **head)
{
	if (!*head)
		return ;
	*head = (*head)->next;
	ft_putstr_fd("ra\n", 1);
}

void	rra(t_node **head)
{
	if (!*head)
		return ;
	*head = (*head)->prev;
	ft_putstr_fd("rra\n", 1);
}

void	sa(t_node **head)
{
	int	i;

	if (!*head)
		return ;
	i = (*head)->digit;
	(*head)->digit = (*head)->next->digit;
	(*head)->next->digit = i;
	ft_putstr_fd("sa\n", 1);
}

void	pa(t_node **a, t_node **b)
{
	t_node	*tmp;

	tmp = *b;
	if (!tmp)
		return ;
	(*b)->next->prev = (*b)->prev;
	(*b)->prev->next = (*b)->next;
	if (*b == (*b)->next)
		*b = 0;
	else
		*b = (*b)->next;
	if (*a)
	{
		tmp->next = *a;
		tmp->prev = (*a)->prev;
		(*a)->prev->next = tmp;
		(*a)->prev = tmp;
	}
	else
	{
		tmp->next = tmp;
		tmp->prev = tmp;
	}
	*a = tmp;
	ft_putstr_fd("pa\n", 1);
}
