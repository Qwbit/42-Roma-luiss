/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   action.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/04/24 01:41:50 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/04/24 11:45:22 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "philo.h"

void	take_fork(t_philo *philo, int first_fork, int second_fork)
{
	if (&philo->env->fork[philo->first_fork]
		!= &philo->env->fork[philo->second_fork])
	{
		philo->env->fork[first_fork] = philo->id;
		message(philo, FORK1);
	}
	philo->env->fork[second_fork] = philo->id;
	message(philo, FORK2);
	pthread_mutex_unlock(&philo->env->mutex);
}

void	eating(t_philo *philo, int first_fork, int second_fork)
{
	message(philo, EAT);
	philo->eat_count++;
	my_usleep(philo->env->time_to_eat);
	pthread_mutex_lock(&philo->env->mutex);
	philo->env->fork[first_fork] = -1;
	philo->env->fork[second_fork] = -1;
	pthread_mutex_unlock(&philo->env->mutex);
	message(philo, SLEEP);
	my_usleep(philo->env->time_to_sleep);
}

int	eat(t_philo *philo)
{
	int	first_fork;
	int	second_fork;

	first_fork = philo->first_fork;
	second_fork = philo->second_fork;
	pthread_mutex_lock(&philo->env->mutex);
	if (philo->env->fork[first_fork] == -1 && philo->env->fork[second_fork]
		== -1)
	{
		philo->death_counter = elapsed_time(philo->env);
		take_fork(philo, first_fork, second_fork);
		if (&philo->env->fork[philo->first_fork]
			!= &philo->env->fork[philo->second_fork])
			eating(philo, first_fork, second_fork);
		else
			return (0);
	}
	else
	{
		pthread_mutex_unlock(&philo->env->mutex);
		return (0);
	}
	return (1);
}

void	*routine(void *data)
{
	t_philo	philo;

	philo.env = (t_env *)data;
	philo_init(&philo);
	assign_forks(&philo);
	if (philo.is_alive == 1)
	{
		while (((philo.eat_count < philo.env->max_eat) || philo.env->max_eat
				== -1) && philo.is_alive == 1 && philo.env->kill_all == -1)
		{
			if (elapsed_time(philo.env)
				- philo.death_counter > philo.env->time_to_die)
			{
				philo.is_alive = 0;
				philo.env->kill_all = philo.id;
			}
			if (eat(&philo))
			{
				message(&philo, THINK);
				my_usleep(1);
			}
		}
	}
	return (0);
}
