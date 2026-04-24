/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   sorting_utils2.c                                   :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/09 15:25:58 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 01:53:07 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

int	best_way_to_order(t_node **head, int target)
{
	int		up;
	int		down;
	t_node	*current;

	current = *head;
	up = 0;
	down = 0;
	while (current->digit != target)
	{
		current = current->next;
		down++;
	}
	current = *head;
	while (current->digit != target)
	{
		current = current->prev;
		up++;
	}
	if (up < down)
		return (1);
	else
		return (0);
}

int	best_way_to_index(t_node **head, int target)
{
	int		up;
	int		down;
	t_node	*current;

	current = *head;
	up = 0;
	down = 0;
	while (current->media_index != target)
	{
		current = current->next;
		down++;
	}
	current = *head;
	while (current->media_index != target)
	{
		current = current->prev;
		up++;
	}
	if (up < down)
		return (1);
	else
		return (0);
}

void	index_push_a(t_node **a, t_node **b, int index)
{
	while (*b && there_is_index(b, index))
	{
		if ((*b)->media_index == index)
			intelli_push_a(a, b, (*b)->digit);
		else
		{
			if (best_way_to_index(b, index))
				rrb(b);
			else
				rb(b);
		}
	}
}

void	index_push_b(t_node **a, t_node **b, int index)
{
	while (*a && there_is_index(a, index))
	{
		if ((*a)->media_index == index)
			intelli_push_b(a, b, (*a)->digit);
		else
		{
			if (best_way_to_index(a, index))
				rra(a);
			else
				ra(a);
		}
	}
}
