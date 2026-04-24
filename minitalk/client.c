/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   client.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/09/20 16:58:23 by dbaldoni          #+#    #+#             */
/*   Updated: 2023/10/17 17:51:19 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include <signal.h>
#include <unistd.h>
#include <stdlib.h>
#include "libft/libft.h"

void	ft_dtob(char c, int *p)
{
	int	i;
	int	letter;
	int	digit;

	letter = c;
	digit = 0;
	i = 7;
	if (letter < 0)
		letter = 255 + letter;
	while (i > -1)
	{
		digit = letter % 2;
		letter = letter / 2;
		p[i] = digit;
		i--;
	}
}

void	mt_send(int pid, char *str, int *p)
{
	int	i;
	int	j;

	i = 0;
	j = 7;
	while (str[i])
	{
		ft_dtob(str[i], p);
		while (j > -1)
		{
			if (p[j] == 0)
			{
				kill(pid, SIGUSR1);
				usleep(500);
			}
			else if (p[j] == 1)
			{
				kill(pid, SIGUSR2);
				usleep(500);
			}
			j--;
		}
		i++;
		j = 7;
	}
}

int	main(int argc, char **argv)
{
	static int	*p;

	p = malloc(sizeof(int) * 8);
	if (argc != 3)
	{
		ft_putstr_fd("Error", 1);
	}
	else
	{
		mt_send(ft_atoi(argv[1]), argv[2], p);
		return (0);
	}
	ft_bzero(p, sizeof(int) * 8);
	free(p);
}
