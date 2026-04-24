/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   push_swap.h                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/11/23 05:12:24 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/02/12 16:48:18 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef PUSH_SWAP_H
# define PUSH_SWAP_H

# include <stdio.h>
# include <unistd.h>
# include <stdlib.h>
# include "libft/libft.h"

typedef struct node
{
	int				digit;
	int				media_index;

	struct node		*next;
	struct node		*prev;
}	t_node;

void	ft_new_node(t_node **head, int value);
void	ft_close_circle(t_node **head);
void	free_split_result(char **split);
void	ft_control_args(int argc, char **argv);
void	ft_make_list(t_node **head, int argc, char **argv);
void	ra(t_node **head);
void	rb(t_node **head);
void	rra(t_node **head);
void	rrb(t_node **head);
void	rr(t_node **a, t_node **b);
void	rrr(t_node **a, t_node **b);
void	sa(t_node **head);
void	sb(t_node **head);
void	ss(t_node **a, t_node **b);
void	pa(t_node **a, t_node **b);
void	pb(t_node **a, t_node **b);
void	two_sorting_a(t_node **head, int flag);
void	two_sorting_b(t_node **head, int flag);
void	three_sorting_a(t_node **head);
void	three_sorting_b(t_node **head);
void	big_sorting(t_node **a, t_node **b);
void	big_sorting1(t_node **a, t_node **b);
void	big_sorting2(t_node **a, t_node **b);
void	big_sorting3(t_node **a, t_node **b);
void	quick_sorting(t_node **a, t_node **b);
int		ft_media(t_node **head, int media_index);
void	media_index_assign(t_node **head, int index, int media);
void	media_split_a(t_node **a, t_node **b, int media_index);
int		media_counter(t_node **head, int media_index);
void	media_split_b(t_node **a, t_node **b, int media_index);
int		ft_quantity(t_node **head);
int		ft_max_digit(t_node **head);
int		ft_min_digit(t_node **head);
int		there_is_index(t_node **head, int index);
void	index_push_a(t_node **a, t_node **b, int index);
void	index_push_b(t_node **a, t_node **b, int index);
void	intelli_push_a(t_node **a, t_node **b, int value);
void	intelli_push_b(t_node **a, t_node **b, int value);
int		best_way_to_order(t_node **a, int target);
int		best_way_to_index(t_node **head, int target);
int		ft_is_sorted(t_node **head);
void	put_error(void);
void	ft_is_duplicate(t_node **head);
void	push_swap(t_node **a, t_node **b);
int		free_stack(t_node *head);

#endif