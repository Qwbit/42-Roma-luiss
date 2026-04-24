/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/11/02 15:24:31 by dbaldoni          #+#    #+#             */
/*   Updated: 2023/11/08 01:29:38 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "fractol.h"

void	ft_init(t_fractal *fractal, t_render *render)
{
	fractal->mov.color = 0;
	fractal->iteration = 0;
	fractal->vector = 0;
	fractal->mov.speed = 0;
	fractal->mov.scale = 1;
	fractal->mlx_connection = mlx_init();
	fractal->mlx_window = mlx_new_window(fractal->mlx_connection,
			WIDTH, HEIGHT, "fractol");
	render->image = mlx_new_image(fractal->mlx_connection, WIDTH, HEIGHT);
	render->data = mlx_get_data_addr(render->image, &render->bpp,
			&render->size_line, &render->endian);
	fractal->render = render;
}

int	close_window(t_fractal *fractal)
{
	mlx_destroy_image(fractal->mlx_connection, fractal->render->image);
	mlx_destroy_window(fractal->mlx_connection, fractal->mlx_window);
	mlx_destroy_display(fractal->mlx_connection);
	free(fractal->mlx_connection);
	exit(EXIT_SUCCESS);
}

int	ft_select_fractal(t_fractal *fractal, int argc, char *argv[])
{
	char	*str[2];

	str[0] = "Write mandelbrot or burningship\n";
	str[1] = "or julia <real> <imaginary>\n";
	if (argc == 2 && ft_strncmp(argv[1], "mandelbrot", 10) == 0)
		fractal->select = 0;
	else if (argc == 2 && ft_strncmp(argv[1], "burningship", 11) == 0)
		fractal->select = 2;
	else if (argc == 4 && ft_strncmp(argv[1], "julia", 5) == 0)
	{
		if (argc == 4 && argv[2] != NULL && argv[3] != NULL)
		{
			fractal->juliax = ft_atodbl(argv[2]);
			fractal->juliay = ft_atodbl(argv[3]);
			fractal->select = 1;
		}
	}
	else
	{
		ft_putstr_fd(str[0], 0);
		ft_putstr_fd(str[1], 0);
		exit(EXIT_FAILURE);
	}
	return (0);
}

int	main(int ac, char *av[])
{
	t_fractal	fractal;
	t_render	render;

	ft_select_fractal(&fractal, ac, av);
	ft_init(&fractal, &render);
	ft_iteration(&fractal, &render);
	mlx_put_image_to_window(fractal.mlx_connection,
		fractal.mlx_window, render.image, 0, 0);
	mlx_hook(fractal.mlx_window, 2, 1L << 0, key_hook, &fractal);
	mlx_hook(fractal.mlx_window, 6, 1L << 6, mouse_move_hook, &fractal);
	mlx_hook(fractal.mlx_window, 4, 1L << 2, mouse_button_hook, &fractal);
	mlx_hook(fractal.mlx_window, 17, 0, close_window, &fractal);
	mlx_loop(fractal.mlx_connection);
}
