/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   init.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/04/21 00:33:58 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/04/24 11:37:23 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "philo.h"

void	ft_init(t_env *env)
{
	int	i;

	i = 0;
	env->threads = (pthread_t *)malloc(env->num_of_philos * sizeof(pthread_t));
	env->fork = malloc(sizeof(int) * env->num_of_philos);
	env->id = 0;
	while (i != env->num_of_philos)
	{
		env->fork[i] = -1;
		i++;
	}
}

void	philo_init(t_philo *philo)
{
	pthread_mutex_lock(&philo->env->mutex);
	philo->id = philo->env->id++;
	philo->is_alive = 1;
	philo->eat_count = 0;
	philo->first_fork = 0;
	philo->second_fork = 0;
	pthread_mutex_unlock(&philo->env->mutex);
}

void	assign_forks(t_philo *philo)
{
	philo->first_fork = philo->id;
	philo->second_fork = (philo->id + 1) % philo->env->num_of_philos;
}
