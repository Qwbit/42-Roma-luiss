/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   push_swap.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/11/23 05:12:38 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 19:29:36 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"
#include <stdio.h>
#include <stdlib.h>

void	intelli_push_a(t_node **a, t_node **b, int value)
{
	int	direction;

	direction = best_way_to_order(b, value);
	while ((*b)->digit != value)
	{
		if (direction == 1)
			rrb(b);
		else
			rb(b);
	}
	pa(a, b);
}

void	intelli_push_b(t_node **a, t_node **b, int value)
{
	int	direction;

	direction = best_way_to_order(a, value);
	while ((*a)->digit != value)
	{
		if (direction == 1)
			rra(a);
		else
			ra(a);
	}
	pb(a, b);
}

void	push_swap(t_node **a, t_node **b)
{
	int	quantity;

	ft_is_duplicate(a);
	if (ft_is_sorted(a))
		exit (0);
	quantity = ft_quantity(a);
	if (quantity == 1)
	{
		two_sorting_a(a, 0);
		exit(0);
	}
	else if (quantity == 2)
		three_sorting_a(a);
	else if (quantity > 2 && quantity < 5)
		quick_sorting(a, b);
	else if (quantity >= 5)
		big_sorting(a, b);
}

// Free
int	free_stack(t_node *head)
{
	t_node	*current;
	t_node	*next;

	next = 0;
	current = head;
	while (next != head)
	{
		if (current->next)
			next = current->next;
		free(current);
		current = next;
	}
	return (0);
}

int	main(int ac, char **av)
{
	t_node	*a;
	t_node	*b;

	a = NULL;
	b = NULL;
	if (ac < 2 || av[1][0] == '\0')
	{
		ft_putstr_fd("Error", 2);
		exit(0);
	}
	ft_make_list(&a, ac, av);
	push_swap(&a, &b);
	free_stack(a);
	free_stack(b);
}
