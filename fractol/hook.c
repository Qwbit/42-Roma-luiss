/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   hook.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/11/02 16:02:00 by dbaldoni          #+#    #+#             */
/*   Updated: 2023/11/08 01:16:47 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "fractol.h"

int	key_press(int keycode, t_fractal *fractal)
{
	if (keycode == 65453 || keycode == 45)
		fractal->mov.scale = fractal->mov.scale * 2;
	if (keycode == 65451 || keycode == 43)
		fractal->mov.scale = fractal->mov.scale * 0.5;
	if (keycode == 65361)
		fractal->mov.h = fractal->mov.h - (0.5 * fractal->mov.scale);
	if (keycode == 65362)
		fractal->mov.v = fractal->mov.v + (0.5 * fractal->mov.scale);
	if (keycode == 65363)
		fractal->mov.h = fractal->mov.h + (0.5 * fractal->mov.scale);
	if (keycode == 65364)
		fractal->mov.v = fractal->mov.v - (0.5 * fractal->mov.scale);
	if (keycode == 105)
		fractal->mov.iter = fractal->mov.iter + 10;
	if (keycode == 117)
		fractal->mov.iter = fractal->mov.iter - 10;
	if (keycode == 115)
		fractal->mov.speed = fractal->mov.speed + 1;
	return (0);
}

int	key_hook(int keycode, t_fractal *fractal)
{
	if (keycode == 109)
		fractal->select = 0;
	if (keycode == 106)
		fractal->select = 1;
	if (keycode == 65307)
		close_window(fractal);
	if (keycode == 99)
	{
		fractal->mov.color = fractal->mov.color + 1;
		if (fractal->mov.color >= 63)
			fractal->mov.color = 0;
	}
	key_press(keycode, fractal);
	ft_iteration(fractal, fractal->render);
	mlx_put_image_to_window(fractal->mlx_connection, fractal->mlx_window,
		fractal->render->image, 0, 0);
	return (0);
}

int	mouse_move_hook(int x, int y, t_fractal *fractal)
{
	char	*str;
	int		offset;
	int		i;
	char	*messages[6];

	i = 0;
	offset = HEIGHT - (HEIGHT / 20) * 19;
	messages[0] = "ARROW FOR mov + or -: zoom";
	messages[1] = "i/u: increase/decrease iter";
	messages[2] = "s: increase speed of vector";
	messages[3] = "c: change color";
	messages[4] = "Mouse Wheel Button: change julia C";
	messages[5] = "m or j: switch between mandelbrot and julia";
	(void)x;
	(void)y;
	mlx_put_image_to_window(fractal->mlx_connection, fractal->mlx_window,
		fractal->render->image, 0, 0);
	while (i < 6)
	{
		str = messages[i];
		mlx_string_put(fractal->mlx_connection, fractal->mlx_window,
			WIDTH - ((WIDTH / 20) * 19), offset + (i * 20), 0xFFFFFF, str);
		i++;
	}
	return (0);
}

int	ft_mouse_scale(int button, int x, int y, t_fractal *fractal)
{
	double	x1;
	double	y1;

	x1 = (fractal->mov.h + (map(x, 'x') * fractal->mov.scale));
	y1 = (fractal->mov.v + (map(y, 'y') * fractal->mov.scale));
	if (button == 1)
	{
		fractal->mov.scale = fractal->mov.scale * 0.5;
		fractal->mov.h = x1 - 0.5 * (WIDTH / HEIGHT) * fractal->mov.scale;
		fractal->mov.v = y1 - 0.5 * fractal->mov.scale;
	}
	if (button == 3)
	{
		fractal->mov.h = x1 - (0.5 * WIDTH / HEIGHT) * fractal->mov.scale;
		fractal->mov.v = y1 - (0.5 * WIDTH / HEIGHT) * fractal->mov.scale;
		fractal->mov.scale = fractal->mov.scale * 2;
	}
	return (0);
}

int	mouse_button_hook(int button, int x, int y, t_fractal *fractal)
{
	if (button == 2)
	{
		fractal->juliax = map(x, 'x');
		fractal->juliay = map(y, 'y');
	}
	ft_mouse_scale(button, x, y, fractal);
	ft_iteration(fractal, fractal->render);
	mlx_put_image_to_window(fractal->mlx_connection, fractal->mlx_window,
		fractal->render->image, 0, 0);
	return (0);
}
