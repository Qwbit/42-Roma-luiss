/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   sorting3.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/07 13:20:05 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 02:12:20 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

int	where_am_i_a(t_node **a, t_node **b)
{
	t_node	*up;
	int		over;
	int		i;

	over = 2147483647;
	up = *a;
	i = 0;
	while ((*a) && (*b))
	{
		if ((*b)->digit < up->digit && over > up->digit)
			over = up->digit;
		up = up->next;
		if (up == *a)
			break ;
	}
	while ((*a) && (*b) && (up)->digit != over
		&& !(over == 0 || over == 2147483647))
	{
		up = up->next;
		i++;
	}
	return (i);
}

void	perfect_push_a(t_node **a, t_node **b)
{
	int	i;
	int	stop;

	i = 0;
	stop = where_am_i_a(a, b);
	if (stop > 0)
	{
		while (i++ != stop)
		{
			if (ft_quantity(a) == 2 && stop == 2)
			{
				rra(a);
				break ;
			}
			else
				ra(a);
		}
		pa(a, b);
		i = 0;
	}
	else
		pa(a, b);
	while (!ft_is_sorted(a) && (*b) != NULL
		&& (*b)->digit > (*a)->digit)
		ra(a);
}

void	quick_sorting(t_node **a, t_node **b)
{
	while ((*a) != (*a)->next->next->next)
		pb(a, b);
	three_sorting_a(a);
	while ((*b))
		perfect_push_a(a, b);
	while (!ft_is_sorted(a))
	{
		if (best_way_to_order(a, ft_min_digit(a)))
			rra(a);
		else
			ra(a);
	}
}
