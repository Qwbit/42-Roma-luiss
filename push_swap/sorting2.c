/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   sorting2.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/09 19:43:19 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 17:48:51 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

void	media_index_assign(t_node **head, int index, int media)
{
	int		x;
	t_node	*current;

	current = *head;
	x = (index * 2) - index;
	while (1)
	{
		if (current->media_index == index)
		{
			if (current->digit < media)
				current->media_index = index + x;
			else
				current->media_index = index + x + 1;
		}
		current = current->next;
		if (current == *head)
			break ;
	}
}

int	there_is_index(t_node **head, int index)
{
	t_node	*current;

	current = *head;
	while (1)
	{
		if (current->media_index == index)
			return (1);
		current = current->next;
		if (current == *head)
			return (0);
	}
}
