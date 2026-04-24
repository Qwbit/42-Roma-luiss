/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/30 19:54:28 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/04/24 02:42:36 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "philo.h"

int	elapsed_time(t_env *env)
{
	int	current_time;

	current_time = get_time() - env->start_time;
	return (current_time);
}

int	ft_play(t_env *env)
{
	int	i;

	i = 0;
	env->start_time = get_time();
	pthread_mutex_init(&env->mutex, NULL);
	while (i < env->num_of_philos)
	{
		if (pthread_create(env->threads + i, NULL, routine, env) != 0)
			return (0);
		i++;
	}
	i = 0;
	while (i < env->num_of_philos)
	{
		if (pthread_join(env->threads[i], NULL) != 0)
			return (1);
		i++;
	}
	if (env->kill_all != -1)
		printf("%d %d is dead\n", elapsed_time(env), env->kill_all);
	pthread_mutex_destroy(&env->mutex);
	return (0);
}

void	ft_free(t_env *env)
{
	free(env->threads);
	free(env->fork);
}

int	main(int ac, char **av)
{
	t_env	env;

	if (ac < 5 || ac > 6)
	{
		printf("ERROR: Argoument count not valid\n");
		return (1);
	}
	parsing(ac, av, &env);
	ft_init(&env);
	ft_play(&env);
	ft_free(&env);
}
