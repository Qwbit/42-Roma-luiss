/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Zombie.hpp                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/07/04 13:15:35 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/07/05 14:36:39 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef ZOMBIE_HPP
#define ZOMBIE_HPP

#include <string>
#include <iostream>


class Zombie {
public:
    Zombie(std::string name);
    Zombie();
    ~Zombie();
    void announce();
    void setName(std::string name);
private:
       std::string name;

};

Zombie *zombieHorde( int N, std::string name );



#endif