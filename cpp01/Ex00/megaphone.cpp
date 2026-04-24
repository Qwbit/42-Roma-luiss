/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   megaphone.cpp                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/05/17 13:37:43 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/06/17 21:31:51 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include <iostream>

char *ft_to_upper(char *str)
{

    if (!str)
        return (0);

    for (int i = 0; str[i]; i++)
    {
        if (str[i] >= 'a' && str[i] <= 'z')
            str[i] = str[i] + ('A' - 'a');
    }

    return(str);
}

int main(int ac, char **av)
{

    if (ac < 2)
        std::cout << "* LOUD AND UNBEARABLE FEEDBACK NOISE *" << std::endl;
    else
    {
        for (int i = 1; i < ac; i++)
        {
            std::cout << ft_to_upper(av[i]);
        }
        std::cout << "\n";
    }
}