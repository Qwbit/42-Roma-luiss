/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.cpp                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@42student.roma.it>      #+#  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024-07-27 22:28:07 by dbaldoni          #+#    #+#             */
/*   Updated: 2024-07-27 22:28:07 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "ClapTrap.hpp"

int main() {
    Claptrap clap("Ciccio");
    
    clap.attack("Bandit");
    clap.takeDamage(5);
    clap.beRepaired(3);
    clap.attack("Skag");
    
    return 0;
}