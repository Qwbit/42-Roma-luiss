/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   bigsorting.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/12 16:26:57 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 16:49:18 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

void	big_sorting1(t_node **a, t_node **b)
{
	int	index;
	int	rev_index;
	int	i;

	index = 0;
	rev_index = 0;
	i = 1;
	while (index != i)
	{
		media_index_assign(a, index, ft_media(a, index));
		index++;
	}
	i = 2;
	rev_index = 0;
	index = 0;
	while (index != i)
	{
		index_push_b(a, b, index);
		index++;
	}
}

void	big_sorting2(t_node **a, t_node **b)
{
	int	index;
	int	rev_index;
	int	i;

	i = 2;
	rev_index = 1;
	index = 2;
	while (rev_index > -1)
	{
		media_index_assign(b, rev_index, ft_media(b, rev_index));
		rev_index--;
	}
	i = 4;
	rev_index = 3;
	index = 2;
	while (rev_index > -1)
	{
		index_push_a(a, b, rev_index);
		rev_index--;
	}
}

void	big_sorting3(t_node **a, t_node **b)
{
	int	index;
	int	rev_index;
	int	i;

	i = 4;
	rev_index = 3;
	index = 0;
	while (index != i)
	{
		media_index_assign(a, rev_index, ft_media(a, rev_index));
		rev_index--;
		index++;
	}
	i = 8;
	rev_index = -1;
	index = 0;
	while (index != i)
	{
		index_push_b(a, b, index);
		index++;
	}
}

void	big_sorting(t_node **a, t_node **b)
{
	big_sorting1(a, b);
	big_sorting2(a, b);
	big_sorting3(a, b);
	while (*b)
	{
		intelli_push_a(a, b, ft_max_digit(b));
	}
}
