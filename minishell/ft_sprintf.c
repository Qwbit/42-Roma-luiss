/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ft_sprintf.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/03/18 21:38:57 by racherom          #+#    #+#             */
/*   Updated: 2024/03/23 18:19:20 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "ft_sprintf.h"
#include "string.h"
#include <stdarg.h>
#include <unistd.h>

int	ft_sconvert_i(va_list *ptr, t_string *str)
{
	int			i;
	t_string	n;

	i = va_arg(*ptr, int);
	n = str_itoa(i);
	if (!n.s)
		return (1);
	i = str_join(str, n, 0);
	free(n.s);
	return (i);
}

int	ft_sconvert_c(va_list *ptr, t_string *str)
{
	char	c;

	c = va_arg(*ptr, int);
	return (str_putchar(str, (char)c));
}

int	ft_sconvert_s(va_list *ptr, t_string *str)
{
	char	*s;

	s = va_arg(*ptr, char *);
	if (!s)
		s = "(null)";
	return (str_join(str, str_make(s), 0));
}

int	ft_sconversions(va_list *ptr, t_string *str, const char *format)
{
	int	r;

	if (*format == 'c')
		r = ft_sconvert_c(ptr, str);
	else if (*format == 's')
		r = ft_sconvert_s(ptr, str);
	else if (*format == 'd' || *format == 'i')
		r = ft_sconvert_i(ptr, str);
	else if (*format == '%')
		r = str_putchar(str, '%');
	return (r);
}

t_string	ft_sprintf(const char *format, ...)
{
	va_list		ptr;
	t_string	str;
	int			r;

	if (!format)
		return (str_make(0));
	str = str_new(20);
	va_start(ptr, format);
	r = 0;
	while (!r && *format)
	{
		if (*format != '%')
			r = str_putchar(&str, *format);
		else
			r = ft_sconversions(&ptr, &str, ++format);
		format++;
	}
	va_end(ptr);
	return (str);
}
