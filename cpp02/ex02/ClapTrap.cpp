/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Claptrap.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@42student.roma.it>      #+#  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024-07-27 20:30:56 by dbaldoni          #+#    #+#             */
/*   Updated: 2024-07-27 20:30:56 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include <iostream>
#include "ClapTrap.hpp"

ClapTrap::ClapTrap(void) : name(""), hitPoints(10), energyPoints(10), attackDamage(0) {
    std::cout << "ClapTrap " << name << " created." << std::endl;
}

ClapTrap::ClapTrap(std::string const &name) : name(name), hitPoints(10), energyPoints(10), attackDamage(0) {
    std::cout << "ClapTrap " << name << " created." << std::endl;
}

ClapTrap::ClapTrap(ClapTrap const &src) {
    *this = src;
    std::cout << "ClapTrap " << name << " created by copy." << std::endl;
}

ClapTrap::~ClapTrap(void) {
    std::cout << "ClapTrap " << name << " destroyed." << std::endl;
}

ClapTrap &ClapTrap::operator=(ClapTrap const &rhs) {
    if (this != &rhs) {
        name = rhs.name;
        hitPoints = rhs.hitPoints;
        energyPoints = rhs.energyPoints;
        attackDamage = rhs.attackDamage;
    }
    return *this;
}

void ClapTrap::attack(std::string const &target) {
    if (isDead()) {
        std::cout << "Cannot attack because: ClapTrap " << name << " is dead." << std::endl;
        return;
    }
    if (energyPoints == 0) {
        std::cout << "Cannot attack because: ClapTrap " << name << " has no energy points left." << std::endl;
        return;
    }
    std::cout << "ClapTrap " << name << " attacked " << target 
              << ", causing " << attackDamage << " point(s) of damage!" << std::endl;
    energyPoints--;
}

void ClapTrap::takeDamage(unsigned int amount) {
    if (isDead()) {
        std::cout << "STOP! ClapTrap " << name << " is already dead :(" << std::endl;
        return;
    }
    if (amount >= hitPoints)
        hitPoints = 0;
    else
        hitPoints -= amount;
    std::cout << "ClapTrap " << name << " took " << amount << " point(s) of damage!" << std::endl;
}

void ClapTrap::beRepaired(unsigned int amount) {
    if (isDead()) {
        std::cout << "Cannot repair because: ClapTrap " << name << " is dead." << std::endl;
        return;
    }
    if (energyPoints == 0) {
        std::cout << "Cannot repair because: ClapTrap " << name << " has no energy points left." << std::endl;
        return;
    }
    hitPoints += amount;
    energyPoints--;
    std::cout << "ClapTrap " << name << " healed " << amount << " point(s)." << std::endl;
}

bool ClapTrap::isDead(void) const {
    return hitPoints == 0;
}





