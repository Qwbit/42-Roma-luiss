/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   control.c                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/07 13:31:52 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 18:39:14 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

void	put_error(void)
{
	{
		ft_putstr_fd("Error\n", 2);
		exit(0);
	}
}

void	check_input(char *input)
{
	int	i;

	i = 0;
	while (input[i])
	{
		if ((input[i] >= '0' && input[i] <= '9') || input[i] == ' '
			|| (input[i] == '-' && input[i + 1] != ' ' && input[i + 1] != '\0'))
		{
			if (input[i] == '-')
			{
				i++;
				if (input[i] == ' ' || input[i] == '\0')
					put_error();
			}
			if (ft_isdigit(input[i]))
				i++;
			if (input[i] == ' ')
				i++;
		}
		else
			put_error();
	}
}

void	ft_control_args(int argc, char **argv)
{
	int	i;

	i = 1;
	while (i < argc)
	{
		check_input(argv[i]);
		i++;
	}
}

int	ft_is_sorted(t_node **head)
{
	t_node	*current;

	current = *head;
	while (current->digit <= current->next->digit)
	{
		current = current->next;
		if (current->next == *head)
		{
			return (1);
		}
	}
	return (0);
}

void	ft_is_duplicate(t_node **head)
{
	t_node	*counter;
	t_node	*check;
	int		quantity;
	int		i;

	quantity = ft_quantity(head);
	i = 0;
	counter = *head;
	check = counter;
	while (i != quantity)
	{
		check = check->next;
		while (check != *head)
		{
			if (check->digit == counter->digit)
			{
				ft_putstr_fd("Error\n", 2);
				exit(0);
			}
			check = check->next;
		}
		counter = counter->next;
		check = counter;
		i++;
	}
}
