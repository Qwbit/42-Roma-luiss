/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.cpp                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@42student.roma.it>      #+#  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024-07-25 12:31:02 by dbaldoni          #+#    #+#             */
/*   Updated: 2024-07-25 12:31:02 by dbaldoni         ###   ########.it       */
/*                                                                            */
/* ************************************************************************** */

#include <iostream>
#include "harl.hpp"


int main() {
    Harl harl;
    std::string level;

    while (1)
	{
		std::cout << "Scrivi una di queste parole(DEBUG, INFO, WARNING, ERROR) o (EXIT) per uscire: ";
		std::getline(std::cin, level);
		if (std::cin.eof())
			break ;
		if (level == "EXIT")
			break ;
		harl.complain(level);
	}
 
    return 0;
}
