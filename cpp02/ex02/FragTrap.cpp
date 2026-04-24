/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   FragTrapp.cpp                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@42student.roma.it>      #+#  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024-10-26 12:45:22 by dbaldoni          #+#    #+#             */
/*   Updated: 2024-10-26 12:45:22 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */


#include <iostream>
#include "FragTrap.hpp"

FragTrap::FragTrap(void) : ClapTrap() {
    hitPoints = 100;
    energyPoints = 100;
    attackDamage = 30;
    std::cout << "FragTrap from ClapTrap " << name << " assembled and ready for high fives!" << std::endl;
}

FragTrap::FragTrap(std::string const &name) : ClapTrap(name) {
    hitPoints = 100;
    energyPoints = 100;
    attackDamage = 30;
    std::cout << "FragTrap from ClapTrap " << name << " assembled and ready for high fives!" << std::endl;
}

FragTrap::FragTrap(FragTrap const &src) : ClapTrap(src) {
    std::cout << "FragTrap from ClapTrap " << name << " cloned and ready for more high fives!" << std::endl;
}

FragTrap::~FragTrap(void) {
    std::cout << "FragTrap from ClapTrap " << name << " powered down after all those high fives!" << std::endl;
}

FragTrap &FragTrap::operator=(FragTrap const &rhs) {
    ClapTrap::operator=(rhs);
    return *this;
}

void FragTrap::attack(std::string const &target) {
    if (isDead()) {
        std::cout << "Cannot attack because: FragTrap " << name << " is dead." << std::endl;
        return;
    }
    if (energyPoints == 0) {
        std::cout << "Cannot attack because: FragTrap " << name << " has no energy points left." << std::endl;
        return;
    }

    std::cout << "FragTrap " << name << " launches a friendly but powerful attack at " << target 
              << ", causing " << attackDamage << " point(s) of damage!" << std::endl;
    energyPoints--;
}

void FragTrap::highFivesGuys(void) {
    if (isDead()) {
        std::cout << "Cannot request high five because: FragTrap " << name << " is dead." << std::endl;
        return;
    }
    std::cout << "FragTrap " << name << " enthusiastically requests a high five! ✋" << std::endl;
}