/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   philo.h                                            :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/04/24 02:25:04 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/04/24 11:45:07 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef PHILO_H
# define PHILO_H

# define FORK1 "has taken a fork"
# define FORK2 "has taken a fork"
# define EAT "is eating"
# define SLEEP "is sleeping"
# define THINK "is thinking"

# include <pthread.h>
# include <stdio.h>
# include <stdlib.h>
# include <sys/time.h>
# include <unistd.h>
# include "philo.h"

struct	s_env;

typedef struct s_env
{
	int				num_of_philos;
	u_int64_t		time_to_die;
	int				time_to_eat;
	int				time_to_sleep;
	int				*fork;
	int				max_eat;
	int				id;
	int				kill_all;
	u_int64_t		start_time;
	pthread_t		*threads;
	pthread_mutex_t	mutex;
}					t_env;

typedef struct s_philo
{
	int				id;
	int				is_alive;
	int				is_eating;
	int				status;
	int				eat_count;
	u_int64_t		death_counter;
	int				first_fork;
	int				second_fork;
	t_env			*env;
}					t_philo;

typedef struct s_table
{
}					t_table;
// Init
void				ft_init(t_env *env);
void				assign_forks(t_philo *philo);
void				philo_init(t_philo *philo);
// Utils
int					ft_isdigit(int i);
int					ft_atoi(const char *str);
u_int64_t			get_time(void);
void				my_usleep(int ms);
void				message(t_philo *philo, char *str);

// Parsing
void				ft_assign(int j, char **av, t_env *env);
void				ft_parsing_check(int ac, char **av, t_env *env);
int					parsing(int ac, char **av, t_env *env);

// Action
int					ft_play(t_env *env);
void				*routine(void *data);
void				take_fork(t_philo *philo, int first_fork, int second_fork);
void				eating(t_philo *philo, int first_fork, int second_fork);
int					eat(t_philo *philo);

int					elapsed_time(t_env *env);

#endif