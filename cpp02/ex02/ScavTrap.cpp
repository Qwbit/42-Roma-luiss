/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ScavTrap.cpp                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@42student.roma.it>      #+#  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024-07-28 00:39:28 by dbaldoni          #+#    #+#             */
/*   Updated: 2024-07-28 00:39:28 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */


#include <iostream>
#include "ScavTrap.hpp"

ScavTrap::ScavTrap(void) : ClapTrap() {
    hitPoints = 100;
    energyPoints = 50;
    attackDamage = 20;
    std::cout << "ScavTrap from ClapTrap " << name << " created." << std::endl;
}

ScavTrap::ScavTrap(std::string const &name) : ClapTrap(name) {
    hitPoints = 100;
    energyPoints = 50;
    attackDamage = 20;
    std::cout << "ScavTrap from ClapTrap " << name << " created." << std::endl;
}

ScavTrap::ScavTrap(ScavTrap const &src) : ClapTrap(src) {
    std::cout << "ScavTrap from ClapTrap " << name << " created by copy." << std::endl;
}

ScavTrap::~ScavTrap(void) {
    std::cout << "ScavTrap from ClapTrap " << name << " destroyed." << std::endl;
}

ScavTrap &ScavTrap::operator=(ScavTrap const &rhs) {
    ClapTrap::operator=(rhs);
    return *this;
}

void ScavTrap::attack(std::string const &target) {
    if (isDead()) {
        std::cout << "Cannot attack because: ScavTrap " << name << " is dead." << std::endl;
        return;
    }
    if (energyPoints == 0) {
        std::cout << "Cannot attack because: ScavTrap " << name << " has no energy points left." << std::endl;
        return;
    }

    std::cout << "ScavTrap " << name << " aggressively strikes " << target 
              << ", dealing " << attackDamage << " point(s) of damage!" << std::endl;
    energyPoints--;
}

void ScavTrap::guardGate(void) {
    if (isDead()) {
        std::cout << "Cannot switch to gate-keeper mode because: ClapTrap " << name << " is dead." << std::endl;
        return;
    }
    std::cout << "ScavTrap from ClapTrap " << name << " switched to mode: \"Guard Gate\"." << std::endl;
}