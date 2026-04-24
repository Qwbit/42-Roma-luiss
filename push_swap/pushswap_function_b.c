/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   pushswap_function_b.c                              :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/07 13:19:34 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 01:39:07 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

void	rb(t_node **head)
{
	if (!*head)
		return ;
	*head = (*head)->next;
	ft_putstr_fd("rb\n", 1);
}

void	rrb(t_node **head)
{
	if (!*head)
		return ;
	*head = (*head)->prev;
	ft_putstr_fd("rrb\n", 1);
}

void	sb(t_node **head)
{
	int	i;

	if (!*head || *head == (*head)->next)
		return ;
	i = (*head)->digit;
	(*head)->digit = (*head)->next->digit;
	(*head)->next->digit = i;
	ft_putstr_fd("sb\n", 1);
}

void	pb(t_node **a, t_node **b)
{
	t_node	*tmp;

	tmp = *a;
	if (!tmp)
		return ;
	(*a)->next->prev = (*a)->prev;
	(*a)->prev->next = (*a)->next;
	if (*a == (*a)->next)
		*a = 0;
	else
		*a = (*a)->next;
	if (*b)
	{
		tmp->next = *b;
		tmp->prev = (*b)->prev;
		(*b)->prev->next = tmp;
		(*b)->prev = tmp;
	}
	else
	{
		tmp->next = tmp;
		tmp->prev = tmp;
	}
	*b = tmp;
	ft_putstr_fd("pb\n", 1);
}
