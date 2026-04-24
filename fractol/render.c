/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Render.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/11/02 15:21:25 by dbaldoni          #+#    #+#             */
/*   Updated: 2023/11/08 00:43:45 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "fractol.h"

void	pixel_put(t_render *render, int c)
{
	char	*dst;

	dst = render->data + (render->y * render->size_line
			+ render->x * (render->bpp / 8));
	*(unsigned int *)dst = c;
}

void	ft_store_pixel(t_fractal *fractal, t_render *render)
{
	int	colors[16];

	colors[0] = 0x0000FF;
	colors[1] = 0x0011FF;
	colors[2] = 0x0022FF;
	colors[3] = 0x0033FF;
	colors[4] = 0x0044FF;
	colors[5] = 0x0055FF;
	colors[6] = 0x0066FF;
	colors[7] = 0x0077FF;
	colors[8] = 0x0088FF;
	colors[9] = 0x0099FF;
	colors[10] = 0x00AAFF;
	colors[11] = 0x00BBFF;
	colors[12] = 0x00CCFF;
	colors[13] = 0x00DDFF;
	colors[14] = 0x00EEFF;
	colors[15] = 0x00FFFF;
	if (fractal->vector < (SPEED + fractal->mov.speed))
		pixel_put(render, 0xFFFFFF);
	else
	{
		pixel_put(render, colors[(fractal->iteration
				+ fractal->mov.color) % 16]);
	}
}
