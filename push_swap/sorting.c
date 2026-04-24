/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   sorting.c                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/07 13:20:05 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 02:15:13 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

void	two_sorting_a(t_node **head, int flag)
{
	if (flag == 0)
	{
		if ((*head)->digit > (*head)->next->digit)
			sa(head);
	}
	if (flag == 1)
	{
		if ((*head)->digit < (*head)->next->digit)
			sa(head);
	}
}

void	two_sorting_b(t_node **head, int flag)
{
	if (flag == 0)
	{
		if ((*head)->digit > (*head)->next->digit)
			sb(head);
	}
	if (flag == 1)
	{
		if ((*head)->digit < (*head)->next->digit)
			sb(head);
	}
}

void	three_sorting_a(t_node **head)
{
	while (!ft_is_sorted(head))
	{
		if ((*head)->digit > (*head)->next->digit
			&& (*head)->digit > (*head)->prev->digit)
			ra(head);
		else if ((*head)->digit < (*head)->next->digit
			&& (*head)->digit > (*head)->prev->digit)
			rra(head);
		else
			sa(head);
	}
}

void	three_sorting_b(t_node **head)
{
	while (!ft_is_sorted(head))
	{
		if ((*head)->digit > (*head)->next->digit
			&& (*head)->digit > (*head)->prev->digit)
			rb(head);
		else if ((*head)->digit < (*head)->next->digit
			&& (*head)->digit > (*head)->prev->digit)
			rrb(head);
		else
			sb(head);
	}
}
