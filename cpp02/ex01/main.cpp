/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.cpp                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/07/27 22:28:07 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/10/28 12:40:15 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include <iostream>
#include "ScavTrap.hpp"

int main(){
    ClapTrap bot1=ClapTrap("Stidosauro");
    ScavTrap bot2=ScavTrap("Strerizia");
    bot2.attack("Stidosauro");
    bot2.guardGate();
}
