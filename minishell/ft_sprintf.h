/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ft_printf.h                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/01/22 20:04:56 by rauer             #+#    #+#             */
/*   Updated: 2023/01/23 22:02:45 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef FT_SPRINTF_H
# define FT_SPRINTF_H

# include "string.h"
# include <stdarg.h>
# include <stdio.h>
# include <unistd.h>

t_string	ft_sprintf(const char *format, ...);

#endif
