/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   zombieHorde.cpp                                    :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/07/04 13:57:31 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/07/05 14:37:40 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "Zombie.hpp"

Zombie* zombieHorde( int N, std::string name ){

    if (N <= 0)
		return NULL;
   
    Zombie *zombies = new Zombie[N];
    for(int i=0;i != N; i++)
    {
        zombies[i].setName(name);
    }
    return zombies;  

}