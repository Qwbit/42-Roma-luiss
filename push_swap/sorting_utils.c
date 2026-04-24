/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   sorting_utils.c                                    :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/07 13:21:42 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 01:49:06 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

int	ft_media(t_node **head, int media_index)
{
	t_node	*current;
	int		counter;
	long	media;

	current = *head;
	media = 0;
	counter = 0;
	while (head)
	{
		if (media_index == current->media_index)
		{
			media = media + current->digit;
			counter++;
		}
		current = current->next;
		if (current == *head)
			break ;
	}
	return (media / counter);
}

int	media_counter(t_node **head, int media_index)
{
	t_node	*current;
	int		counter;

	counter = 0;
	current = *head;
	while (current)
	{
		if (current->media_index == media_index)
		{
			counter++;
		}
		current = current->next;
		if (current == *head)
			break ;
	}
	return (counter);
}

int	ft_quantity(t_node **head)
{
	t_node	*current;
	int		quantity;

	quantity = 0;
	current = *head;
	while (current)
	{
		current = current->next;
		quantity++;
		if (current == *head)
			break ;
	}
	return (quantity - 1);
}

int	ft_max_digit(t_node **head)
{
	int		max;
	t_node	*counter;

	counter = *head;
	max = -2147483647;
	while (1)
	{
		if (max < counter->digit)
			max = counter->digit;
		counter = counter->next;
		if (counter == *head)
			break ;
	}
	return (max);
}

int	ft_min_digit(t_node **head)
{
	int		min;
	t_node	*counter;

	counter = *head;
	min = 2147483647;
	while (1)
	{
		if (min > counter->digit)
			min = counter->digit;
		counter = counter->next;
		if (counter == *head)
			break ;
	}
	return (min);
}
