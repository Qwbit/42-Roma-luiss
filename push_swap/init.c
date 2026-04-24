/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   init.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/02/07 12:58:06 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 03:03:19 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

void	ft_new_node(t_node **head, int value)
{
	t_node	*new_node;
	t_node	*last;

	new_node = malloc(sizeof(t_node));
	last = *head;
	new_node->digit = value;
	new_node->media_index = 0;
	new_node->next = NULL;
	if (*head == NULL)
	{
		*head = new_node;
		return ;
	}
	while (last->next != NULL)
	{
		last = last->next;
	}
	new_node->prev = last;
	last->next = new_node;
}

void	ft_make_list(t_node **head, int argc, char **argv)
{
	int		i;
	char	**s;

	i = 0;
	s = NULL;
	ft_control_args(argc, argv);
	if (argc == 2)
	{
		s = ft_split(argv[1], ' ');
		while (s[i])
		{
			ft_new_node(head, ft_atoi(s[i++]));
		}
		free_split_result(s);
	}
	if (argc > 2)
	{
		i = 1;
		while (i < argc)
			ft_new_node(head, ft_atoi(argv[i++]));
	}
	ft_close_circle(head);
}

void	ft_close_circle(t_node **head)
{
	t_node	*last;

	last = *head;
	if (*head == NULL)
		return ;
	while (last->next != NULL)
	{
		last = last->next;
	}
	last->next = *head;
	(*head)->prev = last;
}

void	free_split_result(char **split)
{
	int	i;

	i = 0;
	while (split[i])
	{
		free(split[i]);
		i++;
	}
	free(split);
}
