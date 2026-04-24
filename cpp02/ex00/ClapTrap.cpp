/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ClapTrap.cpp                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/07/27 20:30:56 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/10/28 12:32:07 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "ClapTrap.hpp"

Claptrap::Claptrap(std::string name) : Name(name), Hit_points(10), Energy_points(10), Attack_damage(0) {
    std::cout << "Claptrap " << this->Name << " is created!" << std::endl;
}

Claptrap::~Claptrap() {
    std::cout << "Claptrap " << this->Name << " is destroyed!" << std::endl;
}


 void Claptrap::attack(const std::string& target) {
    if (Energy_points == 0 || Hit_points == 0) {
        std::cout << "Claptrap " << this->Name << " can't attack. No energy or hit points left!" << std::endl;
        return;
    }
    
    Energy_points--;
    std::cout << "Claptrap " << this->Name << " attacks " << target << ", causing " << Attack_damage << " points of damage!" << std::endl;
}

void Claptrap::takeDamage(unsigned int amount) {
    if (amount >= Hit_points) {
        Hit_points = 0;
    } else {
        Hit_points -= amount;
    }
    std::cout << "Claptrap " << this->Name << " takes " << amount << " damage! Hit points left: " << Hit_points << std::endl;
}

void Claptrap::beRepaired(unsigned int amount) {
    if (Energy_points == 0 || Hit_points == 0) {
        std::cout << "Claptrap " << this->Name << " can't repair itself. No energy or hit points left!" << std::endl;
        return;
    }
    
    Energy_points--;
    Hit_points += amount;
    std::cout << "Claptrap " << this->Name << " repairs itself for " << amount << " hit points! Current hit points: " << Hit_points << std::endl;
}