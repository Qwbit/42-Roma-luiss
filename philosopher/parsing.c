/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   parsing.c                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/04/18 02:38:01 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/04/24 02:26:51 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "philo.h"

void	ft_assign(int j, char **av, t_env *env)
{
	env->kill_all = -1;
	if (j == 1)
		env->num_of_philos = ft_atoi(av[j]);
	if (j == 2)
		env->time_to_die = ft_atoi(av[j]);
	if (j == 3)
		env->time_to_eat = ft_atoi(av[j]);
	if (j == 4)
		env->time_to_sleep = ft_atoi(av[j]);
	if (j == 5)
		env->max_eat = ft_atoi(av[j]);
}

void	ft_parsing_check(int ac, char **av, t_env *env)
{
	int	i;
	int	j;

	i = 0;
	j = 1;
	if (ac < 6)
		env->max_eat = -1;
	while (j < ac)
	{
		while (av[j][i])
		{
			if (!ft_isdigit(av[j][i]))
				exit(1);
			i++;
		}
		ft_assign(j, av, env);
		i = 0;
		j++;
	}
}

int	parsing(int ac, char **av, t_env *env)
{
	ft_parsing_check(ac, av, env);
	return (1);
}
