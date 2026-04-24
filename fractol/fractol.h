/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   fractol.h                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/10/20 19:59:13 by dbaldoni          #+#    #+#             */
/*   Updated: 2023/11/07 23:44:20 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

/*compile

cc fractol.c minilibx-linux/libmlx.a -lX11 -lXext -lm -o fractol
*/

#ifndef FRACTOL_H
# define FRACTOL_H

# include "minilibx-linux/mlx.h"
# include "libft/libft.h"
# include "fractol.h"
# include <unistd.h>
# include <math.h>
# include <stdlib.h>
# include <stdio.h>

# define WIDTH 800
# define HEIGHT 800
# define ITERATIONS 10
# define SPEED 4

typedef struct s_complex
{
	double	x;
	double	y;
}	t_complex;

typedef struct s_movement
{
	double	h;
	double	v;
	double	iter;
	int		color;
	double	speed;
	double	scale;
}	t_movement;

typedef struct s_render
{
	void	*image;
	void	*data;
	int		x;
	int		y;
	int		color;
	int		bpp;
	int		size_line;
	int		endian;
}	t_render;

typedef struct s_fractal
{
	t_complex	c;
	t_complex	z;
	t_complex	z_result;
	int			select;
	double		juliax;
	double		juliay;
	int			iteration;
	double		vector;
	void		*mlx_connection;
	void		*mlx_window;
	t_render	*render;
	t_movement	mov;
}	t_fractal;

t_complex	ft_comp_sum(t_complex z1, t_complex z2);
t_complex	ft_comp_pow(t_complex z);
t_fractal	ft_mandelbrot_set(t_fractal *fractal, t_render *render);
t_fractal	ft_julia_set(t_fractal *fractal, t_render *render);
t_fractal	ft_burningship_set(t_fractal *fractal, t_render *render);
double		ft_vector_lenght(t_complex z1, t_complex z2);
double		map(double unscaled_num, char c);
t_fractal	ft_iteration(t_fractal *fractal, t_render *render);
void		pixel_put(t_render *r, int c);
void		ft_store_pixel(t_fractal *fractal, t_render *render);
int			close_window(t_fractal *fractal);
int			key_press(int keycode, t_fractal *fractal);
int			key_hook(int keycode, t_fractal *fractal);
int			mouse_move_hook(int x, int y, t_fractal *fractal);
int			mouse_button_hook(int button, int x, int y, t_fractal *fractal);
int			close_window(t_fractal *fractal);
#endif