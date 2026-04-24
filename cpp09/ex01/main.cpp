/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.cpp                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/07/04 14:07:11 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/08/07 12:37:30 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "Zombie.hpp"

int main() {
    int n = 10;

    std::string NOMI[10] = {"Mario","Luigi", "Pasquale", "Ermenegildo", "Pamelo", "Strunz", "me devi mette tutto a 100", "tranne l'ultimo", "nove"," dieci"};
    
    Zombie *heapZombieHorde = zombieHorde(n, "Mario");

    for(int i = 0; i < n; i++)
    {
        heapZombieHorde[i].setName(NOMI[i]);
        heapZombieHorde[i].announce();
    }
    delete [] heapZombieHorde;


    return 0;
}