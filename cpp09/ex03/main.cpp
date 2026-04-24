/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.cpp                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/07/05 15:17:10 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/08/07 12:49:57 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "HumanA.hpp"
#include "HumanB.hpp"
int main(){
    {
        Weapon arma = Weapon("Mitra");
        HumanA P1("Mario", arma);
        P1.attack();
        arma.setType("Gun");
        P1.attack();
    }
    {
        Weapon arma = Weapon("cucchiaio");
        HumanB P2("Luigi");
        // P2.setWeapon(arma);
        P2.attack();
        arma.setType("Spaghetti da lancio");
        P2.attack();
    }
    return 0;
}