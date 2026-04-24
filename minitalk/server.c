/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   server.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/09/27 17:37:39 by dbaldoni          #+#    #+#             */
/*   Updated: 2023/10/17 20:15:29 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include <signal.h>
#include <unistd.h>
#include "libft/libft.h"

int	ft_btod(int *p)
{
	int		i;
	int8_t	pos;

	i = 7;
	pos = 0;
	while (i > -1)
	{
		if (p[i] == 1)
		{
			pos |= (1 << i);
			i--;
		}
		else if (p[i] == 0)
			i--;
	}
	return (pos);
}

static void	sig_handler(int signum)
{
	static int	digit[8];
	int			chrnum;
	static int	i;

	chrnum = 0;
	if (signum == SIGUSR1)
	{
		digit[i] = 0;
		i++;
	}
	else if (signum == SIGUSR2)
	{
		digit[i] = 1;
		i++;
	}
	if (i >= 8)
	{
		chrnum = ft_btod(digit);
		ft_putchar_fd(chrnum, 1);
		i = 0;
	}
}

int	main(void)
{
	signal(SIGUSR1, sig_handler);
	signal(SIGUSR2, sig_handler);
	ft_putstr_fd(ft_itoa(getpid()), 1);
	ft_putstr_fd("\n", 1);
	while (1)
		sleep(1);
	return (0);
}
