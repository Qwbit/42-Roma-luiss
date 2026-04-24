/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Select.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/11/02 16:16:54 by dbaldoni          #+#    #+#             */
/*   Updated: 2023/11/07 23:46:15 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "fractol.h"

t_fractal	ft_mandelbrot_set(t_fractal *fractal, t_render *render)
{
	fractal->iteration = 0;
	fractal->z.x = 0;
	fractal->z.y = 0;
	fractal->c.x = fractal->mov.h + (map(render->x, 'x') * fractal->mov.scale);
	fractal->c.y = fractal->mov.v + (map(render->y, 'y') * fractal->mov.scale);
	while (fractal->iteration < ITERATIONS + fractal->mov.iter)
	{
		fractal->z_result = ft_comp_sum(ft_comp_pow(fractal->z), fractal->c);
		fractal->vector = ft_vector_lenght(fractal->z, fractal->z_result);
		if (fractal->vector > (SPEED + fractal->mov.speed))
			return (*fractal);
		fractal->z = fractal->z_result;
		fractal->iteration++;
	}
	return (*fractal);
}

t_fractal	ft_julia_set(t_fractal *fractal, t_render *render)
{
	fractal->iteration = 0;
	fractal->c.x = fractal->juliax;
	fractal->c.y = fractal->juliay;
	fractal->z.x = fractal->mov.h + (map(render->x, 'x') * fractal->mov.scale);
	fractal->z.y = fractal->mov.v + (map(render->y, 'y') * fractal->mov.scale);
	while (fractal->iteration < ITERATIONS + fractal->mov.iter)
	{
		fractal->z_result = ft_comp_sum(ft_comp_pow(fractal->z), fractal->c);
		fractal->vector = ft_vector_lenght(fractal->z, fractal->z_result);
		if (fractal->vector > (SPEED + fractal->mov.speed))
			return (*fractal);
		fractal->z = fractal->z_result;
		fractal->iteration++;
	}
	return (*fractal);
}

t_fractal	ft_burningship_set(t_fractal *fractal, t_render *render)
{
	fractal->iteration = 0;
	fractal->z.x = 0;
	fractal->z.y = 0;
	fractal->c.x = fractal->mov.h + (map(render->x, 'x') * fractal->mov.scale);
	fractal->c.y = fractal->mov.v + (map(render->y, 'y') * fractal->mov.scale);
	while (fractal->iteration < ITERATIONS + fractal->mov.iter)
	{
		fractal->z.x = fabs(fractal->z.x);
		fractal->z.y = fabs(fractal->z.y);
		fractal->z_result = ft_comp_sum(ft_comp_pow(fractal->z), fractal->c);
		fractal->vector = ft_vector_lenght(fractal->z, fractal->z_result);
		if (fractal->vector > (SPEED + fractal->mov.speed))
			return (*fractal);
		fractal->z = fractal->z_result;
		fractal->iteration++;
	}
	return (*fractal);
}
