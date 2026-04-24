/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ft_split.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: rauer <rauer@student.42.fr>                +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2023/02/04 23:49:27 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/03/23 23:34:40 by rauer            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

static int	ft_word_count(char const *s, char c)
{
	size_t	flag;
	size_t	word;
	int		i;

	i = 0;
	flag = 0;
	word = 0;
	while (s[i])
	{
		while (s[i] != c && s[i])
		{
			flag = 1;
			i++;
		}
		word = word + flag;
		flag = 0;
		if (!s[i])
			break ;
		i++;
	}
	return (word);
}

char	**ft_split(char const *s, char c)
{
	char	**split;
	t_var	var;

	if (!s)
		return (NULL);
	var.i = 0;
	var.word = ft_word_count(s, c);
	split = malloc((var.word + 1) * sizeof(char *));
	if (!split)
		return (NULL);
	split[var.word] = NULL;
	while (*s)
	{
		if (*s != c)
		{
			var.len = 0;
			while (*s && *s != c && ++var.len)
				++s;
			split[var.i++] = ft_substr(s - var.len, 0, var.len);
		}
		else
			++s;
	}
	return (split);
}
